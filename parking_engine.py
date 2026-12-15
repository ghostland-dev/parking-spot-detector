"""
Parking engine: vehicle detection and parking-spot inference.

Python twin of site/engine.js (the in-browser demo). Only needs numpy, OpenCV and onnxruntime.

1. Vehicles are detected with two ONNX models:
   - YOLO11n (COCO, 640 px): cars, motorbikes, buses, trucks seen from the ground or at an angle.
   - YOLO11n-OBB (DOTA aerial, 1024 px): "small/large vehicle" as rotated boxes, for drone and satellite views.
   Small or distant vehicles are found by also running both models on overlapping tiles,
   and everything is merged with a rotated-polygon NMS.
2. Spots are built in one of three ways:
   - "rows" (default): parked vehicles are grouped into rows, and gaps that fit one or more
     cars become free spots, sized and rotated like the cars around them.
   - "grid": the original fixed grid, scored with the overlap score.
   - custom spots (polygons) sent by the caller, scored with the same overlap score.
"""
from __future__ import annotations

import math
import os
from dataclasses import dataclass, field

import cv2
import numpy as np
import onnxruntime as ort

COCO_VEHICLES = {2: "car", 3: "motorcycle", 5: "bus", 7: "truck"}
DOTA_VEHICLES = {9: "large vehicle", 10: "small vehicle"}
MODEL_DIR = os.environ.get("MODEL_DIR", os.path.join(os.path.dirname(__file__), "models"))


# ---------------------------------------------------------------- geometry
def poly_area(p: np.ndarray) -> float:
    return float(abs(cv2.contourArea(p.astype(np.float32))))


def inter_area(p: np.ndarray, q: np.ndarray) -> float:
    a, _ = cv2.intersectConvexConvex(p.astype(np.float32), q.astype(np.float32))
    return float(max(a, 0.0))


def bounds(p: np.ndarray) -> tuple:
    return (float(p[:, 0].min()), float(p[:, 1].min()), float(p[:, 0].max()), float(p[:, 1].max()))


def touch(a, b) -> bool:
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


def rect_poly(cx, cy, ux, uy, L, W) -> np.ndarray:
    vx, vy, l, w = -uy, ux, L / 2, W / 2
    return np.array([[cx + ux * l + vx * w, cy + uy * l + vy * w], [cx - ux * l + vx * w, cy - uy * l + vy * w],
                     [cx - ux * l - vx * w, cy - uy * l - vy * w], [cx + ux * l - vx * w, cy + uy * l - vy * w]])


@dataclass
class Vehicle:
    cx: float
    cy: float
    ux: float  # unit vector of the long axis
    uy: float
    L: float  # long side
    W: float  # short side
    conf: float
    label: str
    src: str  # "coco" or "obb"
    aabb: bool
    poly: np.ndarray = field(repr=False)
    box: tuple = field(init=False, repr=False)
    area: float = field(init=False, repr=False)

    def __post_init__(self):
        self.box = bounds(self.poly)
        self.area = poly_area(self.poly)

    def to_dict(self):
        return {"label": self.label, "confidence": round(self.conf, 3), "source": self.src,
                "polygon": np.round(self.poly, 1).tolist(), "bbox": [round(v) for v in self.box]}


def from_box(x1, y1, x2, y2, conf, label, src) -> Vehicle:
    # Long axis taken as vertical: in ground-level photos a row of cars runs across the image.
    return Vehicle((x1 + x2) / 2, (y1 + y2) / 2, 0.0, 1.0, y2 - y1, x2 - x1, conf, label, src, True,
                   np.array([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], dtype=float))


def from_obb(cx, cy, w, h, a, conf, label, src) -> Vehicle:
    ux, uy, L, W = math.cos(a), math.sin(a), w, h
    if h > w:
        ux, uy, L, W = -math.sin(a), math.cos(a), h, w
    return Vehicle(cx, cy, ux, uy, L, W, conf, label, src, False, rect_poly(cx, cy, ux, uy, L, W))


# ---------------------------------------------------------------- detection
class Detector:
    def __init__(self, model_dir: str = MODEL_DIR):
        opts = ort.SessionOptions()
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        self.models = {}
        for kind, name in (("coco", "yolo11n.onnx"), ("obb", "yolo11n-obb.onnx")):
            path = os.path.join(model_dir, name)
            if not os.path.exists(path):
                raise FileNotFoundError(f"{path} not found. Run: python export_models.py")
            s = ort.InferenceSession(path, opts, providers=["CPUExecutionProvider"])
            self.models[kind] = (s, 640 if kind == "coco" else 1024)

    @staticmethod
    def _letterbox(img, size, zoom=1.0):
        h, w = img.shape[:2]
        r = min(size / w, size / h) / zoom
        nw, nh = round(w * r), round(h * r)
        px, py = round((size - nw) / 2 - 0.1), round((size - nh) / 2 - 0.1)
        canvas = np.full((size, size, 3), 114, np.uint8)
        canvas[py:py + nh, px:px + nw] = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
        t = canvas[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255.0
        return t, r, px, py

    def run_region(self, kind, img, rx, ry, rw, rh, min_conf, zoom=1.0, size=None):
        """Run one model on one region. zoom > 1 shrinks the region inside the input (zoom out).
        The OBB model has a dynamic input size: 1024 for the whole image, 640 for tiles."""
        session, default = self.models[kind]
        size = size or default
        t, r, px, py = self._letterbox(img[ry:ry + rh, rx:rx + rw], size, zoom)
        out = session.run(None, {session.get_inputs()[0].name: t})[0][0]  # [C, N]
        res = []
        if kind == "coco":
            scores = out[4:]
            cls = scores.argmax(0)
            best = scores[cls, np.arange(scores.shape[1])]
            for i in np.where((best >= min_conf) & np.isin(cls, list(COCO_VEHICLES)))[0]:
                cx, cy, w, h = out[:4, i]
                x1, y1 = (cx - w / 2 - px) / r + rx, (cy - h / 2 - py) / r + ry
                x2, y2 = (cx + w / 2 - px) / r + rx, (cy + h / 2 - py) / r + ry
                res.append(from_box(x1, y1, x2, y2, float(best[i]), COCO_VEHICLES[int(cls[i])], "coco"))
        else:
            scores = out[4:-1]
            cls = scores.argmax(0)
            best = scores[cls, np.arange(scores.shape[1])]
            for i in np.where((best >= min_conf) & np.isin(cls, list(DOTA_VEHICLES)))[0]:
                cx, cy, w, h, a = out[0, i], out[1, i], out[2, i], out[3, i], out[-1, i]
                res.append(from_obb((cx - px) / r + rx, (cy - py) / r + ry, w / r, h / r, float(a),
                                    float(best[i]), DOTA_VEHICLES[int(cls[i])], "obb"))
        return res

    def detect(self, img: np.ndarray, min_conf: float = 0.2, tiles: bool | None = None) -> dict:
        H, W = img.shape[:2]
        # Whole image: COCO, then the aerial model at normal scale and zoomed out.
        # The aerial model was trained on satellite images where cars are small, so close-up
        # drone shots need the zoomed-out pass.
        dets = self.run_region("coco", img, 0, 0, W, H, min_conf)
        dets += self.run_region("obb", img, 0, 0, W, H, min_conf)
        dets += self.run_region("obb", img, 0, 0, W, H, min_conf, zoom=1.6, size=640)
        dets = nms(dets)
        long_side = max(W, H)
        short = float(np.median([d.W for d in dets])) if dets else 0.0
        tiny = min(short * 640 / long_side, short * 1024 / long_side * 0.6) < 22 if short else long_side > 1000
        plan = []
        if tiles is not False and (tiny or tiles):
            t = short * 640 / 45 if short else long_side / 2
            t = max(320, min(t, long_side / 1.6))
            plan = tile_plan(W, H, round(t))
            if len(plan) > 12:  # keep it fast: at most ~12 tiles
                plan = tile_plan(W, H, round(math.sqrt(W * H / 7)))
        # Only zoom in with the model(s) that found something (both when nothing was found).
        use_coco = any(d.src == "coco" for d in dets) or not dets
        use_obb = any(d.src == "obb" for d in dets) or not dets
        for x, y, w, h in plan:
            if use_coco:
                dets += self.run_region("coco", img, x, y, w, h, min_conf)
            if use_obb:
                dets += self.run_region("obb", img, x, y, w, h, min_conf, size=640)
        if plan:
            dets = nms(dets)
        dets = drop_outliers(dets)
        return {"vehicles": dets, "tiles": len(plan),
                "aerial": sum(d.src == "obb" for d in dets) > len(dets) / 2}


def tile_plan(W, H, tile, ov=0.25):
    nx = max(1, math.ceil((W - tile * ov) / (tile * (1 - ov))))
    ny = max(1, math.ceil((H - tile * ov) / (tile * (1 - ov))))
    tw, th = min(W, tile), min(H, tile)
    out = []
    for j in range(ny):
        for i in range(nx):
            x = 0 if nx == 1 else round(i * (W - tw) / (nx - 1))
            y = 0 if ny == 1 else round(j * (H - th) / (ny - 1))
            out.append((x, y, tw, th))
    return out


def nms(dets):
    """Rotated NMS: drop a detection that overlaps a stronger one, or sits mostly inside it."""
    dets = sorted(dets, key=lambda d: -d.conf)
    keep, kb = [], np.empty((len(dets), 4))
    for d in dets:
        db, da = d.box, d.area
        n = len(keep)
        near = np.where((kb[:n, 0] < db[2]) & (db[0] < kb[:n, 2]) & (kb[:n, 1] < db[3]) & (db[1] < kb[:n, 3]))[0]
        drop = False
        for i in near:
            k = keep[i]
            inter = inter_area(d.poly, k.poly)
            small = inter / min(da, k.area)
            # A weaker box that crosses a stronger one at a different angle is a misfit (often a tile artefact).
            skew = abs(d.ux * k.ux + d.uy * k.uy) < 0.94
            if inter / (da + k.area - inter) > 0.45 or small > 0.7 or (skew and small > 0.3):
                drop = True
                break
        if not drop:
            kb[n] = db
            keep.append(d)
    return keep


def drop_outliers(dets):
    """Drop aerial boxes much smaller than the typical one (bits of cars, markings)."""
    areas = [d.area for d in dets if d.src == "obb"]
    if len(areas) < 5:
        return dets
    m = float(np.median(areas))
    return [d for d in dets if d.src != "obb" or d.area > 0.3 * m]


# ---------------------------------------------------------------- spots
def _spot(poly, status, **extra):
    return {"polygon": np.asarray(poly, float), "status": status, **extra}


def _groups(n, linked):
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(n):
        for j in range(i + 1, n):
            if linked(i, j):
                parent[find(i)] = find(j)
    g = {}
    for i in range(n):
        g.setdefault(find(i), []).append(i)
    return list(g.values())


def rows_layout(vehicles):
    V = [v for v in vehicles if v.L > 0 and v.W > 0]

    def mean_axis(a, b):
        dot = a.ux * b.ux + a.uy * b.uy
        s = 1 if dot >= 0 else -1
        ux, uy = a.ux + s * b.ux, a.uy + s * b.uy
        n = math.hypot(ux, uy) or 1
        return ux / n, uy / n, dot

    def relation(i, j):
        """'side' (side by side in a row), 'tandem' (nose to tail) or None."""
        a, b = V[i], V[j]
        if a.aabb != b.aabb:
            return None
        ux, uy, dot = mean_axis(a, b)
        if abs(dot) < 0.94:  # more than ~20 degrees apart
            return None
        if max(a.W, b.W) > 1.8 * min(a.W, b.W):  # very different sizes: different depth or vehicle type
            return None
        dx, dy = b.cx - a.cx, b.cy - a.cy
        along, across = abs(dx * ux + dy * uy), abs(-dx * uy + dy * ux)
        L, W = (a.L + b.L) / 2, (a.W + b.W) / 2
        if a.aabb:  # ground-level photo: rows run across the image, keep them tight vertically
            Lm = min(a.L, b.L)
            if (along < 0.3 * Lm and across < 3.3 * W) or (along < 0.15 * Lm and across < 9 * W):
                return "side"
            return None
        if (along < 0.45 * L and across < 3.3 * W) or (along < 0.22 * L and across < 9 * W):
            return "side"
        if across < 0.4 * W and along < 2.8 * L:
            return "tandem"
        return None

    n = len(V)
    rel = {(i, j): relation(i, j) for i in range(n) for j in range(i + 1, n)}
    in_row = {k for (i, j), r in rel.items() if r == "side" for k in (i, j)}

    def linked(i, j):
        r = rel[(i, j)]
        # Nose-to-tail only counts for cars that have no side-by-side neighbour (street parking).
        # Otherwise two cars facing each other across an aisle would be joined into a fake row.
        return r == "side" or (r == "tandem" and i not in in_row and j not in in_row)

    spots = [_spot(v.poly, "occupied", vehicle=i, confidence=round(v.conf, 3)) for i, v in enumerate(V)]
    rows = [g for g in _groups(len(V), linked) if len(g) >= 2]
    for g in rows:
        cars = [V[i] for i in g]
        c = np.array([[v.cx, v.cy] for v in cars])
        x, y = (c - c.mean(0)).T
        th = 0.5 * math.atan2(2 * (x * y).sum(), (x * x).sum() - (y * y).sum())
        rx, ry = math.cos(th), math.sin(th)
        cars.sort(key=lambda v: v.cx * rx + v.cy * ry)
        crossing = abs(cars[0].ux * rx + cars[0].uy * ry) < 0.6

        def ext(v):
            return v.W if crossing else v.L

        ratios = []
        for a, b in zip(cars, cars[1:]):
            d, e = math.hypot(b.cx - a.cx, b.cy - a.cy), (ext(a) + ext(b)) / 2
            if d < 1.7 * e:
                ratios.append(d / e)
        pitch = min(1.6, max(1.02, float(np.median(ratios)) if ratios else 1.2))
        for a, b in zip(cars, cars[1:]):
            d = math.hypot(b.cx - a.cx, b.cy - a.cy)
            e = (ext(a) + ext(b)) / 2
            missing = round(d / (pitch * e)) - 1
            if missing < 1 or missing > 12:
                continue
            ux, uy, _ = mean_axis(a, b)
            for s in range(1, missing + 1):
                t = s / (missing + 1)
                cx, cy = a.cx + (b.cx - a.cx) * t, a.cy + (b.cy - a.cy) * t
                L, W = a.L + (b.L - a.L) * t, a.W + (b.W - a.W) * t
                if a.aabb:
                    w, h = min(d / (missing + 1), W * pitch) * 0.92, L
                    poly = np.array([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]])
                elif crossing:
                    poly = rect_poly(cx, cy, ux, uy, L * 1.02, min(d / (missing + 1), W * pitch) * 0.92)
                else:
                    poly = rect_poly(cx, cy, ux, uy, min(d / (missing + 1), L * pitch) * 0.92, W * 1.02)
                pa, pb = poly_area(poly), bounds(poly)
                if any(touch(v.box, pb) and inter_area(v.poly, poly) > 0.3 * pa for v in V):
                    continue
                if any(touch(bounds(o["polygon"]), pb) and inter_area(o["polygon"], poly) > 0.3 * pa for o in spots):
                    continue
                spots.append(_spot(poly, "free", inferred=True))
    return spots, len(rows)


def grid_layout(W, H):
    cols = min(max(4, W // 250), 8)
    rows = min(max(3, H // 150), 6)
    sw, sh = W // cols, H // rows
    return [_spot([[j * sw, i * sh], [(j + 1) * sw, i * sh], [(j + 1) * sw, (i + 1) * sh], [j * sw, (i + 1) * sh]], "free")
            for i in range(rows) for j in range(cols)]


def score(spots, vehicles):
    """Original overlap score: coverage 50%, IoU 25%, centre proximity 15%, confidence 10%. Occupied above 0.12."""
    for s in spots:
        p = s["polygon"]
        s["status"], s["confidence"] = "free", 0.0
        sa, sb = poly_area(p), bounds(p)
        if sa <= 0:
            continue
        scx, scy = (sb[0] + sb[2]) / 2, (sb[1] + sb[3]) / 2
        diag = math.hypot(sb[2] - sb[0], sb[3] - sb[1])
        for v in vehicles:
            if not touch(sb, v.box):
                continue
            inter = inter_area(p, v.poly)
            if inter <= 0:
                continue
            cov, iou = inter / sa, inter / (sa + v.area - inter)
            dist = math.hypot(v.cx - scx, v.cy - scy) / diag
            sc = cov * 0.5 + iou * 0.25 + v.conf * 0.1 + ((0.6 - dist) / 0.6 * 0.15 if dist < 0.6 else 0)
            if sc > 0.12:
                s["status"] = "occupied"
                s["confidence"] = round(max(s["confidence"], v.conf * min(sc * 2, 1)), 3)
    return spots


def analyse(detector: Detector, img: np.ndarray, mode: str = "rows", min_conf: float = 0.2, spots=None) -> dict:
    """Full pipeline. `spots` is an optional list of polygons ([[x, y], ...]) drawn by the caller."""
    H, W = img.shape[:2]
    det = detector.detect(img, min_conf=min_conf)
    vehicles, rows = det["vehicles"], 0
    if spots:
        layout = score([_spot(p, "free", drawn=True) for p in spots], vehicles)
    elif mode == "grid":
        layout = score(grid_layout(W, H), vehicles)
    else:
        layout, rows = rows_layout(vehicles)
    free = sum(s["status"] == "free" for s in layout)
    return {"vehicles": vehicles, "spots": layout, "rows": rows, "tiles": det["tiles"], "aerial": det["aerial"],
            "total_spots": len(layout), "free_spots": free, "occupied_spots": len(layout) - free}


def draw(img: np.ndarray, result: dict, show_vehicles: bool = True) -> np.ndarray:
    out = img.copy()
    overlay = out.copy()
    s = max(1, round(max(img.shape[:2]) / 900))
    for sp in result["spots"]:
        color = (38, 38, 220) if sp["status"] == "occupied" else (74, 163, 22)
        cv2.fillPoly(overlay, [sp["polygon"].round().astype(np.int32)], color)
    out = cv2.addWeighted(overlay, 0.28, out, 0.72, 0)
    for sp in result["spots"]:
        color = (38, 38, 220) if sp["status"] == "occupied" else (74, 163, 22)
        cv2.polylines(out, [sp["polygon"].round().astype(np.int32)], True, color, 2 * s, cv2.LINE_AA)
    if show_vehicles:
        for v in result["vehicles"]:
            cv2.polylines(out, [v.poly.round().astype(np.int32)], True, (255, 200, 0), s, cv2.LINE_AA)
    text = f"Free: {result['free_spots']}/{result['total_spots']}"
    (w, h), b = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.9 * s, 2 * s)
    cv2.rectangle(out, (10, 10), (30 + w, 30 + h + b), (0, 0, 0), -1)
    cv2.putText(out, text, (20, 20 + h), cv2.FONT_HERSHEY_SIMPLEX, 0.9 * s, (255, 255, 255), 2 * s, cv2.LINE_AA)
    return out
