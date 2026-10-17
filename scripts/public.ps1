[CmdletBinding()]
param(
    [Parameter(Position=0)]
    [ValidateSet('prepare','start','publish','status','stop')]
    [string]$Target='status'
)

# A public preview hosted by this PC. It goes offline when this PC, Docker, or
# cloudflared stops. It does not provision cloud compute or paid resources.
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$publicRoot=Join-Path $projectRoot '.tools/public-hosting'
$environmentFile=Join-Path $publicRoot '.env.public'
$stateFile=Join-Path $publicRoot 'state.json'
$cloudflared=Join-Path $publicRoot 'cloudflared.exe'
$originalPath=$env:PATH
$env:PATH="$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin;$env:PATH"
$env:npm_config_cache=Join-Path $projectRoot '.tools/npm-cache'
$env:VERCEL_TELEMETRY_DISABLED='1'
$env:NO_COLOR='1'

function Invoke-Compose {
    param([string[]]$Arguments)
    $priorPreference=$ErrorActionPreference
    try {
        $ErrorActionPreference='Continue'
        & docker compose -f compose.yaml -f compose.public.yaml @Arguments
        $nativeExit=$LASTEXITCODE
    } finally { $ErrorActionPreference=$priorPreference }
    if ($nativeExit -ne 0) { throw "Public preview Compose command failed (exit $nativeExit)." }
}

function Save-State {
    $script:state | ConvertTo-Json -Depth 5 |
        Set-Content -LiteralPath $stateFile -Encoding UTF8
}

function Set-PublicOrigins {
    $urls=@($script:state.origin)+@($script:state.vercel_urls)
    $publicHosts=@('localhost','127.0.0.1','public-web')
    $trustedOrigins=@('http://localhost:8011')
    foreach ($url in ($urls | Where-Object { $_ })) {
        $uri=[Uri]$url
        if ($uri.Scheme -ne 'https') { throw 'Public origins must use HTTPS.' }
        $publicHosts+=$uri.DnsSafeHost
        $trustedOrigins+=$uri.GetLeftPart([UriPartial]::Authority)
    }
    $privateLines=@(Get-Content -LiteralPath $environmentFile |
        Where-Object { $_ -notmatch '^DJANGO_(ALLOWED_HOSTS|CSRF_TRUSTED_ORIGINS)=' })
    $privateLines+='DJANGO_ALLOWED_HOSTS='+(($publicHosts | Sort-Object -Unique) -join ',')
    $privateLines+='DJANGO_CSRF_TRUSTED_ORIGINS='+(($trustedOrigins | Sort-Object -Unique) -join ',')
    [IO.File]::WriteAllText($environmentFile,($privateLines -join "`n")+"`n",[Text.UTF8Encoding]::new($false))
}

function Prepare-Local {
    New-Item -ItemType Directory -Path $publicRoot -Force | Out-Null
    if (-not (Test-Path -LiteralPath $environmentFile)) {
        $randomBytes=New-Object byte[] 64
        $generator=[Security.Cryptography.RandomNumberGenerator]::Create()
        try { $generator.GetBytes($randomBytes) } finally { $generator.Dispose() }
        $secret=[Convert]::ToBase64String($randomBytes).TrimEnd('=').Replace('+','-').Replace('/','_')
        [IO.File]::WriteAllText($environmentFile,"DJANGO_SECRET_KEY=$secret`n",[Text.UTF8Encoding]::new($false))
    }
    Set-PublicOrigins
    Invoke-Compose @('config','--quiet')
    Invoke-Compose @('up','-d','--no-build','db','redis','web','worker','beat','rag-models','rag-reranker','mlflow')
    $staticCode=@'
import os
from pathlib import Path
os.environ['DJANGO_SETTINGS_MODULE']='enviroinsights.settings.prod'
import django
django.setup()
from django.conf import settings
from django.core.management import call_command
root=Path('/app/.tools/public-hosting/static').resolve()
assert root == Path('/app/.tools/public-hosting/static')
settings.STATIC_ROOT=root
settings.FILE_UPLOAD_PERMISSIONS=0o644
call_command('collectstatic',interactive=False,verbosity=0)
root.chmod(0o755)
for path in root.rglob('*'):
    path.chmod(0o755 if path.is_dir() else 0o644)
print('Collected public static assets; generated files are readable by the proxy.')
'@
    $priorPreference=$ErrorActionPreference
    try {
        $ErrorActionPreference='Continue'
        $staticCode | docker compose exec -T web python -
        $nativeExit=$LASTEXITCODE
    } finally { $ErrorActionPreference=$priorPreference }
    if ($nativeExit -ne 0) { throw 'Static asset preparation failed; start the local web service first.' }
    Invoke-Compose @('up','-d','--no-build','--no-deps','public-web','public-proxy')
    Invoke-Compose @('restart','public-proxy')
}

function Restart-PublicWeb {
    Set-PublicOrigins
    Invoke-Compose @('up','-d','--no-build','--no-deps','public-web')
    Invoke-Compose @('restart','public-proxy')
}

function Assert-PublicHealth {
    param([string]$Origin)
    $failure=$null
    for ($attempt=0; $attempt -lt 6; $attempt++) {
        try {
            $health=Invoke-RestMethod -Uri ($Origin+'/api/health/') -TimeoutSec 15
            if (-not $health.ok) { throw 'An infrastructure health check failed.' }
            return
        } catch { $failure=$_; Start-Sleep -Seconds 2 }
    }
    throw "Public preview health check failed: $failure"
}

function Get-TunnelProcess {
    if (-not $script:state.tunnel_pid) { return $null }
    $process=Get-Process -Id $script:state.tunnel_pid -ErrorAction SilentlyContinue
    if ($process -and $process.Path -eq $cloudflared) { return $process }
    return $null
}

function Start-Tunnel {
    Prepare-Local
    if (Get-TunnelProcess) {
        Assert-PublicHealth $script:state.origin
        return
    }
    if (-not (Test-Path -LiteralPath $cloudflared)) {
        $release=Invoke-RestMethod -Uri 'https://api.github.com/repos/cloudflare/cloudflared/releases/latest'
        $asset=$release.assets | Where-Object name -eq 'cloudflared-windows-amd64.exe' | Select-Object -First 1
        if (-not $asset.digest) { throw 'Official download has no checksum.' }
        $previousProgress=$ProgressPreference
        try {
            $ProgressPreference='SilentlyContinue'
            Invoke-WebRequest -UseBasicParsing -Uri $asset.browser_download_url -OutFile $cloudflared
        } finally { $ProgressPreference=$previousProgress }
        $checksum='sha256:'+(Get-FileHash -LiteralPath $cloudflared -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($checksum -ne $asset.digest) { throw 'cloudflared checksum verification failed.' }
    }
    $stamp=Get-Date -Format 'yyyyMMdd-HHmmssfff'
    $tunnelLog=Join-Path $publicRoot ("tunnel-$stamp.log")
    $process=Start-Process -FilePath $cloudflared -ArgumentList @(
        'tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:8011',
        '--logfile',('"'+$tunnelLog+'"')
    ) -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $publicRoot "stdout-$stamp.log") -RedirectStandardError (Join-Path $publicRoot "stderr-$stamp.log")
    $script:state.tunnel_pid=$process.Id
    $script:state.started_at=(Get-Date -Format o)
    Save-State
    for ($attempt=0; $attempt -lt 45; $attempt++) {
        if ($process.HasExited) { throw "cloudflared exited; inspect $tunnelLog." }
        if (Test-Path -LiteralPath $tunnelLog) {
            $match=[regex]::Match((Get-Content -LiteralPath $tunnelLog -Raw),'https://[a-z0-9-]+\.trycloudflare\.com')
            if ($match.Success) {
                $script:state.origin=$match.Value
                Save-State
                Restart-PublicWeb
                Assert-PublicHealth $script:state.origin
                return
            }
        }
        Start-Sleep -Seconds 1
    }
    throw 'No tunnel URL was returned within 45 seconds; inspect the tunnel logs.'
}

function Invoke-VercelJson {
    param([string[]]$Arguments)
    $priorPreference=$ErrorActionPreference
    try {
        $ErrorActionPreference='Continue'
        $json=& npx.cmd --yes vercel@64.5.0 @Arguments
        $nativeExit=$LASTEXITCODE
    } finally { $ErrorActionPreference=$priorPreference }
    if ($nativeExit -ne 0) { throw "Vercel CLI failed (exit $nativeExit)." }
    return ($json -join "`n" | ConvertFrom-Json)
}

function Publish-Gateway {
    Start-Tunnel
    $identity=Invoke-VercelJson @('whoami','--format','json')
    if ($identity.username -ne 'comeonletse-9603') { throw 'Vercel is signed into a different account.' }
    $project=Get-Content -LiteralPath (Join-Path $projectRoot '.vercel/project.json') -Raw | ConvertFrom-Json
    if ($project.projectName -ne 'pranavayu' -or $project.orgId -ne 'team_7FwMzvybZck1bHwxZBn5BnVC') {
        throw 'The linked Vercel project does not match the requested account and project.'
    }
    $gateway=Join-Path $publicRoot 'gateway'
    New-Item -ItemType Directory -Path (Join-Path $gateway 'public'),(Join-Path $gateway '.vercel') -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $projectRoot '.vercel/project.json') -Destination (Join-Path $gateway '.vercel/project.json')
    $config=[ordered]@{
        '$schema'='https://openapi.vercel.sh/vercel.json'
        framework=$null
        buildCommand=''
        installCommand=''
        outputDirectory='public'
        rewrites=@(@{source='/:path*';destination=($script:state.origin+'/:path*')})
    }
    [IO.File]::WriteAllText((Join-Path $gateway 'vercel.json'),($config | ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText((Join-Path $gateway 'public/robots.txt'),"User-agent: *`nDisallow: /admin/`n",[Text.UTF8Encoding]::new($false))
    # An explicit Build Output API route avoids relying on a framework adapter
    # to convert external rewrites for this otherwise empty static gateway.
    $output=Join-Path $gateway '.vercel/output'
    New-Item -ItemType Directory -Path (Join-Path $output 'static') -Force | Out-Null
    $routeConfig=@{version=3;routes=@(@{src='^/(.*)$';dest=($script:state.origin+'/$1')})}
    [IO.File]::WriteAllText((Join-Path $output 'config.json'),($routeConfig | ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
    Copy-Item -LiteralPath (Join-Path $gateway 'public/robots.txt') -Destination (Join-Path $output 'static/robots.txt')
    $result=Invoke-VercelJson @('deploy',$gateway,'--prebuilt','--prod','--yes','--scope','andy-bf71','--json')
    $result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $publicRoot 'deployment.json') -Encoding UTF8
    $deployment=if ($result.deployment) { $result.deployment } else { $result }
    $deploymentUrl=$deployment.url
    if (-not $deploymentUrl) { throw 'Vercel returned no deployment URL; inspect the ignored deployment log.' }
    if (-not $deploymentUrl.StartsWith('https://')) { $deploymentUrl='https://'+$deploymentUrl }
    $domains=Invoke-VercelJson @('api',('/v9/projects/'+$project.projectId+'/domains'),'--scope','andy-bf71','--raw')
    $script:state.vercel_urls=@($deploymentUrl)+@($domains.domains | ForEach-Object { 'https://'+$_.name })
    $script:state.vercel_urls=@($script:state.vercel_urls | Sort-Object -Unique)
    Save-State
    Restart-PublicWeb
    foreach ($url in $script:state.vercel_urls) { Assert-PublicHealth $url }
    $script:state.vercel_urls | ForEach-Object { Write-Output "Vercel: $_" }
}

Push-Location -LiteralPath $projectRoot
try {
    $script:state=[ordered]@{origin=$null;tunnel_pid=$null;started_at=$null;vercel_urls=@()}
    if (Test-Path -LiteralPath $stateFile) {
        $saved=Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
        foreach ($key in @('origin','tunnel_pid','started_at','vercel_urls')) { $script:state[$key]=$saved.$key }
    }
    switch ($Target) {
        'prepare' { Prepare-Local; Assert-PublicHealth 'http://localhost:8011'; 'Local production preview: http://localhost:8011/' }
        'start' { Start-Tunnel; 'PC-hosted preview: '+$script:state.origin }
        'publish' { Publish-Gateway }
        'status' {
            [pscustomobject]@{tunnel_running=[bool](Get-TunnelProcess);origin=$script:state.origin;vercel_urls=$script:state.vercel_urls} | ConvertTo-Json
        }
        'stop' {
            $process=Get-TunnelProcess
            if ($process) { Stop-Process -Id $process.Id; $script:state.tunnel_pid=$null; Save-State }
            Invoke-Compose @('stop','public-proxy','public-web')
            'Stopped only the public preview. The existing local development stack remains running.'
        }
    }
} finally { Pop-Location; $env:PATH=$originalPath }
