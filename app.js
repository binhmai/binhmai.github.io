/* ==========================================================================
   binhmai.github.io — Interactive Academic Site Logic
   ========================================================================== */

const state = {
  profile: null,
  pubData: null,
  category: "All",
  year: "all",
  query: "",
  firstAuthorOnly: false,
  correspondingOnly: false,
  groupByYear: true,
};

const ICON_SVG = {
  mail: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  scholar: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  orcid: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 9v6M12.5 9h2a3 3 0 0 1 0 6h-2V9z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
  cv: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
};

let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatAuthorsHtml(authors) {
  const safe = escapeHtml(authors);
  const withMe = safe.replace(
    /(Binh Khanh Mai[§*]*)/g,
    `<strong class="me">$1</strong>`
  );
  return withMe.replace(/§/g, `<sup>§</sup>`);
}

function isFirstOrCoFirst(pub) {
  if (typeof pub.first_or_cofirst === "boolean") return pub.first_or_cofirst;
  const a = (pub.authors || "").trim();
  return a.startsWith("Binh Khanh Mai") || a.includes("Binh Khanh Mai§");
}

function formatChemicalText(str) {
  // Subtle typographic polish for C(sp3)-H, CO2, Fe(IV), etc.
  return escapeHtml(str)
    .replace(/C\(sp3\)/g, "C(sp<sup>3</sup>)")
    .replace(/\bCO2\b/g, "CO<sub>2</sub>")
    .replace(/\bCH3CN\b/g, "CH<sub>3</sub>CN")
    .replace(/\bCF3\b/g, "CF<sub>3</sub>")
    .replace(/\bSCF3\b/g, "SCF<sub>3</sub>")
    .replace(/\bFeO\+/g, "FeO<sup>+</sup>");
}

function buildBibtex(pub) {
  const firstSurname = pub.authors.split(",")[0].trim().replace(/[§*]/g, "").split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, "");
  const key = `${firstSurname}${pub.year}_p${pub.num}`;
  const cleanAuthors = pub.authors.replace(/[§*]/g, "").replace(/,\s*and\s+/g, " and ").replace(/,\s+/g, " and ");
  const entryType = pub.book_chapter ? "incollection" : "article";
  const lines = [
    `@${entryType}{${key},`,
    `  author  = {${cleanAuthors}},`,
    `  title   = {{${pub.title}}},`,
    `  journal = {${pub.journal}},`,
    `  year    = {${pub.year}},`,
  ];
  const vm = pub.citation_details.match(/^(\d+),\s*([^\s.]+)/);
  if (vm) {
    lines.push(`  volume  = {${vm[1]}},`);
    lines.push(`  pages   = {${vm[2].replace(/\.$/, "")}},`);
  }
  if (pub.doi) {
    lines.push(`  doi     = {${pub.doi}},`);
  }
  lines.push(`  url     = {${pub.url}}`);
  lines.push(`}`);
  return lines.join("\n");
}

function buildPlainCitation(pub) {
  return `${pub.authors}. ${pub.title}. ${pub.full_citation} ${pub.url}`;
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(message);
  }
}

function formatInlineLinks(text) {
  return escapeHtml(text).replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    `<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>`
  );
}

/* ---------- Render Profile ---------- */
function renderProfile(profile, pubData) {
  document.getElementById("hero-affiliation").textContent = `${profile.institution} · ${profile.department}`;
  document.getElementById("hero-name").textContent = profile.name;
  document.getElementById("hero-cred").textContent = `, ${profile.credentials}`;
  document.getElementById("hero-role").textContent = `${profile.title} · ${profile.tagline}`;
  document.getElementById("hero-overview").textContent = profile.research_overview;
  document.getElementById("contact-email").textContent = profile.email;
  document.getElementById("contact-email").href = `mailto:${profile.email}`;
  document.getElementById("contact-location").textContent = profile.location;

  // Render active links (skip empty placeholders so there are no broken links)
  const linksEl = document.getElementById("hero-links");
  const validLinks = profile.links.filter((l) => l.href && l.href.trim() !== "");
  linksEl.innerHTML =
    validLinks
      .map((l) => {
        const ext = l.href.startsWith("http") ? ` target="_blank" rel="noopener noreferrer"` : "";
        const cls = l.primary ? "btn btn-primary" : "btn";
        return `<a class="${cls}" href="${escapeHtml(l.href)}"${ext}>${ICON_SVG[l.icon] || ""}<span>${escapeHtml(l.label)}</span></a>`;
      })
      .join("") +
    `<a class="btn" href="#publications"><span>Browse Publications ↓</span></a>`;

  const pubs = pubData.publications;

  // Research direction cards
  const catCounts = {};
  pubs.forEach((p) => p.categories.forEach((c) => (catCounts[c] = (catCounts[c] || 0) + 1)));

  const cardsEl = document.getElementById("research-cards");
  cardsEl.innerHTML = profile.research_directions
    .map((r) => {
      const count = catCounts[r.category] || 0;
      return `
        <button type="button" class="research-card" data-jump-cat="${escapeHtml(r.category)}">
          <div>
            <h3 class="research-card-title">${escapeHtml(r.title)}</h3>
            <p class="research-card-desc">${formatChemicalText(r.description)}</p>
          </div>
          <div class="research-card-footer">
            <span>${escapeHtml(r.category)} (${count})</span>
            <span>View papers →</span>
          </div>
        </button>
      `;
    })
    .join("");

  cardsEl.querySelectorAll("[data-jump-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.getAttribute("data-jump-cat");
      syncCategoryTabs();
      renderPublications();
      document.getElementById("publications").scrollIntoView({ behavior: "smooth" });
    });
  });

  // Experience timeline
  document.getElementById("experience-timeline").innerHTML = profile.experience
    .map(
      (item) => `
      <li class="timeline-item">
        <div class="timeline-period">${escapeHtml(item.period)}</div>
        <div class="timeline-role">${escapeHtml(item.role)}</div>
        <div class="timeline-inst">${escapeHtml(item.institution)}</div>
      </li>
    `
    )
    .join("");

  // News
  const newsEl = document.getElementById("news-list");
  if (newsEl) {
    newsEl.innerHTML = (profile.news || [])
      .map(
        (n) => `
        <li class="news-item">
          <span class="news-date">${escapeHtml(n.date)}</span>
          <div class="news-text">${formatInlineLinks(n.text)}</div>
        </li>
      `
      )
      .join("");
  }

  // Research Grants & Fellowships
  document.getElementById("grants-list").innerHTML = (profile.grants || [])
    .map(
      (g) => `
      <li class="award-item">
        <span class="award-year">${escapeHtml(g.year)}</span>
        <div>
          <div class="award-title">${g.url ? `<a href="${escapeHtml(g.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(g.title)} ↗</a>` : escapeHtml(g.title)}</div>
          ${g.project ? `<div class="award-project">${escapeHtml(g.project)}</div>` : ""}
          ${g.role ? `<div class="award-org">${escapeHtml(g.role)}</div>` : ""}
        </div>
      </li>
    `
    )
    .join("");

  // Awards
  document.getElementById("awards-list").innerHTML = profile.awards
    .map(
      (a) => `
      <li class="award-item">
        <span class="award-year">${escapeHtml(a.year)}</span>
        <div>
          <div class="award-title">${escapeHtml(a.title)}</div>
          <div class="award-org">${escapeHtml(a.org)}</div>
        </div>
      </li>
    `
    )
    .join("");

  // Press Highlights
  document.getElementById("press-list").innerHTML = profile.press_highlights
    .map(
      (h) => `
      <li class="press-item">
        <span class="press-source">${escapeHtml(h.source)} · ${escapeHtml(h.year)}</span>
        <a class="press-link" href="${escapeHtml(h.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(h.title)} ↗</a>
      </li>
    `
    )
    .join("");
}

/* ---------- Render Featured Covers ---------- */
function renderFeaturedCovers(covers) {
  const el = document.getElementById("featured-covers-grid");
  el.innerHTML = covers
    .map(
      (c) => `
      <article class="cover-card">
        <button type="button" class="cover-img-btn"
          data-lightbox-src="${escapeHtml(c.src)}"
          data-lightbox-title="${escapeHtml(c.journal)} (${escapeHtml(c.issue)})"
          data-lightbox-sub="${escapeHtml(c.title)}"
          data-lightbox-url="${escapeHtml(c.url)}"
          aria-label="Preview cover for ${escapeHtml(c.journal)}">
          <img src="${escapeHtml(c.src)}" alt="${escapeHtml(c.journal)} cover — ${escapeHtml(c.title)}" loading="lazy" />
        </button>
        <div class="cover-body">
          <div class="cover-journal">${escapeHtml(c.journal)}</div>
          <div class="cover-title">${formatChemicalText(c.title)}</div>
          <div class="cover-footer">
            <span>${escapeHtml(c.issue)}</span>
            <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">Issue ↗</a>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

/* ---------- Publications Controls & List ---------- */
function initPublicationControls(pubData) {
  const pubs = pubData.publications;
  const tabsEl = document.getElementById("category-tabs");
  const categories = [{ name: "All", count: pubs.length }, ...pubData.meta.categories];

  tabsEl.innerHTML = categories
    .map(
      (c) => `
      <button type="button" class="cat-tab${c.name === state.category ? " is-active" : ""}" role="tab" aria-selected="${c.name === state.category}" data-cat="${escapeHtml(c.name)}">
        <span>${escapeHtml(c.name)}</span>
        <span class="cat-count">${c.count}</span>
      </button>
    `
    )
    .join("");

  tabsEl.querySelectorAll(".cat-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.getAttribute("data-cat");
      syncCategoryTabs();
      renderPublications();
    });
  });

  // Populate year select
  const years = [...new Set(pubs.map((p) => p.year))].sort((a, b) => b - a);
  const yearSel = document.getElementById("year-filter");
  years.forEach((y) => {
    const opt = document.createElement("option");
    opt.value = String(y);
    const cnt = pubs.filter((p) => p.year === y).length;
    opt.textContent = `${y} (${cnt})`;
    yearSel.appendChild(opt);
  });

  yearSel.addEventListener("change", () => {
    state.year = yearSel.value;
    renderPublications();
  });

  const searchInput = document.getElementById("pub-search");
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value.trim().toLowerCase();
    renderPublications();
  });

  const firstBtn = document.getElementById("toggle-first-author");
  const corrBtn = document.getElementById("toggle-corresponding");

  firstBtn.addEventListener("click", () => {
    state.firstAuthorOnly = !state.firstAuthorOnly;
    if (state.firstAuthorOnly && state.correspondingOnly) {
      state.correspondingOnly = false;
      corrBtn.classList.remove("is-active");
      corrBtn.setAttribute("aria-pressed", "false");
    }
    firstBtn.classList.toggle("is-active", state.firstAuthorOnly);
    firstBtn.setAttribute("aria-pressed", String(state.firstAuthorOnly));
    renderPublications();
  });

  corrBtn.addEventListener("click", () => {
    state.correspondingOnly = !state.correspondingOnly;
    if (state.correspondingOnly && state.firstAuthorOnly) {
      state.firstAuthorOnly = false;
      firstBtn.classList.remove("is-active");
      firstBtn.setAttribute("aria-pressed", "false");
    }
    corrBtn.classList.toggle("is-active", state.correspondingOnly);
    corrBtn.setAttribute("aria-pressed", String(state.correspondingOnly));
    renderPublications();
  });

  const grpBtn = document.getElementById("toggle-group-year");
  grpBtn.addEventListener("click", () => {
    state.groupByYear = !state.groupByYear;
    grpBtn.classList.toggle("is-active", state.groupByYear);
    grpBtn.setAttribute("aria-pressed", String(state.groupByYear));
    renderPublications();
  });

  document.getElementById("reset-filters").addEventListener("click", () => {
    state.category = "All";
    state.year = "all";
    state.query = "";
    state.firstAuthorOnly = false;
    state.correspondingOnly = false;
    searchInput.value = "";
    yearSel.value = "all";
    firstBtn.classList.remove("is-active");
    firstBtn.setAttribute("aria-pressed", "false");
    corrBtn.classList.remove("is-active");
    corrBtn.setAttribute("aria-pressed", "false");
    syncCategoryTabs();
    renderPublications();
  });
}

function syncCategoryTabs() {
  document.querySelectorAll(".cat-tab").forEach((btn) => {
    const active = btn.getAttribute("data-cat") === state.category;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function getFilteredPublications() {
  return state.pubData.publications.filter((p) => {
    if (state.category !== "All" && !p.categories.includes(state.category)) return false;
    if (state.year !== "all" && String(p.year) !== state.year) return false;
    if (state.firstAuthorOnly && !isFirstOrCoFirst(p)) return false;
    if (state.correspondingOnly && !p.corresponding) return false;
    if (state.query) {
      const hay = `${p.num} ${p.title} ${p.authors} ${p.journal} ${p.year} ${p.doi || ""} ${p.categories.join(" ")}`.toLowerCase();
      if (!hay.includes(state.query)) return false;
    }
    return true;
  });
}

function renderPubCard(p) {
  const badges = [];
  p.categories.forEach((c) => badges.push(`<span class="badge badge-cat">${escapeHtml(c)}</span>`));
  if (p.corresponding) badges.push(`<span class="badge badge-gold">Corresponding (*)</span>`);
  if (p.equal_contribution) badges.push(`<span class="badge">Equal Contribution (§)</span>`);
  if (p.hot_paper) badges.push(`<span class="badge badge-gold">Hot Paper</span>`);
  if (p.book_chapter) badges.push(`<span class="badge">Book Chapter</span>`);

  const extraLinksHtml = (p.extra_links || [])
    .map(
      (ex) =>
        `<a class="pub-link-btn" href="${escapeHtml(ex.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ex.label)} ↗</a>`
    )
    .join("");

  const highlightsHtml =
    p.highlights && p.highlights.length
      ? `<div class="pub-highlights">Highlighted in ${p.highlights
          .map((h) => `<a href="${escapeHtml(h.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(h.source)}</a>`)
          .join(" · ")}</div>`
      : "";

  const thumbsHtml =
    p.images && p.images.length
      ? `<div class="pub-thumbs">${p.images
          .map(
            (im) => `
            <button type="button" class="thumb-btn"
              data-lightbox-src="${escapeHtml(im.src)}"
              data-lightbox-title="#${p.num} · ${escapeHtml(p.journal)} (${p.year})"
              data-lightbox-sub="${escapeHtml(p.title)}"
              data-lightbox-url="${escapeHtml(im.url)}"
              aria-label="Inspect ${escapeHtml(im.kind)} graphic for publication #${p.num}">
              <img src="${escapeHtml(im.src)}" alt="${escapeHtml(p.journal)} ${escapeHtml(im.kind)} graphic" loading="lazy" />
            </button>`
          )
          .join("")}</div>`
      : "";

  return `
    <article class="pub-card" id="pub-${p.num}">
      <div class="pub-num" title="Publication #${p.num}">#${p.num}</div>
      <div class="pub-body">
        <h3 class="pub-title">
          <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${formatChemicalText(p.title)}</a>
        </h3>
        <div class="pub-authors">${formatAuthorsHtml(p.authors)}</div>
        <div class="pub-meta-line">
          <span class="pub-journal">${escapeHtml(p.journal)}</span>
          <strong>${p.year}</strong>
          <span>${escapeHtml(p.citation_details)}</span>
          ${p.book_note ? `<span>(${escapeHtml(p.book_note)})</span>` : ""}
        </div>
        <div class="pub-badges">${badges.join("")}</div>
        <div class="pub-links">
          <a class="pub-link-btn" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Article ↗</a>
          ${extraLinksHtml}
          <button type="button" class="pub-link-btn secondary" data-copy-bibtex="${p.num}">BibTeX</button>
          <button type="button" class="pub-link-btn secondary" data-copy-cite="${p.num}">Copy Citation</button>
        </div>
        ${highlightsHtml}
        ${thumbsHtml}
      </div>
    </article>
  `;
}

function renderPublications() {
  const listEl = document.getElementById("publications-list");
  const readoutEl = document.getElementById("pub-count-readout");
  const resetBtn = document.getElementById("reset-filters");

  const filtered = getFilteredPublications();
  const total = state.pubData.publications.length;
  const isFiltered =
    state.category !== "All" || state.year !== "all" || state.query !== "" || state.firstAuthorOnly || state.correspondingOnly;

  resetBtn.hidden = !isFiltered;
  readoutEl.textContent = isFiltered
    ? `Showing ${filtered.length} of ${total} publications`
    : `Showing all ${total} publications (${state.pubData.meta.year_min}–${state.pubData.meta.year_max})`;

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-state">No publications match your current filters. Try clearing the search or resetting filters.</div>`;
    return;
  }

  if (state.groupByYear) {
    const groups = new Map();
    filtered.forEach((p) => {
      if (!groups.has(p.year)) groups.set(p.year, []);
      groups.get(p.year).push(p);
    });
    let html = "";
    groups.forEach((items, year) => {
      html += `
        <div class="year-group-header">
          <span class="year-label">${year}</span>
          <span class="year-line" aria-hidden="true"></span>
          <span class="year-count">${items.length} ${items.length === 1 ? "paper" : "papers"}</span>
        </div>
      `;
      html += items.map(renderPubCard).join("");
    });
    listEl.innerHTML = html;
  } else {
    listEl.innerHTML = filtered.map(renderPubCard).join("");
  }
}

/* ---------- Lightbox & Global Delegation ---------- */
function openLightbox({ src, title, sub, url }) {
  const lb = document.getElementById("lightbox");
  document.getElementById("lightbox-img").src = src;
  document.getElementById("lightbox-img").alt = title || "Publication graphic";
  document.getElementById("lightbox-title").textContent = title || "";
  document.getElementById("lightbox-sub").textContent = sub || "";
  const link = document.getElementById("lightbox-link");
  if (url) {
    link.href = url;
    link.hidden = false;
  } else {
    link.hidden = true;
  }
  lb.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const lb = document.getElementById("lightbox");
  lb.hidden = true;
  document.body.style.overflow = "";
}

function setupGlobalEvents() {
  // Theme toggle
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });

  // Mobile nav toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  menuBtn.addEventListener("click", () => {
    const open = !mobileNav.hidden;
    mobileNav.hidden = open;
    menuBtn.setAttribute("aria-expanded", String(!open));
  });
  mobileNav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      mobileNav.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });

  // Smooth scroll to top for brand & "Back to top" links
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    });
  });

  // Copy email
  document.getElementById("copy-email-btn").addEventListener("click", () => {
    const email = state.profile ? state.profile.email : "binh.mai@pitt.edu";
    copyText(email, `Copied ${email}`);
  });

  // Delegated clicks for lightbox, BibTeX, and citations
  document.addEventListener("click", (e) => {
    const lbBtn = e.target.closest("[data-lightbox-src]");
    if (lbBtn) {
      openLightbox({
        src: lbBtn.getAttribute("data-lightbox-src"),
        title: lbBtn.getAttribute("data-lightbox-title"),
        sub: lbBtn.getAttribute("data-lightbox-sub"),
        url: lbBtn.getAttribute("data-lightbox-url"),
      });
      return;
    }

    const bibBtn = e.target.closest("[data-copy-bibtex]");
    if (bibBtn && state.pubData) {
      const num = Number(bibBtn.getAttribute("data-copy-bibtex"));
      const pub = state.pubData.publications.find((p) => p.num === num);
      if (pub) copyText(buildBibtex(pub), `Copied BibTeX for #${num}`);
      return;
    }

    const citeBtn = e.target.closest("[data-copy-cite]");
    if (citeBtn && state.pubData) {
      const num = Number(citeBtn.getAttribute("data-copy-cite"));
      const pub = state.pubData.publications.find((p) => p.num === num);
      if (pub) copyText(buildPlainCitation(pub), `Copied citation for #${num}`);
    }
  });

  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.getElementById("lightbox-backdrop").addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  document.getElementById("footer-year").textContent = String(new Date().getFullYear());
}

/* ---------- Bootstrap ---------- */
async function init() {
  setupGlobalEvents();
  try {
    const [profileRes, pubRes] = await Promise.all([
      fetch("data/profile.json", { cache: "no-store" }),
      fetch("data/publications.json", { cache: "no-store" }),
    ]);
    if (!profileRes.ok || !pubRes.ok) throw new Error("Failed to load site data.");
    state.profile = await profileRes.json();
    state.pubData = await pubRes.json();

    renderProfile(state.profile, state.pubData);
    renderFeaturedCovers(state.pubData.featured_covers);
    initPublicationControls(state.pubData);
    renderPublications();
  } catch (err) {
    console.error(err);
    document.getElementById("publications-list").innerHTML = `
      <div class="empty-state">
        <strong>Could not load publication data.</strong><br/>
        If you opened <code>index.html</code> directly via <code>file://</code>, run a local server instead:
        <code>python -m http.server 8000</code> and open <code>http://localhost:8000</code>.
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", init);
