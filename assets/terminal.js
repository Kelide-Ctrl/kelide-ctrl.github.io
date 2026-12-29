"use strict";

/* The About section: a small terminal that answers from the list below. */
(() => {
  const link = (text, href, extra = {}) => ({ text, href, ...extra });

  // "words" are what a visitor might type when they ask in plain English.
  const TOPICS = {
    whoami: {
      about: "my name",
      words: ["who", "name", "kelide", "emmanuel", "odewale", "yourself"],
      say: ["Emmanuel Odewale (Kelide) · DevOps intern at SkillMe · Bioinformatics intern at Workora · MSc Microbiology student at the University of Lagos"],
    },
    why: {
      about: "how the lab led me to DevOps",
      words: ["why", "tech", "devops", "lab", "microbiology", "biology", "bacteria", "switch", "leave", "left", "change", "money"],
      say: ["I was testing bacteria for drug resistance, and we kept repeating work because the lab had no shared database.", "That experience led me to explore how to build, test and deploy software that laboratories can use."],
    },
    experience: {
      about: "my SkillMe and Workora internships",
      words: ["intern", "internship", "skillme", "role", "career"],
      say: ["I joined SkillMe in December 2026 as a remote DevOps intern, building DevDeploy in weekly stages. I also started Workora’s bioinformatics internship, documenting molecular data analysis in my GitHub portfolio.", [link("Experience and education", "#experience")]],
    },
    devdeploy: {
      about: "my containerised Flask API",
      words: ["flask", "notes", "endpoints", "api", "postgres", "database"],
      say: ["I tested /, /notes and /health locally. All returned HTTP 200. PostgreSQL backs the notes API, with persistence, health checks and recovery tests.", [link("DevDeploy on GitHub", "https://github.com/Kelide-Ctrl/devdeploy")]],
    },
    bioinformatics: {
      about: "my Workora bioinformatics internship",
      words: ["bioinformatics", "workora", "hbb", "globin", "genomics", "sequence", "biopython", "uniprot", "ncbi", "pdb"],
      say: ["I’m documenting my bioinformatics work, starting with human beta-globin (HBB), from gene to protein structure.", [link("Explore my bioinformatics portfolio", "https://github.com/Kelide-Ctrl/Bioinformatics-portfolio")]],
    },
    progress: {
      about: "my latest public project milestones",
      words: ["progress", "latest", "milestone", "milestones", "week", "updates"],
      say: ["Read the latest milestones in my GitHub project documentation."],
    },
    dashboard: {
      about: "my microbiology project",
      words: ["antibiogram", "amr", "healthtech", "surveillance"],
      say: ["My FastAPI prototype uses 400 synthetic records to explore susceptibility trends. GitHub Actions checks the code and runs tests before building the Docker image.", [link("See the sample report", "assets/antibiogram-report.pdf")]],
    },
    projects: {
      about: "what I’ve built",
      words: ["project", "projects", "built", "build", "work", "portfolio", "antibiogram", "dashboard", "crypto", "toolkit", "tytech", "website"],
      say: [
        [link("DevDeploy", "https://github.com/Kelide-Ctrl/devdeploy"), " — containerised Flask API."],
        [link("Bioinformatics portfolio", "https://github.com/Kelide-Ctrl/Bioinformatics-portfolio"), " — biological databases and computational analysis."],
        [link("Gambling Wrapped", "https://betwrapped.vercel.app"), " — browser-based spending summary."],
        [link("Antibiogram", "https://github.com/Kelide-Ctrl/antibiogram-surveillance-dashboard"), " — synthetic data dashboard."],
        [link("Tytech Visuals", "https://tytech-visuals-web.vercel.app"), ": a website concept for a film studio."],
        [link("Bash Crypto Toolkit", "https://github.com/Kelide-Ctrl/bash-crypto-Toolkit"), ": encrypt and sign files."],
      ],
    },
    skills: {
      about: "what I work with",
      words: ["skill", "stack", "tools", "know", "docker", "python", "kubernetes", "terraform", "aws", "azure", "cloud", "git", "bash", "learning"],
      say: ["Linux, Bash, Git, Docker, GitHub Actions, Python, Flask, FastAPI, Docker Compose and PostgreSQL.", "Bioinformatics: NCBI Gene, UniProt and PDB; learning Biopython. Learning infrastructure: Terraform, Kubernetes, AWS and Azure."],
    },
    training: {
      about: "certificates and professional training",
      words: ["certificate", "certificates", "certifications", "certification", "jobberman", "soft"],
      say: ["I completed and passed the introductory Jobberman Soft-Skills Training in January 2023 and received a Certificate of Achievement from Jobberman Nigeria."],
    },
    education: {
      about: "where I studied",
      words: ["study", "studied", "school", "degree", "university", "college", "graduate", "bsc", "msc", "masters", "unilag"],
      say: ["M.Sc. Microbiology at the University of Lagos, since December 2026.", "B.Sc. Microbiology, Precious Cornerstone University, Second Class Upper."],
    },
    running: {
      about: "how I got into it",
      words: ["run", "marathon", "fitness", "sport", "exercise", "hobby", "hobbies", "fun", "free"],
      say: ["I started running because I was overweight and bored.", "My running log covers 435 km through 21 December 2026. I’ve finished a half marathon, and I haven’t run a full one yet."],
    },
    music: {
      about: "what I run to",
      words: ["listen", "song", "songs", "lana", "afrobeats", "playlist", "artist"],
      say: ["When I run it’s Lana Del Rey, mostly. Sometimes Afrobeats."],
    },
    speaking: {
      about: "me and a microphone",
      words: ["speak", "speaker", "public", "speech", "stage", "crowd", "shy", "talk", "people", "audience", "communicate", "communication", "present", "presentation", "confident", "leadership", "team"],
      say: ["I’m a really good public speaker. Put me in front of thousands of people and I won’t be shy.", "I’m great at talking to people one to one, too."],
    },
    japanese: {
      about: "yes, really",
      words: ["japan", "language", "languages", "speak", "surprise", "surprising", "talent", "secret", "konnichiwa"],
      say: ["I speak basic Japanese."],
    },
    linux: {
      about: "my worst mistake so far",
      words: ["mistake", "broke", "break", "fail", "failure", "wrong", "boot", "worst", "delete", "deleted", "vmware"],
      say: ["While learning Linux, I deleted some boot files by accident and ruined my whole virtual machine.", "I reinstalled the VM. Now I check paths before deleting files."],
    },
    driving: {
      about: "my other skill",
      words: ["drive", "driver", "car", "cars", "good at"],
      say: ["I’m a really, really good driver."],
    },
    games: {
      about: "what I play",
      words: ["game", "gaming", "play", "duty", "cod"],
      say: ["Call of Duty."],
    },
    contact: {
      about: "how to reach me",
      words: ["email", "mail", "hire", "hiring", "job", "reach", "linkedin", "github", "twitter", "phone", "message", "available"],
      say: [
        "I’m open to junior DevOps roles, cloud internships and healthtech collaborations.",
        [link("odewaleemma001@gmail.com", "mailto:odewaleemma001@gmail.com")],
        [link("GitHub", "https://github.com/Kelide-Ctrl"), "  ", link("LinkedIn", "https://www.linkedin.com/in/emmanuel-e-odewale/"), "  ", link("X", "https://x.com/_kelide")],
      ],
    },
    cv: {
      about: "download it",
      words: ["resume", "résumé", "curriculum", "experience", "pdf"],
      say: [[link("Download my CV", "assets/emmanuel-odewale-cv.pdf?v=55", { download: "" })]],
    },
  };

  // Public README milestones are the single source of truth. Missing or malformed
  // documentation leaves the last verified, static text in place.
  const projectStatus = {
    devdeploy: "Week 2 implemented: PostgreSQL and Docker Compose. Next: automated testing and GitHub Actions.",
    bioinformatics: "My first project traces human beta-globin (HBB) from gene to protein structure using NCBI Gene, UniProt and PDB. Next up: sequence analysis with Biopython.",
  };
  const publicRoot = "https://raw.githubusercontent.com/Kelide-Ctrl/";
  async function readReadme(repo) {
    try {
      const response = await fetch(publicRoot + repo + "/HEAD/README.md", {signal: AbortSignal.timeout(5000), cache: "no-cache"});
      if (!response.ok) return "";
      return (await response.text()).slice(0, 100000);
    } catch { return ""; }
  }
  function devMilestones(markdown) {
    // Match the checklist across lines within its section, without interpreting
    // unrelated README text as a completed internship milestone.
    const lines = markdown.split(/\r?\n/);
    const start = lines.findIndex(line => /^##\s+Development Roadmap\s*$/i.test(line));
    if (start < 0) return null;
    const end = lines.findIndex((line, i) => i > start && /^##\s/.test(line));
    const rows = lines.slice(start + 1, end < 0 ? lines.length : end).map(line => line.match(/^\s*-\s*\[([xX ])\]\s*(Week\s+\d+\s*[-–:]\s*.+?)\s*$/)).filter(Boolean);
    const completed = rows.filter(row => /x/i.test(row[1]));
    const next = rows.find(row => row[1] === " ");
    if (!completed.length) return null;
    return "Documented milestone: " + completed.at(-1)[2] + "." + (next ? " Next: " + next[2] + "." : "");
  }
  function bioMilestones(markdown) {
    const completed = [...markdown.matchAll(/^##\s+(\d{2})\s*[·:–-]\s*(.+?)\s*$/gm)];
    if (!completed.length) return null;
    const latest = completed.sort((a,b) => Number(a[1])-Number(b[1])).at(-1);
    return "Latest documented task " + latest[1] + ": " + latest[2] + ".";
  }
  async function refreshProjectProgress() {
    const [dev, bio] = await Promise.all([readReadme("devdeploy"), readReadme("Bioinformatics-portfolio")]);
    const d = devMilestones(dev), b = bioMilestones(bio);
    if (d) projectStatus.devdeploy = d;
    if (b) projectStatus.bioinformatics = b;
    for (const [key,value] of Object.entries(projectStatus)) {
      const el = document.querySelector("#" + key + "-progress");
      if (el) el.textContent = value;
    }
  }
  let progressReady = refreshProjectProgress();
  setInterval(() => { if (!document.hidden) progressReady = refreshProjectProgress(); }, 10 * 60 * 1000);

  const COMMANDS = ["help", "clear", ...Object.keys(TOPICS)];

  const terminal = document.querySelector(".terminal");
  const log = document.querySelector("#terminal-log");
  const form = document.querySelector("#terminal-form");
  const input = document.querySelector("#terminal-input");
  const asks = document.querySelector("#terminal-asks");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const history = [];
  let position = 0;
  let busy = false;

  const pause = (time) => new Promise((resolve) => setTimeout(resolve, still.matches ? 0 : time));

  function print(parts, className) {
    const line = document.createElement("p");
    if (className) line.className = className;
    for (const part of [parts].flat()) {
      if (typeof part === "string") {
        line.append(part);
        continue;
      }
      const anchor = document.createElement("a");
      anchor.textContent = part.text;
      anchor.href = part.href;
      if ("download" in part) anchor.download = part.download;
      else if (part.href.startsWith("http")) Object.assign(anchor, { target: "_blank", rel: "noopener noreferrer" });
      line.append(anchor);
    }
    log.append(line);
    log.scrollTop = log.scrollHeight;
    return line;
  }

  function help() {
    print("Type one of these, or ask in your own words.");
    const list = document.createElement("dl");
    for (const [name, { about }] of Object.entries(TOPICS)) {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const meaning = document.createElement("dd");
      term.textContent = name;
      meaning.textContent = about;
      row.append(term, meaning);
      list.append(row);
    }
    log.append(list);
    log.scrollTop = log.scrollHeight;
  }

  async function reinstall() {
    print("Simulation only. Replaying my Linux boot failure…");
    await pause(700);
    print("Kernel panic. Nothing left to start from.", "bad");
    await pause(900);
    const line = print("");
    for (let done = 0; done <= 20; done += 1) {
      line.textContent = `Reinstalling everything [${"#".repeat(done)}${".".repeat(20 - done)}]`;
      await pause(70);
    }
    print("Done. Nothing on your side was touched, but that’s roughly how mine went.");
  }

  /* An exact command wins. Otherwise pick the topic that shares the most words. */
  function topicFor(text) {
    const words = text.toLowerCase().replace(/\b([mb])\.\s?sc\b/g, "$1sc").match(/[\p{L}\p{N}]+/gu) || [];
    if (Object.hasOwn(TOPICS, words[0]) && words.length === 1) return words[0];
    let best = null;
    let most = 0;
    for (const [name, topic] of Object.entries(TOPICS)) {
      const keys = [name, ...topic.words];
      let score = 0;
      for (const word of words) {
        if (word === name) score += 3;
        else if (["why", "who", "where", "from", "know", "free", "kelide", "emmanuel", "odewale"].includes(word)) score += keys.includes(word) ? 0.5 : 0;
        else if (keys.some((key) => word === key || (key.length > 2 && (word === `${key}s` || word === `${key}ning` || word === `${key}ing`)))) score += 2;
      }
      if (score > most) [best, most] = [name, score];
    }
    return best;
  }

  async function answer(text) {
    const plain = text.toLowerCase().replace(/[?!.]+$/, "").trim();
    if (plain === "clear" || plain === "cls") {
      log.replaceChildren();
      return;
    }
    if (["help", "ls", "man", "?"].includes(plain) || text === "?") return help();
    if (/^(sudo\s+)?rm\b/.test(plain)) return reinstall();
    if (/^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/.test(plain)) return print("Hi! Ask me something, or type help.");
    if (/^sudo\b/.test(plain) && !/hire/.test(plain)) return print("You’re a guest here. Nice try, though.");
    if (["exit", "quit", "logout"].includes(plain)) return print("Leaving already? Type contact first.");

    const topic = topicFor(plain);
    if (!topic) return print("I don’t have an answer for that. Type help to see what I do have, or email me and ask.");
    if (["devdeploy", "bioinformatics", "progress"].includes(topic)) await progressReady;
    if (topic === "progress") {
      print("DevDeploy: " + projectStatus.devdeploy);
      print("Bioinformatics: " + projectStatus.bioinformatics);
      print([link("DevDeploy", "https://github.com/Kelide-Ctrl/devdeploy"), " · ", link("Bioinformatics portfolio", "https://github.com/Kelide-Ctrl/Bioinformatics-portfolio")]);
      return;
    }
    if (topic === "devdeploy" || topic === "bioinformatics") print(projectStatus[topic]);
    for (const line of TOPICS[topic].say) {
      print(line);
      await pause(140);
    }
  }

  async function run(text) {
    const command = text.trim();
    if (!command || busy) return;
    busy = true;
    watcher.disconnect();
    terminal.classList.remove("closed");
    print(command, "asked");
    if (history.at(-1) !== command) history.push(command);
    position = history.length;
    await answer(command);
    busy = false;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;
    const text = input.value;
    input.value = "";
    run(text);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!history.length) return;
      event.preventDefault();
      position = Math.max(0, Math.min(history.length, position + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[position] || "";
    } else if (event.key === "Tab" && !event.shiftKey && input.value) {
      const match = COMMANDS.find((name) => name.startsWith(input.value.toLowerCase()) && name !== input.value.toLowerCase());
      if (!match) return;
      event.preventDefault();
      input.value = match;
    }
  });

  asks.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) run(button.textContent);
  });

  // Clicking anywhere in the window puts the cursor on the prompt, unless text is being selected.
  terminal.addEventListener("click", (event) => {
    if (!event.target.closest("a") && !String(window.getSelection())) input.focus({ preventScroll: true });
  });

  // The menu link opens the terminal ready to type. On touch screens the keyboard would cover it.
  document.querySelector('nav a[href="#about"]').addEventListener("click", () => {
    if (window.matchMedia("(hover: hover)").matches) setTimeout(() => input.focus({ preventScroll: true }), 0);
  });

  async function boot() {
    busy = true;
    terminal.classList.remove("closed");
    await pause(500);
    if (!still.matches) {
      const line = print("", "asked");
      for (const letter of "whoami") {
        line.textContent += letter;
        await pause(90);
      }
      await pause(250);
      log.replaceChildren(line);
    } else {
      log.replaceChildren();
      print("whoami", "asked");
    }
    await answer("whoami");
    print("Your turn. Type help if you’re stuck.");
    busy = false;
  }

  form.hidden = false;
  asks.hidden = false;
  log.replaceChildren();
  terminal.classList.add("closed");
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    boot();
  }, { threshold: 0.4 });
  // The closed window is clipped to nothing, so the browser never reports it as visible. Its wrapper is.
  watcher.observe(terminal.parentElement);
})();
