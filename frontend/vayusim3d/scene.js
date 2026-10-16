/* Retained height-resolved fields only. No plume coefficients live in this renderer. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const root = $("vayu");
const volumes = new Map(), sections = new Map();
const tabs = [...document.querySelectorAll(".view-tabs [role=tab]")];
const params = new URLSearchParams(location.search);
let view = ["map", "3d", "section"].includes(params.get("view")) ? params.get("view") : "map";
let callbacks = {}, selection = null, field = null, sectionData = null, serial = 0;
let renderer, scene, camera, controls, content, cloud, slice, sectionMesh, ground;
let scale = 1, pointsDrawn = 0, initialCamera = false, pendingRender = false;
let stationPins = [], dayPromise = null;
const frame = $("volume-frame"), canvas = $("volume-canvas");
const number = (v, digits = 2) => Number(v).toLocaleString("en-IN", { maximumFractionDigits: digits });
const status = (text) => { $("volume-status").textContent = text; };
const exaggeration = () => Number($("volume-exaggeration").value);
const threshold = () => Number($("volume-threshold").value);
const modeName = (mode) => ({ source: "With sources", baseline: "Sources removed", difference: "Difference" })[mode];
const validation = (header) => header.validation_status === "unvalidated_branch" ? "unvalidated branch" : "formula check only";

async function jsonRequest(url, method = "GET") {
  const response = await fetch(url, method === "POST" ? {
    method, headers: { "Content-Type": "application/json", "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value }, body: "{}",
  } : {});
  if (!response.ok) {
    let message = "Stored field unavailable (HTTP " + response.status + ")";
    try { const error = await response.json(); if (typeof error.detail === "string") message = error.detail; } catch { /* Keep HTTP detail. */ }
    const error = new Error(message); error.status = response.status; throw error;
  }
  return response.json();
}

async function fetchVolume(run) {
  const key = run.run_id;
  if (volumes.has(key)) return volumes.get(key);
  const promise = (async () => {
    const url = "/api/vayusim/runs/" + key + "/volume/";
    let header;
    try { header = await jsonRequest(url); }
    catch (error) { if (error.status !== 404) throw error; header = await jsonRequest(url, "POST"); }
    const response = await fetch(header.binary_url);
    if (!response.ok) throw new Error("3D binary field unavailable (HTTP " + response.status + ")");
    const buffer = await response.arrayBuffer();
    if (header.dtype !== "float32" || header.byte_order !== "little" || header.axis_order.join() !== "height,row,column" || header.shape.length !== 3 || header.shape[0] !== header.height_m.length || buffer.byteLength !== header.bytes || buffer.byteLength !== header.shape.reduce((a, b) => a * b, 4)) throw new Error("3D artifact shape or encoding mismatch");
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (digest !== header.binary_sha256 || header.run_id !== key) throw new Error("3D artifact integrity mismatch");
    const values = new Float32Array(buffer);
    if (values.some((v) => !Number.isFinite(v) || v < 0)) throw new Error("Invalid concentration in stored volume");
    return { header, values };
  })();
  volumes.set(key, promise);
  try { const result = await promise; trimCache(); return result; }
  catch (error) { volumes.delete(key); throw error; }
}

function trimCache() {
  // Keep a complete day plus comparison fields; bounded independently of the model grids.
  while (volumes.size > 56) volumes.delete(volumes.keys().next().value);
}

async function fetchSection(run) {
  if (!sections.has(run.run_id)) {
    sections.set(run.run_id, (async () => {
      try { return await jsonRequest(run.section_url); }
      catch (error) { if (error.status !== 404) throw error; return jsonRequest(run.section_url, "POST"); }
    })());
  }
  try { return await sections.get(run.run_id); }
  catch (error) { sections.delete(run.run_id); throw error; }
}

function publishState() {
  window.vayu3DState = {
    view, runId: field?.header.run_id ?? null, sourceRunId: selection?.sourceRun?.run_id ?? null,
    baselineRunId: selection?.baseline?.run_id ?? null, mode: selection?.mode ?? "source",
    shape: field?.header.shape, heightM: field?.header.height_m[Number($("volume-height").value)],
    displayedPoints: cloud?.visible ? pointsDrawn : 0, eligiblePoints: pointsDrawn, cacheSize: volumes.size, sectionVisible: Boolean(sectionMesh),
    rendererReady: Boolean(renderer), fieldReady: Boolean(field),
    camera: camera ? [...camera.position.toArray(), ...controls.target.toArray()] : null,
    zeroField: field ? !field.values.some((v) => v !== 0) : null,
    volumePeak: field?.header.peak_ugm3, nativeGroundPeak: field?.header.native_ground_peak_ugm3,
  };
}

function updateExampleLinks() {
  document.querySelectorAll(".example-card").forEach((link) => { const target = new URL(link.href); target.searchParams.set("view", view); link.href = target.href; });
}

function requestRender() {
  if (!renderer || view !== "3d" || pendingRender) return;
  pendingRender = true;
  requestAnimationFrame(() => {
    pendingRender = false;
    if (view !== "3d") return;
    renderer.render(scene, camera);
    publishState();
  });
}

function dispose(object) {
  object?.traverse((item) => {
    item.geometry?.dispose();
    const materials = Array.isArray(item.material) ? item.material : [item.material];
    materials.filter(Boolean).forEach((m) => { m.map?.dispose(); m.dispose(); });
  });
  object?.removeFromParent();
}

function world(east, north, height = 0) {
  return new THREE.Vector3(east * scale, height * scale * exaggeration(), -north * scale);
}

function cellPoint(header, row, col, height) {
  const [a, b, c, d, e, f] = header.affine;
  return world(a * (col + .5) + b * (row + .5) + c, d * (col + .5) + e * (row + .5) + f, height);
}

const stops = [new THREE.Color("#26a8b9"), new THREE.Color("#b4ddbc"), new THREE.Color("#ffd38e"), new THREE.Color("#f17448")];
function concentrationColor(value, peak) {
  const ratio = Math.min(1, Math.max(0, Math.log1p(value) / Math.log1p(Math.max(.01, peak))));
  const position = ratio * (stops.length - 1), index = Math.min(stops.length - 2, Math.floor(position));
  return stops[index].clone().lerp(stops[index + 1], position - index);
}

function textureFor(values, rows, cols, peak, cutoff) {
  const image = new Uint8Array(rows * cols * 4);
  for (let i = 0; i < rows * cols; i++) {
    if (values[i] < cutoff || values[i] === 0) continue;
    const c = concentrationColor(values[i], peak);
    // Color channels are linear; the material's standard colour pipeline performs output conversion.
    image[i * 4] = Math.round(c.r * 255); image[i * 4 + 1] = Math.round(c.g * 255); image[i * 4 + 2] = Math.round(c.b * 255); image[i * 4 + 3] = 215;
  }
  const texture = new THREE.DataTexture(image, cols, rows, THREE.RGBAFormat);
  texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter; texture.needsUpdate = true;
  return texture;
}

function plane(points, texture, opacity = .75) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap((p) => p.toArray()), 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]); geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
}

function label(text, position, size = .35) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 80;
  const ctx = c.getContext("2d"), light = root.dataset.theme === "light";
  ctx.font = "500 32px Segoe UI"; ctx.fillStyle = light ? "#214d40" : "#b9d2c9";
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 256, 40);
  const map = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
  sprite.position.copy(position); sprite.scale.set(size * 6.4, size, 1); content.add(sprite); return sprite;
}

function lineBetween(start, end, color, parent = content) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), new THREE.LineBasicMaterial({ color }));
  parent.add(line); return line;
}

function buildContext() {
  const h = field.header, half = h.width_m / 2, light = root.dataset.theme === "light";
  const [, rows, cols] = h.shape, [a, b, c, d, e, f] = h.affine;
  const corner = (row, col) => world(a * col + b * row + c, d * col + e * row + f, -.1);
  const domain = [corner(0, 0), corner(0, cols), corner(rows, cols), corner(rows, 0)];
  const geometry = new THREE.BufferGeometry().setFromPoints(domain); geometry.setIndex([0, 1, 2, 0, 2, 3]);
  ground = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: light ? "#e3ede5" : "#10252c", side: THREE.DoubleSide })); content.add(ground);
  content.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(domain), new THREE.LineBasicMaterial({ color: light ? "#739184" : "#527d82" })));
  const grid = new THREE.GridHelper(14.2, 28, light ? "#96b3a2" : "#35545c", light ? "#bed0c2" : "#1e3a43");
  content.add(grid);
  label("NORTH", world(0, half + 240), .18); label("EAST", world(half + 200, 0), .18);
  label(number(h.width_m / 1000, 1) + " km field", world(0, -half - 220), .18);
  const source = h.projected_sources[0];
  const origin = world(source.east_m, source.north_m);
  lineBetween(origin, world(source.east_m, source.north_m, h.height_m.at(-1)), light ? "#9caa9e" : "#52646a");
  for (const height of [0, 300, h.height_m.at(-1)]) {
    const p = world(source.east_m - 100, source.north_m, height);
    lineBetween(p, world(source.east_m + 60, source.north_m, height), light ? "#9caa9e" : "#52646a");
    label(number(height, 0) + " m", world(source.east_m - 350, source.north_m, height), .11);
  }
  for (const s of h.projected_sources) {
    const height = s.height_m * scale * exaggeration();
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, Math.max(.008, height), 12), new THREE.MeshBasicMaterial({ color: light ? "#3d6052" : "#a4b4ae" }));
    stack.position.copy(world(s.east_m, s.north_m)); stack.position.y = height / 2; content.add(stack);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd38e" }));
    cap.position.copy(world(s.east_m, s.north_m, s.height_m)); content.add(cap);
    if (s.type === "line") lineBetween(world(s.east_m, s.north_m, 1), world(s.end_east_m, s.end_north_m, 1), "#ffd38e");
    if (s.type === "area") {
      const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
        world(s.east_m - s.width_m / 2, s.north_m - s.length_m / 2, 1), world(s.east_m + s.width_m / 2, s.north_m - s.length_m / 2, 1),
        world(s.east_m + s.width_m / 2, s.north_m + s.length_m / 2, 1), world(s.east_m - s.width_m / 2, s.north_m + s.length_m / 2, 1),
      ]), new THREE.LineBasicMaterial({ color: "#ffd38e" })); content.add(outline);
    }
  }
  const theta = THREE.MathUtils.degToRad((h.weather.wind_direction_deg + 180) % 360);
  const windDirection = new THREE.Vector3(Math.sin(theta), 0, -Math.cos(theta));
  content.add(new THREE.ArrowHelper(windDirection, world(source.east_m, source.north_m, h.height_m.at(-1) * .9), .8, light ? 0x246f67 : 0x87d5c2, .15, .09));
  stationPins = [];
  if ($("volume-stations").checked) for (const s of h.stations) {
    const det = a * e - b * d, col = (e * (s.east_m - c) - b * (s.north_m - f)) / det, row = (-d * (s.east_m - c) + a * (s.north_m - f)) / det;
    if (col < 0 || col > cols || row < 0 || row > rows) continue;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.042, 12, 8), new THREE.MeshBasicMaterial({ color: "#73b6fb" }));
    pin.position.copy(world(s.east_m, s.north_m)); pin.position.y = .055;
    pin.userData.station = s; stationPins.push(pin); content.add(pin);
    lineBetween(world(s.east_m, s.north_m), pin.position, "#73b6fb");
  }
}

function buildCloud() {
  const h = field.header, [layers, rows, cols] = h.shape, cutoff = threshold();
  const cap = $("volume-quality").value === "high" ? 60000 : 12000;
  let count = 0;
  for (const value of field.values) if (value >= cutoff && value > 0) count++;
  const stride = Math.max(1, Math.ceil(count / cap)), positions = [], colors = [];
  let matched = 0;
  for (let k = 0; k < layers; k++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const value = field.values[(k * rows + r) * cols + c];
    if (value < cutoff || value === 0) continue;
    if (matched++ % stride !== 0) continue;
    const p = cellPoint(h, r, c, h.height_m[k]), color = concentrationColor(value, h.peak_ugm3);
    positions.push(p.x, p.y, p.z); colors.push(color.r, color.g, color.b);
  }
  pointsDrawn = positions.length / 3;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const sprite = document.createElement("canvas"); sprite.width = sprite.height = 32;
  const ctx = sprite.getContext("2d"), gradient = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
  gradient.addColorStop(0, "rgba(255,255,255,1)"); gradient.addColorStop(.35, "rgba(255,255,255,.7)"); gradient.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 32, 32);
  cloud = new THREE.Points(geometry, new THREE.PointsMaterial({ size: .09, map: new THREE.CanvasTexture(sprite), vertexColors: true, transparent: true, opacity: .68, depthWrite: false, sizeAttenuation: true }));
  cloud.visible = $("volume-display").value === "volume"; content.add(cloud);
}

function buildSlice() {
  dispose(slice); slice = null;
  const h = field.header, [, rows, cols] = h.shape, index = Number($("volume-height").value), height = h.height_m[index];
  const texture = textureFor(field.values.subarray(index * rows * cols, (index + 1) * rows * cols), rows, cols, h.peak_ugm3, threshold());
  const [a, b, c, d, e, f] = h.affine;
  const p = (row, col) => world(a * col + b * row + c, d * col + e * row + f, height);
  slice = plane([p(0, 0), p(0, cols), p(rows, cols), p(rows, 0)], texture, .8); content.add(slice);
  // A height guide remains visible even when this actual slice has no nonzero samples.
  const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([p(0, 0), p(0, cols), p(rows, cols), p(rows, 0)]), new THREE.LineBasicMaterial({ color: root.dataset.theme === "light" ? "#718b7e" : "#466b72", transparent: true, opacity: .55 }));
  slice.add(rim);
  $("volume-height-value").value = number(height) + " m";
  $("volume-height").setAttribute("aria-valuetext", number(height) + " metres above ground");
}

function buildSection() {
  dispose(sectionMesh); sectionMesh = null;
  if (!sectionData || !$("volume-section").checked || !field) return;
  const h = field.header, source = h.projected_sources[0];
  const rows = sectionData.height_m.length, cols = sectionData.distance_m.length;
  const values = Float32Array.from(sectionData.values_ugm3.flat());
  const theta = THREE.MathUtils.degToRad((h.weather.wind_direction_deg + 180) % 360);
  const point = (distance, height) => world(source.east_m + Math.sin(theta) * distance, source.north_m + Math.cos(theta) * distance, height);
  sectionMesh = plane([point(0, 0), point(sectionData.distance_m.at(-1), 0), point(sectionData.distance_m.at(-1), sectionData.height_m.at(-1)), point(0, sectionData.height_m.at(-1))], textureFor(values, rows, cols, h.peak_ugm3, threshold()), .8);
  content.add(sectionMesh);
}

function rebuild() {
  if (!renderer || !field) return;
  dispose(content); content = new THREE.Group(); scene.add(content); cloud = slice = sectionMesh = null;
  scale = 10 / field.header.width_m;
  buildContext(); buildCloud(); buildSlice(); buildSection();
  $("volume-points").textContent = number(cloud.visible ? pointsDrawn : 0, 0) + " / " + number(field.values.length, 0) + " cells";
  $("volume-scale-label").textContent = field.header.peak_ugm3 === 0 ? "Zero source increment · µg/m³" : field.header.peak_ugm3 < threshold() ? "No samples above the display filter" : number(threshold()) + "–" + number(field.header.peak_ugm3) + " µg/m³ · logarithmic";
  if (!initialCamera) resetCamera();
  publishState(); requestRender();
}

function resetCamera(position = "orbit") {
  if (!camera || !field) return;
  const s = field.header.projected_sources[0], sourcePoint = world(s.east_m, s.north_m, s.height_m);
  const bounds = cloud?.geometry.attributes.position.count ? new THREE.Box3().setFromObject(cloud) : new THREE.Box3(sourcePoint.clone().addScalar(-.5), sourcePoint.clone().addScalar(.5));
  bounds.expandByPoint(sourcePoint);
  const target = bounds.getCenter(new THREE.Vector3()), radius = Math.max(.8, bounds.getSize(new THREE.Vector3()).length() / 2);
  const distance = Math.min(26, radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1 / Math.min(1, camera.aspect));
  controls.target.copy(target);
  if (position === "top") camera.position.copy(target).add(new THREE.Vector3(.001, distance, .001));
  else if (position === "side") {
    const theta = THREE.MathUtils.degToRad((field.header.weather.wind_direction_deg + 180) % 360);
    camera.position.copy(target).add(new THREE.Vector3(Math.cos(theta), .2, Math.sin(theta)).normalize().multiplyScalar(distance));
  } else camera.position.copy(target).add(new THREE.Vector3(1, .8, 1).normalize().multiplyScalar(distance));
  controls.update(); initialCamera = true; requestRender();
}

function resize() {
  if (!renderer || view !== "3d") return;
  const width = frame.clientWidth, height = frame.clientHeight;
  if (!width || !height) return;
  renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); requestRender();
}

function theme() {
  if (!scene) return;
  scene.background = new THREE.Color(root.dataset.theme === "light" ? "#edf4ed" : "#0c1820");
  rebuild();
}

function ensureRenderer() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  scene = new THREE.Scene(); scene.background = new THREE.Color(root.dataset.theme === "light" ? "#edf4ed" : "#0c1820");
  camera = new THREE.PerspectiveCamera(43, 1, .01, 200);
  controls = new OrbitControls(camera, canvas); controls.enableDamping = false; controls.minDistance = .25; controls.maxDistance = 28;
  controls.maxPolarAngle = Math.PI / 2 - .02;
  controls.addEventListener("change", requestRender);
  new ResizeObserver(resize).observe(frame);
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  canvas.addEventListener("pointermove", (event) => {
    if (!stationPins.length) return;
    const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const station = raycaster.intersectObjects(stationPins)[0]?.object.userData.station;
    $("volume-tooltip").hidden = !station;
    if (station) $("volume-tooltip").textContent = station.name + " · " + number(station.value_ugm3) + " µg/m³ measured total (all sources)";
  });
  canvas.addEventListener("pointerleave", () => { $("volume-tooltip").hidden = true; });
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); fail("WebGL context lost. Use the 2D map or retry the 3D view."); });
  resize();
}

function fail(message) {
  $("volume-error").textContent = message; $("volume-unavailable").hidden = false; status(message);
  publishState();
}

function clear(message) {
  ++serial; selection = field = sectionData = null; pointsDrawn = 0;
  dispose(content); content = cloud = slice = sectionMesh = null; stationPins = [];
  $("volume-height").disabled = true; $("volume-height-value").value = "—";
  $("volume-validation").textContent = "No field available";
  $("volume-scene-title").textContent = "No field available"; $("volume-wind").textContent = "No weather field shown";
  for (const id of ["volume-peak", "volume-sampling", "volume-points", "volume-ceiling"]) $(id).textContent = "—";
  for (const id of ["volume-sampling-note", "volume-flags"]) $(id).textContent = "";
  $("volume-station-list").replaceChildren(); $("volume-description").textContent = message;
  $("volume-tooltip").hidden = true; status(message); requestRender(); publishState();
}

async function sync(next) {
  selection = next;
  if (view !== "3d") return;
  const ticket = ++serial;
  try {
    if (!next?.run) { clear("No stored field is selected. Run a scenario or choose an example."); return; }
    ensureRenderer(); $("volume-unavailable").hidden = true;
    // Clear stale scientific content during asynchronous run changes, keeping the camera fixed.
    dispose(content); content = null; field = null; sectionData = null; stationPins = [];
    requestRender(); status("Loading the retained height-resolved field…");
    const original = await fetchVolume(next.mode === "difference" ? next.sourceRun : next.run);
    let loaded = original;
    if (next.mode === "difference") {
      const removed = await fetchVolume(next.baseline);
      if (JSON.stringify(original.header.affine) !== JSON.stringify(removed.header.affine) || JSON.stringify(original.header.height_m) !== JSON.stringify(removed.header.height_m) || original.values.length !== removed.values.length || removed.values.some((v) => v !== 0)) throw new Error("3D source comparison geometry or zero field mismatch");
      loaded = { header: original.header, values: Float32Array.from(original.values, (v, i) => v - removed.values[i]) };
    }
    if (ticket !== serial) return;
    field = loaded;
    const h = field.header, oldHeight = $("volume-height").disabled ? h.ground_slice_index : Number($("volume-height").value);
    $("volume-height").max = h.height_m.length - 1; $("volume-height").value = Math.min(oldHeight, h.height_m.length - 1); $("volume-height").disabled = false;
    $("volume-ceiling").textContent = number(h.height_m.at(-1), 0) + " m";
    $("volume-validation").textContent = validation(h);
    const cityName = next.cityName || next.run.city || "Stored scenario";
    $("volume-scene-title").textContent = cityName + " · " + modeName(next.mode) + " · run " + next.run.run_id;
    $("volume-wind").textContent = "Wind FROM " + number(h.weather.wind_direction_deg, 0) + "° · " + number(h.weather.wind_speed_ms) + " m/s · arrow points downwind";
    $("volume-peak").textContent = number(h.peak_ugm3) + " µg/m³ at " + number(h.peak_height_m) + " m";
    $("volume-sampling").textContent = h.shape.join(" × ") + " · " + number(h.resolution_m) + " m XY";
    $("volume-sampling-note").textContent = h.sampling_note + " The right-hand peak remains the native ground-grid result.";
    $("volume-flags").textContent = "Model flags: " + (h.flags.join(" · ") || "none returned") + ". " + validation(h) + ".";
    $("volume-description").textContent = cityName + ": " + modeName(next.mode) + ". " + h.label + ". " + h.method + ". " + $("volume-peak").textContent + " supplementary peak. " + $("volume-wind").textContent + ". " + validation(h) + ".";
    $("volume-station-list").replaceChildren();
    for (const station of h.stations) { const li = document.createElement("li"); li.textContent = station.name + ": " + number(station.value_ugm3) + " µg/m³ measured total, not added to this field"; $("volume-station-list").append(li); }
    if (!h.stations.length) $("volume-station-list").textContent = "No retained same-hour station observations.";
    rebuild(); resize();
    status("Stored XYZ field ready · " + modeName(next.mode) + " · " + validation(h) + (h.peak_ugm3 === 0 ? ". Engine returned a zero field; inspect model flags." : ". Height, quality and camera controls use cached data."));
    if ($("volume-section").checked) await updateSection();
  } catch (error) { if (ticket === serial) { clear(error.message); selection = next; fail(error.message); } }
  publishState();
}

async function updateSection() {
  if (!$("volume-section").checked) { dispose(sectionMesh); sectionMesh = null; requestRender(); return; }
  if (!selection?.run || !field) return;
  const run = selection.mode === "difference" ? selection.sourceRun : selection.run;
  const ticket = serial;
  status("Loading the stored along-wind section…");
  try {
    let data = await fetchSection(run);
    if (selection.mode === "difference") {
      const removed = await fetchSection(selection.baseline);
      if (JSON.stringify(data.distance_m) !== JSON.stringify(removed.distance_m) || JSON.stringify(data.height_m) !== JSON.stringify(removed.height_m) || removed.values_ugm3.flat().some((v) => v !== 0)) throw new Error("Stored section comparison geometry or zero field mismatch");
      data = { ...data, values_ugm3: data.values_ugm3.map((row, r) => row.map((v, c) => v - removed.values_ugm3[r][c])) };
    }
    if (ticket !== serial || !field) return;
    sectionData = data; buildSection(); requestRender();
    status("Upright plane: stored along-wind section through the first source. All retained sources contribute. " + validation(field.header) + ".");
  } catch (error) { status("Upright section unavailable: " + error.message); }
}

async function prepareDay(day) {
  if (dayPromise) return dayPromise;
  dayPromise = (async () => {
    let next = 0, complete = 0;
    const available = day.filter((h) => h.available);
    const worker = async () => { while (next < available.length) { await fetchVolume(available[next++]); status("Preparing 3D playback: " + (++complete) + "/" + available.length + " hourly volumes cached. Missing hours stay missing."); } };
    await Promise.all([worker(), worker()]);
    status("3D day ready · " + complete + " stored hourly volumes cached. No temporal interpolation."); publishState();
  })();
  try { await dayPromise; } finally { dayPromise = null; }
}

async function setView(next, focus = false) {
  view = next; root.dataset.view = view;
  tabs.forEach((tab) => { const active = tab.dataset.view === view; tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1; $(tab.getAttribute("aria-controls")).hidden = !active; if (active && focus) tab.focus(); });
  const url = new URL(location.href); url.searchParams.set("view", view); history.replaceState({}, "", url);
  updateExampleLinks();
  callbacks.onView?.(view);
  if (view === "3d") {
    await sync(selection);
    const day = callbacks.getDay?.(); if (day?.length) { try { await prepareDay(day); } catch (error) { status("3D day unavailable: " + error.message); } }
  }
  if (view === "section") await callbacks.onSection?.();
  publishState();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => setView(tab.dataset.view));
  tab.addEventListener("keydown", (event) => {
    let target;
    if (event.key === "ArrowRight") target = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") target = (index + tabs.length - 1) % tabs.length;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = tabs.length - 1;
    if (target !== undefined) { event.preventDefault(); setView(tabs[target].dataset.view, true); }
  });
});
$("controls-toggle").addEventListener("click", () => {
  const collapsed = document.querySelector(".vayu-workspace").classList.toggle("controls-collapsed");
  $("scenario-controls").hidden = collapsed; $("controls-toggle").setAttribute("aria-expanded", String(!collapsed));
  $("controls-toggle").textContent = collapsed ? "Show scenario controls" : "Hide scenario controls";
  callbacks.onView?.(view); resize();
});
$("camera-reset").addEventListener("click", () => resetCamera());
$("camera-top").addEventListener("click", () => resetCamera("top"));
$("camera-front").addEventListener("click", () => resetCamera("side"));
$("volume-height").addEventListener("input", () => { if (field) { buildSlice(); requestRender(); } });
for (const id of ["volume-display", "volume-exaggeration", "volume-quality", "volume-threshold", "volume-stations"]) $(id).addEventListener("change", rebuild);
$("volume-section").addEventListener("change", updateSection);
$("volume-return").addEventListener("click", () => setView("map"));
$("volume-retry").addEventListener("click", () => {
  if (renderer?.getContext().isContextLost()) { dispose(content); controls.dispose(); renderer.dispose(); renderer = scene = camera = controls = content = null; initialCamera = false; }
  sync(selection);
});
frame.addEventListener("keydown", (event) => {
  if (!controls || !field || (event.target !== frame && event.target !== canvas)) return;
  const offset = camera.position.clone().sub(controls.target), spherical = new THREE.Spherical().setFromVector3(offset);
  if (event.key === "ArrowLeft") spherical.theta -= .12;
  else if (event.key === "ArrowRight") spherical.theta += .12;
  else if (event.key === "ArrowUp") spherical.phi = Math.max(.05, spherical.phi - .12);
  else if (event.key === "ArrowDown") spherical.phi = Math.min(Math.PI / 2 - .02, spherical.phi + .12);
  else if (["+", "="].includes(event.key)) spherical.radius = Math.max(.25, spherical.radius * .85);
  else if (event.key === "-") spherical.radius = Math.min(28, spherical.radius / .85);
  else if (event.key.toLowerCase() === "r") { event.preventDefault(); resetCamera(); return; }
  else return;
  event.preventDefault(); camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(controls.target)); controls.update(); requestRender();
});
new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

window.VayuVolume = {
  get active() { return view === "3d"; }, get view() { return view; },
  attach(next) { callbacks = next; callbacks.onView?.(view); }, sync, clear, prepareDay, fetchSection,
};
// Set panel visibility before the 2D controller creates its map; hidden views do not request tiles.
root.dataset.view = view;
updateExampleLinks();
tabs.forEach((tab) => { const active = tab.dataset.view === view; tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1; $(tab.getAttribute("aria-controls")).hidden = !active; });
if (matchMedia("(max-width: 700px)").matches) $("controls-toggle").click();
publishState();
