import unittest
from pathlib import Path
from engine import analyze


class Tests(unittest.TestCase):
    def test_invalid_schema(self):
        with self.assertRaises(ValueError):
            analyze("invalid", 8)

    def test_sample(self):
        sample = Path("sample.csv").read_text()
        self.assertEqual(analyze(sample, 8)["metrics"]["Delta (ms)"], 719)

    sample = "lap,distance_m,time_ms\nreference,0,0\nreference,100,1000\ncandidate,0,0\ncandidate,25,200\ncandidate,100,1100"

    def test_interpolated_boundary(self):
        self.assertEqual(analyze(self.sample, 2)["rows"][0][-1], 0)

    def test_total(self):
        self.assertEqual(sum(r[-1] for r in analyze(self.sample, 2)["rows"]), 100)

    def test_mismatched_finish(self):
        with self.assertRaises(ValueError):
            analyze(self.sample.replace("100,1100", "99,1100"), 2)
