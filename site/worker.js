// Runs detection off the main thread so the page stays smooth.
importScripts("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.all.min.js", "engine.js");
ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";

const strip = v => ({ cx: v.cx, cy: v.cy, ux: v.ux, uy: v.uy, L: v.L, W: v.W, aabb: v.aabb, poly: v.poly, conf: v.conf, label: v.label, src: v.src, box: v.box, area: v.area });

onmessage = async ({ data }) => {
  try {
    if (data.type === "load") {
      postMessage({ type: "loaded", provider: await ParkingEngine.load(data.base) });
    } else if (data.type === "detect") {
      const res = await ParkingEngine.detect(data.bitmap, {
        minConf: data.minConf, tiles: data.tiles,
        onStep: (label, f, region) => postMessage({ type: "step", label, f, region }),
      });
      data.bitmap.close();
      postMessage({ type: "result", result: { ...res, vehicles: res.vehicles.map(strip) } });
    }
  } catch (e) {
    postMessage({ type: "error", error: String(e && e.message || e) });
  }
};
