import csv
import io
import json
import math
import sys
from collections import defaultdict


def read(text, header):
    rows = csv.reader(io.StringIO(text.strip().lstrip("\ufeff")), strict=True)
    if next(rows, []) != header.split(","):
        raise ValueError("Expected " + header)
    data = list(rows)
    if not 1 <= len(data) <= 10000 or any(len(r) != len(header.split(",")) for r in data):
        raise ValueError("Expected 1–10,000 complete rows.")
    return data


from bisect import bisect_left


def interpolate(lap, distance):
    index = bisect_left(lap, (distance,))
    right, end = lap[index]
    if right == distance:
        return end
    left, start = lap[index-1]
    return start + (end-start)*(distance-left)/(right-left)


def analyze(text, sectors):
    if not float(sectors).is_integer():
        raise ValueError("Sectors must be an integer.")
    laps = {"reference": [], "candidate": []}
    for label, distance, elapsed in read(text, "lap,distance_m,time_ms"):
        d, t = float(distance), int(elapsed)
        if label not in laps or not 0 <= d <= 100000 or not 0 <= t <= 3600000:
            raise ValueError("Invalid lap, distance or elapsed time.")
        lap = laps[label]
        if lap and (lap[-1][0] >= d or lap[-1][1] >= t):
            raise ValueError("Distance and time must both increase.")
        lap.append((d, t))
    a, b = laps.values()
    if any(len(lap) < 2 or lap[0] != (0, 0) for lap in (a, b)) or a[-1][0] != b[-1][0]:
        raise ValueError("Start both laps at zero and end at the same distance.")
    rows = []
    last_a = last_b = 0
    n = int(sectors)
    for i in range(1, n+1):
        distance = a[-1][0] * (i/n)
        ta, tb = interpolate(a, distance), interpolate(b, distance)
        delta = (tb-last_b)-(ta-last_a)
        rows.append([f"S{i}", round(distance, 2), round(ta-last_a, 1),
                     round(tb-last_b, 1), round(delta, 1)])
        last_a, last_b = ta, tb
    return dict(metrics={"Length (m)": a[-1][0], "Reference (s)": a[-1][1]/1000,
                         "Candidate (s)": b[-1][1]/1000, "Delta (ms)": b[-1][1]-a[-1][1]},
                chart=[[r[0], r[-1]] for r in rows],
                columns=["Sector", "End (m)", "Ref ms", "Lap ms", "Delta ms"], rows=rows)


if __name__ == "__main__":
    try:
        request = json.load(sys.stdin)
        report = analyze(request["csv"], request["setting"])
        print(json.dumps(dict(report, setting=request["setting"]), allow_nan=False))
    except (ValueError, csv.Error, ArithmeticError) as error:
        print(json.dumps({"error": str(error)[:150]}))
