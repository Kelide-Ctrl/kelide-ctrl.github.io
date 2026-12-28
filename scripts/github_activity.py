"""Collects the public GitHub activity shown on the site into assets/github.json.

It needs no password: the contribution calendar and the commits are public.
If GitHub sends an incomplete calendar, it stops and the last good file stays.
"""
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

USER = "Kelide-Ctrl"
OUT = Path(__file__).resolve().parent.parent / "assets" / "github.json"


def get(url):
    headers = {"User-Agent": "portfolio-activity"}
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['GITHUB_TOKEN']}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as reply:
        return reply.read().decode("utf-8")


def calendar():
    page = get(f"https://github.com/users/{USER}/contributions")
    cells = {}
    for tag in re.findall(r"<td[^>]*data-date[^>]*>", page):
        cells[re.search(r'\bid="([^"]+)', tag)[1]] = re.search(r'data-date="([^"]+)', tag)[1]
    days = {}
    for attributes, text in re.findall(r"<tool-tip([^>]*)>([^<]*)", page):
        target = re.search(r'\bfor="([^"]+)', attributes)
        if target and target[1] in cells:
            count = re.match(r"\s*([\d,]+)", text)
            days[cells[target[1]]] = int(count[1].replace(",", "")) if count else 0
    total = re.search(r"([\d,]+)\s+contributions?\s+in", page)
    total = int(total[1].replace(",", "")) if total else -1
    if len(days) < 360 or sum(days.values()) != total:
        sys.exit(f"Incomplete calendar: {len(days)} days, {sum(days.values())} of {total}. Keeping the last file.")
    return total, days


def latest():
    """The newest commit in each project, newest project first."""
    repos = json.loads(get(f"https://api.github.com/users/{USER}/repos?sort=pushed&per_page=20"))
    found = []
    for repo in [r for r in repos if not r["fork"] and not r["private"] and not r["archived"] and r["name"].lower() != USER.lower()][:8]:
        commits = json.loads(get(f"https://api.github.com/repos/{repo['full_name']}/commits?per_page=10"))
        mine = [c for c in commits if not (c["author"] or {}).get("login", "").endswith("[bot]")]
        if mine:
            found.append({
                "repo": repo["name"],
                "url": repo["html_url"],
                "message": mine[0]["commit"]["message"].splitlines()[0],
                "date": mine[0]["commit"]["committer"]["date"][:10],
            })
    return sorted(found, key=lambda item: item["date"], reverse=True)


total, days = calendar()
first = min(days)
data = {"first": first, "total": total, "days": [days[day] for day in sorted(days)], "latest": latest()}
OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(total, "contributions,", len(days), "days,", [item["repo"] for item in data["latest"]])
