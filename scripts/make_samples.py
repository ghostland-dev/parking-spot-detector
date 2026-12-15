"""Generate synthetic top-down car park images (license-free demo samples)."""
import math
import sys

import cv2
import numpy as np

rng = np.random.default_rng(7)
# BGR: white, silver, grey, dark grey, dark blue, red, beige, light blue, burgundy, white
COLORS = [(238, 238, 236), (192, 192, 196), (140, 140, 145), (85, 85, 90), (110, 60, 30), (40, 40, 190),
          (170, 200, 215), (200, 150, 90), (60, 30, 120), (245, 245, 245)]


def asphalt(h, w, base=95):
    img = np.full((h, w, 3), base, np.float32)
    noise = rng.normal(0, 9, (h, w, 1)).astype(np.float32)
    blotch = cv2.GaussianBlur(rng.normal(0, 18, (h // 8 + 1, w // 8 + 1, 1)).astype(np.float32), (0, 0), 3)
    blotch = cv2.resize(blotch, (w, h))[..., None]
    img += noise + blotch
    img[..., 0] += 3  # slightly blue-grey
    return np.clip(img, 0, 255).astype(np.uint8)


def rot(pts, cx, cy, a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[cx + x * c - y * s, cy + x * s + y * c] for x, y in pts])


def rounded_rect(L, W, r):
    pts = []
    for (cx, cy, a0) in [(L / 2 - r, W / 2 - r, 0), (-L / 2 + r, W / 2 - r, 90), (-L / 2 + r, -W / 2 + r, 180), (L / 2 - r, -W / 2 + r, 270)]:
        for k in range(0, 91, 15):
            t = math.radians(a0 + k)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def car(img, cx, cy, a, L, W, color):
    """Draw a top-down car: shadow, body, windows, roof highlight. `a` is the long-axis angle."""
    sh = rot(rounded_rect(L * 1.02, W * 1.04, W * 0.28), cx + W * 0.12, cy + W * 0.15, a)
    ov = img.copy(); cv2.fillPoly(ov, [sh.astype(np.int32)], (30, 30, 30)); cv2.addWeighted(ov, 0.45, img, 0.55, 0, img)
    body = rot(rounded_rect(L, W, W * 0.28), cx, cy, a)
    cv2.fillPoly(img, [body.astype(np.int32)], color, cv2.LINE_AA)
    dark = tuple(int(c * 0.6) for c in color)
    cv2.polylines(img, [body.astype(np.int32)], True, dark, max(1, int(W / 20)), cv2.LINE_AA)
    glass = (45, 40, 35)
    # windscreen (front = +x), rear window, side windows
    ws = rot([(L * 0.16, -W * 0.40), (L * 0.30, -W * 0.33), (L * 0.30, W * 0.33), (L * 0.16, W * 0.40)], cx, cy, a)
    rw = rot([(-L * 0.30, -W * 0.36), (-L * 0.20, -W * 0.40), (-L * 0.20, W * 0.40), (-L * 0.30, W * 0.36)], cx, cy, a)
    cv2.fillPoly(img, [ws.astype(np.int32)], glass, cv2.LINE_AA)
    cv2.fillPoly(img, [rw.astype(np.int32)], glass, cv2.LINE_AA)
    for side in (-1, 1):
        sw = rot([(-L * 0.18, side * W * 0.42), (L * 0.14, side * W * 0.42), (L * 0.14, side * W * 0.47), (-L * 0.18, side * W * 0.47)], cx, cy, a)
        cv2.fillPoly(img, [sw.astype(np.int32)], glass, cv2.LINE_AA)
    roof = rot([(-L * 0.18, -W * 0.36), (L * 0.14, -W * 0.38), (L * 0.14, W * 0.38), (-L * 0.18, W * 0.36)], cx, cy, a)
    light = tuple(min(255, int(c * 1.12 + 10)) for c in color)
    cv2.fillPoly(img, [roof.astype(np.int32)], light, cv2.LINE_AA)
    # mirrors
    for side in (-1, 1):
        m = rot([(L * 0.12, side * W * 0.5), (L * 0.16, side * W * 0.5), (L * 0.16, side * W * 0.6), (L * 0.12, side * W * 0.6)], cx, cy, a)
        cv2.fillPoly(img, [m.astype(np.int32)], dark, cv2.LINE_AA)


def row(img, x0, y0, angle, n, pitch, L, W, occupancy, line=True, facing=1):
    """A row of n spots. The row runs along `angle`; cars are perpendicular to it."""
    rx, ry = math.cos(angle), math.sin(angle)
    ux, uy = -ry * facing, rx * facing  # car long axis
    for i in range(n + 1):
        if not line:
            break
        bx, by = x0 + rx * (i - 0.5) * pitch, y0 + ry * (i - 0.5) * pitch
        p1 = (int(bx - ux * L * 0.62), int(by - uy * L * 0.62)); p2 = (int(bx + ux * L * 0.62), int(by + uy * L * 0.62))
        cv2.line(img, p1, p2, (225, 225, 225), max(2, int(W / 14)), cv2.LINE_AA)
    for i in range(n):
        if rng.random() < occupancy:
            cx = x0 + rx * i * pitch + rng.normal(0, W * 0.04)
            cy = y0 + ry * i * pitch + rng.normal(0, W * 0.04)
            a = math.atan2(uy, ux) + rng.normal(0, 0.03) + (math.pi if rng.random() < 0.3 else 0)
            car(img, cx, cy, a, L * rng.uniform(0.92, 1.06), W * rng.uniform(0.95, 1.05), COLORS[rng.integers(len(COLORS))])


def lot_landscape(path):
    h, w = 900, 1600
    img = asphalt(h, w)
    L, W, P = 96, 44, 58
    for k, y in enumerate([150, 290, 560, 700]):
        row(img, 120, y, 0, 23, P, L, W, [0.8, 0.55, 0.7, 0.35][k], facing=1 if k % 2 == 0 else -1)
    # A few arrows painted in the aisle
    for x in (400, 900, 1300):
        cv2.arrowedLine(img, (x - 50, 425), (x + 50, 425), (225, 225, 225), 6, cv2.LINE_AA, tipLength=0.4)
    cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 88])


def lot_portrait(path):
    h, w = 1500, 900
    img = asphalt(h, w, 100)
    L, W, P = 92, 42, 56
    for k, x in enumerate([130, 260, 600, 730]):
        row(img, x, 110, math.pi / 2, 23, P, L, W, [0.5, 0.75, 0.6, 0.3][k], facing=1 if k % 2 == 0 else -1)
    cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 88])


def lot_angled(path):
    h, w = 1100, 1400
    img = asphalt(h, w, 90)
    L, W, P = 88, 40, 54
    a = math.radians(-32)
    for k, (x, y) in enumerate([(120, 520), (190, 640), (420, 940), (490, 1060)]):
        row(img, x, y, a, 20, P, L, W, [0.7, 0.45, 0.65, 0.5][k], facing=1 if k % 2 == 0 else -1)
    cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 88])


def lot_far(path):
    """Large lot seen from high up: many small cars."""
    h, w = 900, 1400
    img = asphalt(h, w, 98)
    L, W, P = 44, 20, 27
    y = 90
    k = 0
    while y < h - 60:
        row(img, 60, y, 0, 47, P, L, W, rng.uniform(0.35, 0.9), facing=1 if k % 2 == 0 else -1)
        y += 62 if k % 2 == 0 else 96
        k += 1
    cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == "__main__":
    out = sys.argv[1]
    lot_landscape(f"{out}/aerial-landscape.jpg")
    lot_portrait(f"{out}/aerial-portrait.jpg")
    lot_angled(f"{out}/aerial-rotated.jpg")
    lot_far(f"{out}/aerial-far.jpg")
