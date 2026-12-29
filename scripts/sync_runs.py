"""Merge daily Nike Run Club distances from an authorised phone shortcut.

Only date and daily kilometres are stored; no GPS, identities or other health data.
The original Strava export remains the baseline and is never counted twice.
"""
import csv
import io
import json
import os
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "runs.json"
WAT = timezone(timedelta(hours=1))


def parse_rows(raw, today):
    if len(raw) > 10000:
        raise ValueError("Run data exceeds size limit")
    daily = {}
    for row in csv.reader(io.StringIO(raw)):
        if not row or not any(cell.strip() for cell in row):
            continue
        if len(row) != 2:
            raise ValueError("Expected one date and distance per row")
        day = date.fromisoformat(row[0].strip())
        if day > today or day < today - timedelta(days=365):
            raise ValueError("Run date outside permitted range")
        try:
            km = Decimal(row[1].strip())
        except InvalidOperation as exc:
            raise ValueError("Distance must be a number in kilometres") from exc
        if not km.is_finite() or km < 0 or km > 200:
            raise ValueError("Distance outside permitted range")
        km = km.quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)
        if day.isoformat() in daily and daily[day.isoformat()] != km:
            raise ValueError("Conflicting daily totals")
        daily[day.isoformat()] = km
    return daily


def merge(snapshot, incoming):
    state = snapshot.get("phone_sync")
    if state is None:
        state = {"archive_through": snapshot["last"], "archive_km": snapshot["km"],
                 "archive_days": snapshot["days"], "daily_km": {}}
    daily = dict(state["daily_km"])
    for day, km in incoming.items():
        if day > state["archive_through"]:
            # A repeated upload replaces the grouped daily value, never adds to it.
            if km >= Decimal("0.5"):
                daily[day] = float(km)
            else:
                daily.pop(day, None)
    if daily == state["daily_km"]:
        return snapshot
    days = sorted(set(state["archive_days"]) | set(daily))
    longest = streak = 0
    previous = None
    for value in days:
        current = date.fromisoformat(value)
        streak = streak + 1 if previous and current - previous == timedelta(days=1) else 1
        longest = max(longest, streak)
        previous = current
    total = Decimal(str(state["archive_km"])) + sum((Decimal(str(km)) for km in daily.values()), Decimal(0))
    return {**snapshot, "last": max([state["archive_through"], *daily.keys()]),
            "km": int(total.quantize(Decimal("1"), rounding=ROUND_HALF_UP)),
            "streak": longest, "days": days,
            "phone_sync": {**state, "daily_km": dict(sorted(daily.items()))}}


def main():
    snapshot = json.loads(OUT.read_text(encoding="utf-8"))
    today = datetime.now(WAT).date()
    merged = merge(snapshot, parse_rows(os.environ.get("RUN_ROWS", ""), today))
    if merged == snapshot:
        print("No new or changed run days; no commit needed.")
        return
    if os.environ.get("DRY_RUN", "").lower() == "true":
        print("Validated update (dry run; no files changed).")
        return
    OUT.write_text(json.dumps(merged, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Running log updated.", len(merged["days"]), "recorded run days.")


if __name__ == "__main__":
    main()
