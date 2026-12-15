"""Tests for parking_engine. Run: python -m pytest tests (the end-to-end test needs models/)."""
import math
import os
import sys

import cv2
import numpy as np
import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import parking_engine as pe  # noqa: E402

SAMPLES = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "site", "samples")


def car(cx, cy, angle=math.pi / 2, L=90, W=40):
    return pe.from_obb(cx, cy, L, W, angle, 0.9, "small vehicle", "obb")


def test_gap_in_a_row_becomes_free_spots():
    # 6 cars side by side with a 2-car gap in the middle (pitch 55 px).
    xs = [0, 1, 2, 5, 6, 7]
    spots, rows = pe.rows_layout([car(100 + 55 * i, 200) for i in xs])
    free = [s for s in spots if s["status"] == "free"]
    assert rows == 1
    assert len(free) == 2
    centres = sorted(float(s["polygon"][:, 0].mean()) for s in free)
    assert centres == pytest.approx([100 + 55 * 3, 100 + 55 * 4], abs=3)


def test_rotated_row():
    a = math.radians(-30)
    rx, ry = math.cos(a), math.sin(a)
    cars = [car(300 + rx * 55 * i, 300 + ry * 55 * i, angle=a + math.pi / 2) for i in (0, 1, 3, 4)]
    spots, rows = pe.rows_layout(cars)
    assert rows == 1 and sum(s["status"] == "free" for s in spots) == 1


def test_cars_facing_across_an_aisle_are_not_a_row():
    # Two rows facing each other: nose-to-nose pairs must not create free spots between rows.
    cars = [car(100 + 55 * i, 200) for i in range(4)] + [car(100 + 55 * i, 300) for i in range(4)]
    spots, rows = pe.rows_layout(cars)
    assert rows == 2
    assert not any(s["status"] == "free" for s in spots)


def test_nms_merges_duplicates_and_keeps_neighbours():
    a, b, c = car(100, 100), car(102, 101), car(155, 100)
    b.conf = 0.5
    kept = pe.nms([a, b, c])
    assert len(kept) == 2 and a in kept and c in kept


def test_grid_score_matches_the_original_rule():
    spots = pe.grid_layout(1000, 450)
    v = pe.from_box(10, 10, 240, 140, 0.9, "car", "coco")
    pe.score(spots, [v])
    assert spots[0]["status"] == "occupied"
    assert sum(s["status"] == "occupied" for s in spots) == 1


@pytest.mark.skipif(not os.path.isdir(pe.MODEL_DIR), reason="models/ not exported (python export_models.py)")
@pytest.mark.parametrize("name,min_vehicles", [("aerial-landscape", 40), ("aerial-portrait", 35), ("aerial-rotated", 25)])
def test_samples_end_to_end(name, min_vehicles):
    img = cv2.imread(os.path.join(SAMPLES, name + ".jpg"))
    r = pe.analyse(pe.Detector(), img)
    assert len(r["vehicles"]) >= min_vehicles
    assert r["free_spots"] > 0 and r["rows"] >= 2
