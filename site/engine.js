/*
 * Parking engine, browser version. Mirrors parking_engine.py.
 *
 * 1. Detect vehicles with two models:
 *    - YOLO11n (COCO, 640): cars, motorbikes, buses and trucks seen from the ground or at an angle.
 *    - YOLO11n-OBB (DOTA aerial, 1024): "small vehicle" / "large vehicle" as rotated boxes, for drone and satellite views.
 *    Small or distant vehicles are found by also running the models on overlapping tiles.
 *    All detections are merged with a rotated-polygon NMS.
 * 2. Build parking spots:
 *    - "rows": parked vehicles are grouped into rows; gaps in a row that fit one or more cars become free spots.
 *    - "grid": the original fixed grid with the overlap score.
 *    - spots drawn by hand are scored with the same overlap score.
 */
(function () {
  "use strict";

  const COCO_VEHICLES = { 2: "car", 3: "motorcycle", 5: "bus", 7: "truck" };
  const DOTA_VEHICLES = { 9: "large vehicle", 10: "small vehicle" };

  // ---------- geometry ----------
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

  // Sutherland–Hodgman clipping of convex polygon `subject` by convex polygon `clip`.
  function clipPoly(subject, clip) {
    let out = subject;
    const ccw = signedArea(clip) > 0;
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length], inp = out; out = [];
      const inside = P => { const c = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]); return ccw ? c >= 0 : c <= 0; };
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j], Q = inp[(j + 1) % inp.length], pin = inside(P), qin = inside(Q);
        if (pin) out.push(P);
        if (pin !== qin) out.push(intersect(A, B, P, Q));
      }
    }
    return out;
  }
  function signedArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function intersect(A, B, P, Q) {
    const a1 = B[1] - A[1], b1 = A[0] - B[0], c1 = a1 * A[0] + b1 * A[1];
    const a2 = Q[1] - P[1], b2 = P[0] - Q[0], c2 = a2 * P[0] + b2 * P[1];
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-9) return P;
    return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
  }
  const interArea = (p, q) => { const c = clipPoly(p, q); return c.length > 2 ? area(c) : 0; };
  function bounds(p) { let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; for (const [x, y] of p) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); } return [x1, y1, x2, y2]; }
  const boxesTouch = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // Oriented rectangle -> polygon. `u` is the unit long axis, L the long side, W the short side.
  function rectPoly(cx, cy, ux, uy, L, W) {
    const vx = -uy, vy = ux, l = L / 2, w = W / 2;
    return [[cx + ux * l + vx * w, cy + uy * l + vy * w], [cx - ux * l + vx * w, cy - uy * l + vy * w],
            [cx - ux * l - vx * w, cy - uy * l - vy * w], [cx + ux * l - vx * w, cy + uy * l - vy * w]];
  }

  // Vehicle from an axis-aligned box (COCO). Long axis is taken as vertical: in ground-level photos
  // a row of parked cars runs across the image, so neighbours sit side by side along x.
  function fromBox(x1, y1, x2, y2, conf, label, src) {
    const w = x2 - x1, h = y2 - y1;
    return { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, ux: 0, uy: 1, L: h, W: w, aabb: true,
             poly: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], conf, label, src };
  }
  // Vehicle from a rotated box (OBB): centre, size, angle in radians.
  function fromObb(cx, cy, w, h, a, conf, label, src) {
    let ux = Math.cos(a), uy = Math.sin(a), L = w, W = h;
    if (h > w) { ux = -Math.sin(a); uy = Math.cos(a); L = h; W = w; }
    return { cx, cy, ux, uy, L, W, aabb: false, poly: rectPoly(cx, cy, ux, uy, L, W), conf, label, src };
  }

  // ---------- models ----------
  const models = {};
  let provider = "wasm";

  async function createSession(url) {
    const tries = [];
    if (navigator.gpu) tries.push(["webgpu"]);
    tries.push(["wasm"]);
    let last;
    for (const ep of tries) {
      try { const s = await ort.InferenceSession.create(url, { executionProviders: ep, graphOptimizationLevel: "all" }); provider = ep[0]; return s; }
      catch (e) { last = e; }
    }
    throw last;
  }

  async function load(base, onProgress) {
    // The OBB model is exported with a dynamic input size: 1024 for the whole image, 640 for tiles.
    const list = [["coco", base + "yolo11n.onnx", 640], ["obb", base + "yolo11n-obb.onnx", 1024]];
    let done = 0;
    await Promise.all(list.map(async ([k, url, size]) => {
      models[k] = { session: await createSession(url), size };
      onProgress && onProgress(++done / list.length);
    }));
    return provider;
  }

  // Letterbox a region of the source into a size×size tensor (grey 114 padding, like Ultralytics).
  function letterbox(src, rx, ry, rw, rh, size, zoom) {
    const r = Math.min(size / rw, size / rh) / (zoom || 1);
    const nw = Math.round(rw * r), nh = Math.round(rh * r);
    const px = Math.round((size - nw) / 2 - 0.1), py = Math.round((size - nh) / 2 - 0.1);
    const c = new OffscreenCanvas(size, size), ctx = c.getContext("2d");
    ctx.fillStyle = "rgb(114,114,114)"; ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, rx, ry, rw, rh, px, py, nw, nh);
    const d = ctx.getImageData(0, 0, size, size).data, n = size * size, t = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { t[i] = d[i * 4] / 255; t[n + i] = d[i * 4 + 1] / 255; t[2 * n + i] = d[i * 4 + 2] / 255; }
    return { tensor: new ort.Tensor("float32", t, [1, 3, size, size]), r, px, py };
  }

  // Run one model on one region and return vehicles in full-image coordinates.
  // zoom > 1 shrinks the region inside the model input (zoom out).
  async function runRegion(kind, src, rx, ry, rw, rh, minConf, zoom, size) {
    const m = models[kind], lb = letterbox(src, rx, ry, rw, rh, size || m.size, zoom);
    const out = await m.session.run({ [m.session.inputNames[0]]: lb.tensor });
    const o = out[m.session.outputNames[0]], data = o.data, N = o.dims[2], C = o.dims[1];
    const toX = x => (x - lb.px) / lb.r + rx, toY = y => (y - lb.py) / lb.r + ry, toS = s => s / lb.r;
    const res = [];
    if (kind === "coco") {
      for (let i = 0; i < N; i++) {
        let best = 0, cls = -1;
        for (let c = 4; c < C; c++) { const s = data[c * N + i]; if (s > best) { best = s; cls = c - 4; } }
        if (best < minConf || !(cls in COCO_VEHICLES)) continue;
        const cx = data[i], cy = data[N + i], w = data[2 * N + i], h = data[3 * N + i];
        res.push(fromBox(toX(cx - w / 2), toY(cy - h / 2), toX(cx + w / 2), toY(cy + h / 2), best, COCO_VEHICLES[cls], "coco"));
      }
    } else {
      const nc = C - 5;
      for (let i = 0; i < N; i++) {
        let best = 0, cls = -1;
        for (let c = 0; c < nc; c++) { const s = data[(4 + c) * N + i]; if (s > best) { best = s; cls = c; } }
        if (best < minConf || !(cls in DOTA_VEHICLES)) continue;
        res.push(fromObb(toX(data[i]), toY(data[N + i]), toS(data[2 * N + i]), toS(data[3 * N + i]), data[(C - 1) * N + i], best, DOTA_VEHICLES[cls], "obb"));
      }
    }
    return res;
  }

  // Overlapping tiles of roughly `tile` px covering the image.
  function tiles(W, H, tile) {
    const out = [], ov = 0.25;
    const nx = Math.max(1, Math.ceil((W - tile * ov) / (tile * (1 - ov)))), ny = Math.max(1, Math.ceil((H - tile * ov) / (tile * (1 - ov))));
    const tw = Math.min(W, tile), th = Math.min(H, tile);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = nx === 1 ? 0 : Math.round(i * (W - tw) / (nx - 1)), y = ny === 1 ? 0 : Math.round(j * (H - th) / (ny - 1));
      out.push([x, y, tw, th]);
    }
    return out;
  }

  // Rotated NMS. A detection is dropped when it overlaps a stronger one (IoU > 0.45)
  // or is mostly inside it (a vehicle cut in half at a tile edge).
  function nms(dets) {
    dets.sort((a, b) => b.conf - a.conf);
    const keep = [];
    for (const d of dets) {
      d.box = d.box || bounds(d.poly); d.area = d.area || area(d.poly);
      let drop = false;
      for (const k of keep) {
        if (!boxesTouch(d.box, k.box)) continue;
        const inter = interArea(d.poly, k.poly), small = inter / Math.min(d.area, k.area);
        // A weaker box crossing a stronger one at a different angle is a misfit (often a tile artefact).
        const skew = Math.abs(d.ux * k.ux + d.uy * k.uy) < 0.94;
        if (inter / (d.area + k.area - inter) > 0.45 || small > 0.7 || (skew && small > 0.3)) { drop = true; break; }
      }
      if (!drop) keep.push(d);
    }
    return keep;
  }

  const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /*
   * Detect vehicles. Two passes:
   *  1. Both models on the whole image.
   *  2. Tiles, when vehicles look small in the model input or when nothing was found on a large image.
   * `onStep(label, fraction, region)` reports progress; `region` is the tile being scanned.
   */
  async function detect(src, opts = {}) {
    const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height;  // <img>, canvas or ImageBitmap
    const minConf = opts.minConf ?? 0.2, step = opts.onStep || (() => {});
    const t0 = performance.now();
    let dets = [];
    step("Scanning the whole image", 0.05, [0, 0, W, H]);
    dets.push(...await runRegion("coco", src, 0, 0, W, H, minConf));
    step("Looking from above (aerial model)", 0.15, [0, 0, W, H]);
    dets.push(...await runRegion("obb", src, 0, 0, W, H, minConf));
    // The aerial model learned from satellite images where cars are small: zoom out for close-up drone shots.
    step("Zooming out for big vehicles", 0.25, [0, 0, W, H]);
    dets.push(...await runRegion("obb", src, 0, 0, W, H, minConf, 1.6, 640));
    dets = nms(dets);

    // Size of a typical vehicle in the input of each model.
    const longSide = Math.max(W, H);
    const short = median(dets.map(d => d.W));
    const tiny = short > 0 ? Math.min(short * 640 / longSide, short * 1024 / longSide * 0.6) < 22 : longSide > 1000;
    let plan = [];
    if (opts.tiles !== false && (tiny || opts.tiles === true)) {
      // Pick a tile size so that a typical vehicle is ~45 px in the 640 input, within sensible limits.
      let t = short > 0 ? short * 640 / 45 : longSide / 2;
      t = Math.max(320, Math.min(t, longSide / 1.6));
      plan = tiles(W, H, Math.round(t));
      if (plan.length > 12) plan = tiles(W, H, Math.round(Math.sqrt(W * H / 7))); // keep it fast: at most ~12 tiles
    }
    // Only zoom in with the model(s) that found something (both when nothing was found).
    const useCoco = !dets.length || dets.some(d => d.src === "coco"), useObb = !dets.length || dets.some(d => d.src === "obb");
    for (let i = 0; i < plan.length; i++) {
      const [x, y, w, h] = plan[i];
      step(`Zooming in: tile ${i + 1} of ${plan.length}`, 0.3 + 0.65 * i / plan.length, plan[i]);
      if (useCoco) dets.push(...await runRegion("coco", src, x, y, w, h, minConf));
      if (useObb) dets.push(...await runRegion("obb", src, x, y, w, h, minConf, 1, 640));
    }
    if (plan.length) dets = nms(dets);
    // Drop aerial boxes much smaller than the typical one (bits of cars, markings).
    const obbAreas = dets.filter(d => d.src === "obb").map(d => d.area);
    if (obbAreas.length >= 5) { const m = median(obbAreas); dets = dets.filter(d => d.src !== "obb" || d.area > 0.3 * m); }
    step("Building parking rows", 0.98, null);
    return { vehicles: dets, tiles: plan.length, ms: Math.round(performance.now() - t0), provider,
             aerial: dets.filter(d => d.src === "obb").length > dets.length / 2 };
  }

  // ---------- spots ----------
  function makeSpot(poly, status, extra) { return Object.assign({ poly, status, box: bounds(poly), area: area(poly) }, extra); }

  // Union–find.
  function groups(n, linked) {
    const p = [...Array(n).keys()], f = i => (p[i] === i ? i : (p[i] = f(p[i])));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (linked(i, j)) p[f(i)] = f(j);
    const g = {}; for (let i = 0; i < n; i++) (g[f(i)] = g[f(i)] || []).push(i);
    return Object.values(g);
  }

  /*
   * Rows: two vehicles are neighbours when they point the same way and sit side by side
   * (offset across their long axis, aligned along it) or nose to tail (parallel parking).
   * Each row is ordered along its main direction; a gap wider than the local spot pitch
   * becomes one or more free spots, sized and rotated like the cars around it.
   */
  function rowsLayout(vehicles) {
    const V = vehicles.filter(v => v.L > 0 && v.W > 0);
    // "side" (side by side in a row), "tandem" (nose to tail) or null.
    const relation = (a, b) => {
      if (a.aabb !== b.aabb) return null;
      const dot = a.ux * b.ux + a.uy * b.uy;
      if (Math.abs(dot) < 0.94) return null; // more than ~20° apart
      if (Math.max(a.W, b.W) > 1.8 * Math.min(a.W, b.W)) return null; // different depth or vehicle type
      let ux = a.ux + Math.sign(dot) * b.ux, uy = a.uy + Math.sign(dot) * b.uy; const n = Math.hypot(ux, uy); ux /= n; uy /= n;
      const dx = b.cx - a.cx, dy = b.cy - a.cy, along = Math.abs(dx * ux + dy * uy), across = Math.abs(-dx * uy + dy * ux);
      const L = (a.L + b.L) / 2, W = (a.W + b.W) / 2;
      if (a.aabb) { // ground-level photo: rows run across the image, keep them tight vertically
        const Lm = Math.min(a.L, b.L);
        return (along < 0.3 * Lm && across < 3.3 * W) || (along < 0.15 * Lm && across < 9 * W) ? "side" : null;
      }
      if ((along < 0.45 * L && across < 3.3 * W) || (along < 0.22 * L && across < 9 * W)) return "side";
      if (across < 0.4 * W && along < 2.8 * L) return "tandem";
      return null;
    };
    const n = V.length, rel = {}, inRow = new Set();
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const r = relation(V[i], V[j]); rel[i * n + j] = r;
      if (r === "side") { inRow.add(i); inRow.add(j); }
    }
    // Nose-to-tail only counts for cars with no side-by-side neighbour (street parking);
    // otherwise two cars facing each other across an aisle would form a fake row.
    const linked = (i, j) => { const r = rel[i * n + j]; return r === "side" || (r === "tandem" && !inRow.has(i) && !inRow.has(j)); };
    const spots = [];
    V.forEach((v, i) => { v.id = i; spots.push(makeSpot(v.poly, "occupied", { vehicle: i, conf: v.conf })); });
    const rows = groups(V.length, linked).filter(g => g.length >= 2);
    for (const g of rows) {
      const cars = g.map(i => V[i]);
      // Main direction of the row (principal axis of the centres).
      const mx = cars.reduce((s, c) => s + c.cx, 0) / cars.length, my = cars.reduce((s, c) => s + c.cy, 0) / cars.length;
      let sxx = 0, syy = 0, sxy = 0;
      for (const c of cars) { const x = c.cx - mx, y = c.cy - my; sxx += x * x; syy += y * y; sxy += x * y; }
      const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), rx = Math.cos(th), ry = Math.sin(th);
      cars.sort((a, b) => (a.cx * rx + a.cy * ry) - (b.cx * rx + b.cy * ry));
      // Is the row side by side (cars cross the row) or nose to tail?
      const crossing = Math.abs(cars[0].ux * rx + cars[0].uy * ry) < 0.6;
      const ext = c => (crossing ? c.W : c.L);
      // Spot pitch: median distance between close neighbours, relative to their size (handles perspective).
      const ratios = [];
      for (let k = 0; k + 1 < cars.length; k++) {
        const a = cars[k], b = cars[k + 1], d = Math.hypot(b.cx - a.cx, b.cy - a.cy), e = (ext(a) + ext(b)) / 2;
        if (d < 1.7 * e) ratios.push(d / e);
      }
      const pitch = Math.min(1.6, Math.max(1.02, ratios.length ? median(ratios) : 1.2));
      for (let k = 0; k + 1 < cars.length; k++) {
        const a = cars[k], b = cars[k + 1], d = Math.hypot(b.cx - a.cx, b.cy - a.cy);
        const e = (ext(a) + ext(b)) / 2, missing = Math.round(d / (pitch * e)) - 1;
        if (missing < 1 || missing > 12) continue;
        const dot = a.ux * b.ux + a.uy * b.uy;
        let ux = a.ux + Math.sign(dot || 1) * b.ux, uy = a.uy + Math.sign(dot || 1) * b.uy; const n = Math.hypot(ux, uy); ux /= n; uy /= n;
        for (let s = 1; s <= missing; s++) {
          const t = s / (missing + 1);
          const cx = a.cx + (b.cx - a.cx) * t, cy = a.cy + (b.cy - a.cy) * t;
          const L = a.L + (b.L - a.L) * t, W = a.W + (b.W - a.W) * t;
          // Free spot footprint: one pitch wide across the row, a car long.
          const poly = a.aabb
            ? (() => { const w = Math.min(d / (missing + 1), W * pitch) * 0.92, h = L; return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]; })()
            : crossing ? rectPoly(cx, cy, ux, uy, L * 1.02, Math.min(d / (missing + 1), W * pitch) * 0.92)
                       : rectPoly(cx, cy, ux, uy, Math.min(d / (missing + 1), L * pitch) * 0.92, W * 1.02);
          const sp = makeSpot(poly, "free", { inferred: true });
          // Skip if a vehicle actually sits there (e.g. one the row test didn't link).
          if (V.some(v => boxesTouch(bounds(v.poly), sp.box) && interArea(v.poly, poly) > 0.3 * sp.area)) continue;
          if (spots.some(o => boxesTouch(o.box, sp.box) && interArea(o.poly, poly) > 0.3 * sp.area)) continue;
          spots.push(sp);
        }
      }
    }
    return { spots, rows: rows.length };
  }

  // Occupancy score from the original project: coverage 50%, IoU 25%, centre proximity 15%, confidence 10%.
  function score(spots, vehicles) {
    for (const s of spots) {
      if (s.manual === "free" || s.manual === "occupied") { s.status = s.manual; continue; }
      s.status = "free"; s.conf = 0;
      const [x1, y1, x2, y2] = s.box, scx = (x1 + x2) / 2, scy = (y1 + y2) / 2, diag = Math.hypot(x2 - x1, y2 - y1);
      for (const v of vehicles) {
        const vb = v.box || bounds(v.poly);
        if (!boxesTouch(s.box, vb)) continue;
        const inter = interArea(s.poly, v.poly); if (inter <= 0) continue;
        const va = v.area || area(v.poly), cov = inter / s.area, iou = inter / (s.area + va - inter);
        const dist = Math.hypot(v.cx - scx, v.cy - scy) / diag;
        let sc = cov * 0.5 + iou * 0.25 + v.conf * 0.1;
        if (dist < 0.6) sc += (0.6 - dist) / 0.6 * 0.15;
        if (sc > 0.12) { s.status = "occupied"; s.conf = Math.max(s.conf, v.conf * Math.min(sc * 2, 1)); }
      }
    }
    return spots;
  }

  function gridLayout(W, H) {
    const cols = Math.min(Math.max(4, Math.floor(W / 250)), 8), rows = Math.min(Math.max(3, Math.floor(H / 150)), 6);
    const sw = Math.floor(W / cols), sh = Math.floor(H / rows), spots = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const x = j * sw, y = i * sh;
      spots.push(makeSpot([[x, y], [x + sw, y], [x + sw, y + sh], [x, y + sh]], "free"));
    }
    return spots;
  }

  function rectSpot(x1, y1, x2, y2) {
    const a = Math.min(x1, x2), b = Math.min(y1, y2), c = Math.max(x1, x2), d = Math.max(y1, y2);
    return makeSpot([[a, b], [c, b], [c, d], [a, d]], "free", { drawn: true });
  }

  const inside = (pt, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };

  self.ParkingEngine = { load, detect, rowsLayout, gridLayout, score, rectSpot, inside, bounds, area, get provider() { return provider; } };
})();
