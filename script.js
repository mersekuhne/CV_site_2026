(() => {
  // Theme toggle (light/dark) with persistence
  const THEME_KEY = "cv_theme";
  const themeBtn = document.querySelector("[data-theme-toggle]");

  const getSystemTheme = () =>
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";

  const applyTheme = (theme) => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    if (themeBtn) themeBtn.textContent = theme === "light" ? "Sötét" : "Világos";
  };

  const storedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(storedTheme === "light" || storedTheme === "dark" ? storedTheme : getSystemTheme());

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const current = document.documentElement.dataset.theme || getSystemTheme();
      const next = current === "light" ? "dark" : "light";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  const navLinks = Array.from(document.querySelectorAll(".nav-link")).filter(
    (a) => a.getAttribute("href")?.startsWith("#"),
  );

  // Smooth scrolling with reduced-motion respect (CSS handles it too, but this helps on some browsers)
  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();

      const prefersReducedMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });

      history.pushState(null, "", href);
    });
  });

  // Active section highlighting
  const sectionIds = new Set(
    navLinks
      .map((a) => a.getAttribute("href"))
      .filter(Boolean)
      .map((h) => h.slice(1)),
  );

  const sections = Array.from(document.querySelectorAll("main section")).filter(
    (s) => sectionIds.has(s.id),
  );

  const setActive = (id) => {
    navLinks.forEach((a) => {
      const isActive = a.getAttribute("href") === `#${id}`;
      a.setAttribute("aria-current", isActive ? "true" : "false");
    });
  };

  if ("IntersectionObserver" in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0));

        if (visible[0]?.target?.id) setActive(visible[0].target.id);
      },
      {
        root: null,
        threshold: [0.25, 0.5, 0.75],
        rootMargin: "-20% 0px -65% 0px",
      },
    );

    sections.forEach((s) => observer.observe(s));
  } else {
    // Fallback: set based on current hash
    const hashId = (location.hash || "").replace("#", "");
    if (hashId) setActive(hashId);
  }

  // Footer year
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Copy email utility (optional)
  const copyBtn = document.querySelector("[data-copy-email]");
  const emailLink = document.getElementById("email-link");
  if (copyBtn && emailLink) {
    copyBtn.addEventListener("click", async () => {
      const email = emailLink.textContent?.trim();
      if (!email) return;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const ta = document.createElement("textarea");
          ta.value = email;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }

        const original = copyBtn.textContent;
        copyBtn.textContent = "Másolva";
        copyBtn.disabled = true;
        setTimeout(() => {
          copyBtn.textContent = original || "Másolás";
          copyBtn.disabled = false;
        }, 1200);
      } catch {
        // no-op: clipboard may be blocked by browser settings
      }
    });
  }

  // -------------------------
  // Auth + Events (demo only)
  // -------------------------

  const USERS_KEY = "cv_users_v1";
  const SESSION_KEY = "cv_session_v1";
  const EVENTS_KEY_PREFIX = "cv_events_v1:";

  const $ = (sel) => document.querySelector(sel);
  const loginTab = $("#login-tab");
  const signupTab = $("#signup-tab");
  const loginPanel = $("#login-panel");
  const signupPanel = $("#signup-panel");
  const loginForm = $("#login-form");
  const signupForm = $("#signup-form");
  const loginMsg = $("#login-message");
  const signupMsg = $("#signup-message");
  const logoutBtn = $("[data-logout]");
  const sessionState = $("[data-session-state]");
  const sessionEmail = $("[data-session-email]");

  const eventsHint = $("[data-events-hint]");
  const eventList = $("#event-list");
  const calTitle = $("#calendar-title");
  const calGrid = $("#calendar-grid");
  const upcoming = $("#upcoming");
  const calPrev = $("[data-cal-prev]");
  const calNext = $("[data-cal-next]");
  const calToday = $("[data-cal-today]");
  const eventsSection = document.getElementById("esemenyek");
  const authRequiredLinks = Array.from(
    document.querySelectorAll("[data-auth-required]"),
  );

  const parseJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const saveJson = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  // NOTE: This is a front-end demo (no backend). Passwords are stored in plain text.
  const getUsers = () => parseJson(USERS_KEY, []);
  const setUsers = (users) => saveJson(USERS_KEY, users);

  const getSession = () => parseJson(SESSION_KEY, null);
  const setSession = (session) => saveJson(SESSION_KEY, session);
  const clearSession = () => localStorage.removeItem(SESSION_KEY);

  const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

  const openAuthTab = (tab) => {
    const isLogin = tab === "login";
    if (loginTab) loginTab.setAttribute("aria-selected", isLogin ? "true" : "false");
    if (signupTab) signupTab.setAttribute("aria-selected", isLogin ? "false" : "true");
    if (loginPanel) loginPanel.hidden = !isLogin;
    if (signupPanel) signupPanel.hidden = isLogin;
  };

  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => openAuthTab(btn.dataset.authTab));
  });

  const DEMO_EVENTS = [
    {
      id: "excel-pivot",
      title: "Excel esemény: Pivot tábla és kimutatások",
      date: "2026-04-05",
      location: "Online",
    },
    {
      id: "excel-powerquery",
      title: "Excel esemény: Power Query (adatimport és tisztítás)",
      date: "2026-04-19",
      location: "Online",
    },
    {
      id: "word-cv",
      title: "Word esemény: Profi CV/önéletrajz sablonok",
      date: "2026-04-26",
      location: "Budapest",
    },
    {
      id: "ppt-storytelling",
      title: "PowerPoint esemény: Storytelling és dizájn alapok",
      date: "2026-05-10",
      location: "Online",
    },
    {
      id: "outlook-focus",
      title: "Outlook esemény: Inbox Zero és időgazdálkodás",
      date: "2026-05-17",
      location: "Online",
    },
    {
      id: "teams-meetings",
      title: "Teams esemény: Hatékony meetingek és jegyzetelés",
      date: "2026-05-24",
      location: "Online",
    },
    {
      id: "office-hacks",
      title: "Office esemény: Gyorsbillentyűk és tippek (Excel/Word/PPT)",
      date: "2026-06-07",
      location: "Budapest",
    },
  ];

  const getSelectedEventIds = (email) =>
    parseJson(`${EVENTS_KEY_PREFIX}${normalizeEmail(email)}`, []);

  const setSelectedEventIds = (email, ids) =>
    saveJson(`${EVENTS_KEY_PREFIX}${normalizeEmail(email)}`, ids);

  const isLoggedIn = () => {
    const s = getSession();
    return Boolean(s && s.email);
  };

  const currentUserEmail = () => getSession()?.email || "";

  const renderSession = () => {
    const s = getSession();
    const loggedIn = Boolean(s && s.email);

    if (sessionState) {
      sessionState.textContent = loggedIn ? "Bejelentkezve" : "Kijelentkezve";
      sessionState.dataset.state = loggedIn ? "in" : "out";
    }
    if (sessionEmail) sessionEmail.textContent = loggedIn ? s.email : "—";
    if (logoutBtn) logoutBtn.disabled = !loggedIn;

    if (eventsSection) eventsSection.hidden = !loggedIn;
    if (eventsHint) eventsHint.style.display = loggedIn ? "none" : "block";
    if (eventList) eventList.style.display = loggedIn ? "grid" : "none";

    authRequiredLinks.forEach((a) => {
      a.setAttribute("aria-disabled", loggedIn ? "false" : "true");
      a.tabIndex = loggedIn ? 0 : -1;
      if (!loggedIn) a.removeAttribute("aria-current");
      a.style.pointerEvents = loggedIn ? "auto" : "none";
      a.style.opacity = loggedIn ? "1" : "0.55";
    });

    renderEvents();
    renderCalendar();
    renderUpcoming();
  };

  const renderEvents = () => {
    if (!eventList) return;
    eventList.innerHTML = "";

    if (!isLoggedIn()) return;
    const email = currentUserEmail();
    const selected = new Set(getSelectedEventIds(email));

    DEMO_EVENTS.forEach((ev) => {
      const item = document.createElement("div");
      item.className = "event-item";

      const row = document.createElement("div");
      row.className = "event-row";

      const left = document.createElement("div");
      const title = document.createElement("p");
      title.className = "event-title";
      title.textContent = ev.title;
      left.appendChild(title);

      const meta = document.createElement("p");
      meta.className = "muted";
      meta.style.margin = "0";
      meta.textContent = ev.location ? `Helyszín: ${ev.location}` : "";
      if (meta.textContent) left.appendChild(meta);

      const date = document.createElement("p");
      date.className = "event-date";
      date.textContent = new Date(ev.date).toLocaleDateString("hu-HU", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      const joinBtn = document.createElement("button");
      joinBtn.type = "button";
      joinBtn.className = "button button-small button-ghost";
      const updateJoinText = () => {
        const joined = selected.has(ev.id);
        joinBtn.textContent = joined ? "Lejelentkezés" : "Jelentkezem";
      };
      updateJoinText();

      joinBtn.addEventListener("click", () => {
        const ids = new Set(getSelectedEventIds(email));
        if (ids.has(ev.id)) ids.delete(ev.id);
        else ids.add(ev.id);
        setSelectedEventIds(email, Array.from(ids));
        selected.clear();
        getSelectedEventIds(email).forEach((id) => selected.add(id));
        updateJoinText();
        renderCalendar();
        renderUpcoming();
      });

      row.appendChild(left);
      row.appendChild(joinBtn);

      item.appendChild(row);
      item.appendChild(date);
      eventList.appendChild(item);
    });
  };

  const getSelectedEvents = () => {
    if (!isLoggedIn()) return [];
    const email = currentUserEmail();
    const selected = new Set(getSelectedEventIds(email));
    return DEMO_EVENTS.filter((e) => selected.has(e.id));
  };

  let calCursor = new Date();

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  const isoDate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const renderCalendar = () => {
    if (!calGrid || !calTitle) return;

    const month = calCursor.getMonth();
    const year = calCursor.getFullYear();
    calTitle.textContent = new Date(year, month, 1).toLocaleDateString("hu-HU", {
      year: "numeric",
      month: "long",
    });

    const events = getSelectedEvents();
    const eventsByDay = new Map();
    events.forEach((ev) => {
      const list = eventsByDay.get(ev.date) || [];
      list.push(ev);
      eventsByDay.set(ev.date, list);
    });

    calGrid.innerHTML = "";

    const weekdays = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
    const wd = document.createElement("div");
    wd.className = "cal-weekdays";
    weekdays.forEach((w) => {
      const el = document.createElement("div");
      el.className = "cal-weekday";
      el.textContent = w;
      wd.appendChild(el);
    });
    calGrid.appendChild(wd);

    const days = document.createElement("div");
    days.className = "cal-days";

    const first = new Date(year, month, 1);
    const firstDowMonBased = (first.getDay() + 6) % 7; // Mon=0
    const gridStart = new Date(year, month, 1 - firstDowMonBased);
    const todayIso = isoDate(new Date());

    for (let i = 0; i < 42; i++) {
      const d = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + i,
      );
      const cell = document.createElement("div");
      cell.className = "cal-day";
      if (d.getMonth() !== month) cell.classList.add("is-outside");
      const dIso = isoDate(d);
      if (dIso === todayIso) cell.classList.add("is-today");

      const head = document.createElement("div");
      head.className = "cal-daynum";
      const num = document.createElement("span");
      num.textContent = String(d.getDate());
      head.appendChild(num);
      cell.appendChild(head);

      const evs = eventsByDay.get(dIso) || [];
      if (evs.length) {
        const dots = document.createElement("div");
        dots.className = "dotrow";
        const count = Math.min(5, evs.length);
        for (let j = 0; j < count; j++) {
          const dot = document.createElement("span");
          dot.className = "dot";
          dots.appendChild(dot);
        }
        cell.appendChild(dots);
        cell.title = evs.map((e) => e.title).join("\n");
      }

      days.appendChild(cell);
    }

    calGrid.appendChild(days);
  };

  const renderUpcoming = () => {
    if (!upcoming) return;
    upcoming.innerHTML = "";

    if (!isLoggedIn()) {
      upcoming.innerHTML = `<p class="muted">Jelentkezz be az események megtekintéséhez.</p>`;
      return;
    }

    const now = startOfDay(new Date()).getTime();
    const events = getSelectedEvents()
      .map((e) => ({ ...e, ts: startOfDay(new Date(e.date)).getTime() }))
      .filter((e) => e.ts >= now)
      .sort((a, b) => a.ts - b.ts)
      .slice(0, 8);

    if (!events.length) {
      upcoming.innerHTML = `<p class="muted">Nincs kiválasztott közelgő esemény.</p>`;
      return;
    }

    events.forEach((e) => {
      const row = document.createElement("div");
      row.className = "upcoming-item";
      const left = document.createElement("strong");
      left.textContent = e.title;
      const right = document.createElement("span");
      right.className = "muted";
      right.textContent = new Date(e.date).toLocaleDateString("hu-HU", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      row.appendChild(left);
      row.appendChild(right);
      upcoming.appendChild(row);
    });
  };

  if (calPrev) {
    calPrev.addEventListener("click", () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
      renderCalendar();
    });
  }
  if (calNext) {
    calNext.addEventListener("click", () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
      renderCalendar();
    });
  }
  if (calToday) {
    calToday.addEventListener("click", () => {
      calCursor = new Date();
      renderCalendar();
    });
  }

  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(signupForm);
      const email = normalizeEmail(fd.get("email"));
      const password = String(fd.get("password") || "");

      if (signupMsg) signupMsg.textContent = "";
      if (!email || !password || password.length < 6) {
        if (signupMsg) signupMsg.textContent = "Kérlek adj meg érvényes e-mailt és legalább 6 karakteres jelszót.";
        return;
      }

      const users = getUsers();
      if (users.some((u) => u.email === email)) {
        if (signupMsg) signupMsg.textContent = "Ez az e-mail már regisztrálva van. Lépj be.";
        openAuthTab("login");
        return;
      }

      users.push({ email, password, createdAt: Date.now() });
      setUsers(users);
      setSession({ email, createdAt: Date.now() });
      if (signupMsg) signupMsg.textContent = "Sikeres regisztráció. Bejelentkezve.";
      signupForm.reset();
      renderSession();
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const email = normalizeEmail(fd.get("email"));
      const password = String(fd.get("password") || "");

      if (loginMsg) loginMsg.textContent = "";
      const users = getUsers();
      const user = users.find((u) => u.email === email);
      if (!user || user.password !== password) {
        if (loginMsg) loginMsg.textContent = "Hibás e-mail vagy jelszó.";
        return;
      }

      setSession({ email, createdAt: Date.now() });
      if (loginMsg) loginMsg.textContent = "Sikeres belépés.";
      loginForm.reset();
      renderSession();
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearSession();
      renderSession();
    });
  }

  renderSession();
})();

