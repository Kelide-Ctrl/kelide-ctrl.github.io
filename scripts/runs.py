"""Turns a Strava archive into assets/runs.json:  python scripts/runs.py path/to/export.zip

Only the date, type, distance and elapsed time are read. No routes or names are kept.
Two recordings that overlap are one run saved twice, so only the longer one counts.
"""
import csv
import io
import json
import sys
import zipfile
from datetime import datetime, timedelta
from pathlib import Path

LAGOS = timedelta(hours=1)  # Strava exports times in UTC

with zipfile.ZipFile(sys.argv[1]) as archive:
    rows = list(csv.reader(io.TextIOWrapper(archive.open("activities.csv"), "utf-8-sig")))
head = rows[0]
column = {name: head.index(name) for name in ("Activity Date", "Activity Type", "Distance", "Elapsed Time")}
entries = []
for row in rows[1:]:
    km = float(row[column["Distance"]] or 0)
    if row[column["Activity Type"]] == "Run" and km >= 0.5:
        start = datetime.strptime(row[column["Activity Date"]], "%b %d, %Y, %I:%M:%S %p") + LAGOS
        entries.append((start, km, timedelta(seconds=float(row[column["Elapsed Time"]]))))

runs = []
for start, km, elapsed in sorted(entries):
    # A forgotten timer can run for a day, so an overlap only counts within the same hour.
    if runs and start - runs[-1][0] < min(runs[-1][2], timedelta(minutes=10)):
        runs[-1] = max(runs[-1], (start, km, elapsed), key=lambda run: run[1])
        continue
    runs.append((start, km, elapsed))

days = sorted({run[0].date() for run in runs})
streak = longest = 1
for before, after in zip(days, days[1:]):
    streak = streak + 1 if after - before == timedelta(days=1) else 1
    longest = max(longest, streak)
last = max(run[0] for run in runs).date()
data = {
    "first": f"{days[0].year}-{days[0].month:02}-01",
    "last": max(str(last), str(datetime.now().date())),
    "km": round(sum(run[1] for run in runs)),
    "streak": longest,
    "days": [str(day) for day in days],
}
out = Path(__file__).resolve().parent.parent / "assets" / "runs.json"
out.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"{len(entries)} entries, {len(runs)} runs, {len(days)} days, {data['km']} km, longest streak {longest}, longest run {max(run[1] for run in runs)} km")
if "--list" in sys.argv:
    for run in runs:
        print(run[0], run[1])
