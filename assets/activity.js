"use strict";

/* GitHub and running, each as a year of dots: one column a week, one dot a day. */
(() => {
  const DAY = 864e5;
  const at = (text) => Date.parse(`${text}T00:00:00Z`);
  const format = (time, options) => new Date(time).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
  const short = (time) => format(time, { day: "numeric", month: "short" });
  const calm = !window.anime || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function read(...sources) {
    for (const source of sources) {
      try {
        const reply = await fetch(source, { signal: AbortSignal.timeout(8000) });
        if (reply.ok) return await reply.json();
      } catch { /* try the next one */ }
    }
    return null;
  }

  /* steps: the values at which a dot gets darker */
  function drawYear(calendar, first, values, steps, describe) {
    const months = document.createElement("div");
    const dots = document.createElement("div");
    months.className = "months";
    dots.className = "dots";
    const offset = new Date(first).getUTCDay();
    const weeks = Math.ceil((offset + values.length) / 7);
    calendar.style.setProperty("--weeks", weeks);
    let labelled = -9;
    values.forEach((value, index) => {
      const time = first + index * DAY;
      const week = Math.floor((offset + index) / 7);
      const dot = document.createElement("i");
      dot.style.gridArea = `${new Date(time).getUTCDay() + 1} / ${week + 1}`;
      dot.dataset.level = steps.filter((step) => value >= step).length;
      if (value) dot.title = `${describe(value)}, ${short(time)}`;
      dots.append(dot);
      if (new Date(time).getUTCDate() === 1 && week - labelled > 2 && week < weeks - 1) {
        labelled = week;
        const label = document.createElement("span");
        label.textContent = format(time, { month: "short" }).slice(0, 3);
        label.style.gridColumn = week + 1;
        months.append(label);
      }
    });
    calendar.append(months, dots);

    /* The busy days pop in from left to right the first time they are seen. */
    if (calm) return;
    const lit = [...dots.children].filter((dot) => dot.dataset.level !== "0");
    window.anime.utils.set(lit, { scale: 0 });
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      window.anime.animate(lit, { scale: [0, 1.7, 1], duration: 700, delay: window.anime.stagger(Math.min(70, 1500 / lit.length)), ease: "outQuad" });
    }, { rootMargin: "0px 0px -15% 0px" });
    watcher.observe(dots);
  }


  // Read public repositories directly, then recent non-bot commits. The
  // scheduled contribution snapshot remains the fallback if GitHub is unavailable.
  const PUBLIC_API = "https://api.github.com";
  const account = "Kelide-Ctrl";
  const CACHE_KEY = "portfolio-public-github-v3";
  const CACHE_TTL = 10 * 60 * 1000;

  async function recentPublicUpdates() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (saved && Date.now() - saved.time < CACHE_TTL && Array.isArray(saved.items)) return saved.items;
    } catch { /* storage can be unavailable */ }
    const repos = await read(`${PUBLIC_API}/users/${account}/repos?sort=pushed&per_page=30`);
    if (!Array.isArray(repos)) return null;
    const candidates = repos.filter(r => !r.private && !r.fork && !r.archived && r.name.toLowerCase() !== account.toLowerCase()).slice(0, 8);
    if (!candidates.length) return null;
    const results = await Promise.all(candidates.map(async r => {
      const commits = await read(`${PUBLIC_API}/repos/${account}/${encodeURIComponent(r.name)}/commits?per_page=10`);
      if (!Array.isArray(commits)) return null;
      const c = commits.find(c => c.commit && c.commit.message && !(c.author?.login || "").endsWith("[bot]"));
      if (!c) return null;
      const timestamp = c.commit.committer?.date || c.commit.author?.date;
      if (!timestamp || !Number.isFinite(Date.parse(timestamp))) return null;
      return { repo: r.name, url: `https://github.com/${account}/${encodeURIComponent(r.name)}`, message: c.commit.message.split("\n")[0], date: timestamp.slice(0, 10), timestamp };
    }));
    const items = results.filter(Boolean).sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 8);
    if (!items.length || items.length !== candidates.length) return null;
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), items })); } catch { /* optional */ }
    return items;
  }

  function renderUpdates(updates) {
    const list = document.querySelector("#pushes");
    list.replaceChildren();
    for (const { repo, url, message, date } of updates) {
      const item = document.createElement("li");
      const time = Object.assign(document.createElement("time"), { dateTime: date, textContent: short(at(date)) });
      const link = Object.assign(document.createElement("a"), { href: url, textContent: repo, target: "_blank", rel: "noopener noreferrer" });
      item.append(time, link, Object.assign(document.createElement("span"), { textContent: message }));
      list.append(item);
    }
  }

  async function refreshRecentUpdates() {
    const items = await recentPublicUpdates();
    if (items) renderUpdates(items);
  }

  async function showGitHub() {
    // The scheduled snapshot powers the contribution chart on either host.
    const data = await read("https://raw.githubusercontent.com/Kelide-Ctrl/kelide-ctrl.github.io/main/assets/github.json", "assets/github.json");
    if (!data) {
      document.querySelector("#github-live").before("Activity unavailable. View my repositories on GitHub.");
      return;
    }
    const first = at(data.first);
    let streak = 0;
    let longest = 0;
    for (const count of data.days) {
      streak = count ? streak + 1 : 0;
      longest = Math.max(longest, streak);
    }
    const busiest = Math.max(...data.days);
    const put = (id, value) => { document.querySelector(id).textContent = value; };
    put("#github-total", data.total);
    put("#github-days", data.days.filter(Boolean).length);
    put("#github-busiest", busiest);
    put("#github-busiest-day", `on ${short(first + data.days.indexOf(busiest) * DAY)}`);
    put("#github-streak", longest);
    put("#github-streak-unit", longest === 1 ? "day" : "days");
    drawYear(document.querySelector("#github-year"), first, data.days, [1, 2, 4, 7], (count) => `${count} ${count === 1 ? "contribution" : "contributions"}`);

    renderUpdates([...data.latest].sort((a, b) => b.date.localeCompare(a.date)));
    document.querySelector("#github-live").hidden = false;
    refreshRecentUpdates();
    setInterval(() => { if (!document.hidden) refreshRecentUpdates(); }, CACHE_TTL);
  }

  async function showRuns() {
    const data = await read("https://raw.githubusercontent.com/Kelide-Ctrl/kelide-ctrl.github.io/main/assets/runs.json", "assets/runs.json");
    if (!data) {
      document.querySelector("#runs-live").before("Running log unavailable. View my runs on Strava.");
      return;
    }
    document.querySelector("#run-days").nextSibling.textContent = " through " + short(at(data.last)) + " (" + data.last.slice(0, 4) + ")";
    // Keep the calendar bounded to one year; totals retain the full running log.
    const first = Math.max(at(data.first), at(data.last) - 365 * DAY);
    const ran = new Set(data.days);
    document.querySelector("#run-days").textContent = ran.size;
    document.querySelector("#run-km").textContent = data.km;
    document.querySelector("#run-streak").textContent = data.streak;
    const values = Array.from({ length: (at(data.last) - first) / DAY + 1 }, (_, index) => Number(ran.has(new Date(first + index * DAY).toISOString().slice(0, 10))));
    drawYear(document.querySelector("#runs-year"), first, values, [1], () => "Ran");
    document.querySelector("#runs-live").hidden = false;
  }

  showGitHub();
  showRuns();
})();
