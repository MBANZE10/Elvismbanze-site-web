/* ELVIS MBANZE TECH MAGAZINE : navigation, accueil éditorial, rubriques, lecture, glossaire, recherche. */
(function () {
  const { esc, safeUrl, fmtDate, md, embed, db, configured, KINDS } = MAG;
  const demoMode = !db && !configured;
  const LOCAL_KEY = "elvismbanze-local-publications";
  const localPosts = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]").filter((x) => x.status === "published"); } catch (e) { return []; } };
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  const SELECT = "*, categories(name,slug)";
  const PER = 9, FIRST = 10; /* 9 cartes par page ; 10 sur la première page d'une rubrique (une grande carte + 9) */

  const DEMO_CATEGORIES = [
    { id: "demo-tech", name: "Technologie", slug: "technologie" },
    { id: "demo-learning", name: "Apprentissage", slug: "apprentissage" },
    { id: "demo-innovation", name: "Innovation", slug: "innovation" },
    { id: "demo-library", name: "Ressources", slug: "ressources" },
    { id: "demo-events", name: "Événements", slug: "evenements" }
  ];
  const demoDate = (days) => new Date(Date.now() + days * 86400000).toISOString();
  const demoContent = (id, kind, title, summary, body, category, age, extra) => ({
    id: "demo-" + id, kind, title, slug: "demo-" + id, summary, body,
    category_id: category.id, categories: { name: category.name, slug: category.slug },
    published_at: demoDate(-age), status: "published", featured: false, ...extra
  });
  const DEMO_CONTENTS = [
    demoContent("ia-pratique", "article", "L’intelligence artificielle au quotidien : comprendre avant d’utiliser",
      "Une introduction accessible aux usages de l’IA, à ses limites et aux bons réflexes pour garder le contrôle.",
      "L’intelligence artificielle est déjà présente dans les outils de recherche, de traduction et de création. Pour en tirer parti, il est utile de distinguer une aide à la rédaction d’une source vérifiée.\n\n## Trois réflexes simples\n\n- Vérifier les informations importantes auprès de sources fiables.\n- Ne pas partager de données personnelles ou confidentielles.\n- Relire et corriger toute réponse avant de la réutiliser.\n\nL’IA peut accélérer certaines tâches, mais le jugement humain reste essentiel.", DEMO_CATEGORIES[0], 1, { featured: true }),
    demoContent("securite-numerique", "news", "Sécurité numérique : les habitudes qui protègent vos comptes",
      "Des conseils pratiques pour renforcer ses mots de passe, activer la double authentification et reconnaître les messages suspects.",
      "La sécurité en ligne commence par quelques gestes accessibles. Utilisez un mot de passe unique pour chaque service et activez la double authentification lorsqu’elle est proposée.\n\nPrenez le temps de vérifier l’adresse de l’expéditeur et le lien réel avant d’ouvrir une pièce jointe ou de saisir vos identifiants.", DEMO_CATEGORIES[0], 2, {}),
    demoContent("premiere-page-html", "tutorial", "Créer sa première page web avec HTML",
      "Découvrez la structure d’un document HTML et les balises indispensables pour organiser un titre, un paragraphe et un lien.",
      "HTML décrit la structure d’une page web. Un document simple commence par `<!doctype html>`, puis contient les éléments `html`, `head` et `body`.\n\n## À retenir\n\n- Utilisez un titre principal clair avec `h1`.\n- Organisez vos paragraphes avec `p`.\n- Créez des liens explicites avec `a`.\n\nEnregistrez le fichier avec l’extension `.html`, puis ouvrez-le dans votre navigateur.", DEMO_CATEGORIES[1], 3, {}),
    demoContent("bases-web", "course", "Les bases du développement web",
      "Un parcours de découverte pour apprendre HTML, CSS et JavaScript dans le bon ordre.",
      "Cette formation d’initiation propose une progression en trois étapes : structurer une page avec HTML, la mettre en forme avec CSS, puis ajouter des interactions simples avec JavaScript.\n\nCommencez par de petits exercices et testez chaque modification dans votre navigateur.", DEMO_CATEGORIES[1], 4, { level: "Débutant" }),
    demoContent("innovation-responsable", "innovation", "Innover avec le numérique : partir d’un besoin réel",
      "Une démarche concrète pour transformer une idée en solution numérique utile, accessible et responsable.",
      "Une innovation utile commence par l’écoute des personnes concernées. Définissez le problème, imaginez une solution simple, puis testez-la avec ses futurs utilisateurs.\n\nL’accessibilité, la protection des données et la sobriété numérique doivent faire partie du projet dès le départ.", DEMO_CATEGORIES[2], 5, {}),
    demoContent("ressources-apprentissage", "resource", "Bien organiser son apprentissage de l’informatique",
      "Une méthode pour progresser régulièrement : objectifs courts, pratique fréquente et notes réutilisables.",
      "Choisissez un objectif mesurable, par exemple créer une page web en une semaine. Alternez lecture et pratique, notez les erreurs rencontrées et revenez régulièrement sur vos acquis.\n\nUn petit projet terminé est souvent plus formateur qu’une longue liste de tutoriels commencés.", DEMO_CATEGORIES[3], 6, {}),
    demoContent("atelier-numerique", "event", "Atelier découverte du numérique",
      "Un rendez-vous de démonstration et d’échange autour des outils numériques et de la création web.",
      "Cet événement de démonstration est un exemple de contenu d’agenda. Les informations pratiques et le lien d’inscription seront ajoutés par l’équipe éditoriale après configuration de la base.",
      DEMO_CATEGORIES[4], 0, { event_date: demoDate(14), source_name: "Événement de démonstration" }),
    demoContent("glossaire-algorithme", "glossary", "Algorithme",
      "Une suite d’étapes précises permettant de résoudre un problème ou d’effectuer une tâche.",
      "Un algorithme peut être décrit en langage courant, en diagramme ou dans un langage de programmation.", DEMO_CATEGORIES[1], 7, {}),
    demoContent("glossaire-donnees", "glossary", "Donnée",
      "Une information qui peut être recueillie, stockée, organisée et traitée par un système.",
      "Une donnée peut être un texte, une image, une mesure ou une valeur. Sa collecte et son utilisation doivent respecter la vie privée.", DEMO_CATEGORIES[0], 8, {})
  ];

  const NAV = [["Actualités", "actualites.html", "news"], ["Articles", "articles.html", "article"]];
  const LEARN = [["Tutoriels", "tutoriels.html", "tutorial"], ["Formations", "formations.html", "course"], ["Bibliothèque", "bibliotheque.html", "resource"], ["Glossaire", "glossaire.html", "article"]];
  const NAV2 = [["Vidéos", "videos.html", "video"], ["Innovation", "innovations.html", "innovation"], ["Agenda", "agenda.html", "event"]];
  /* « Mon espace personnel » : mêmes pages que le site principal, sans copie. Adaptez si un nom de fichier diffère. */
  const SPACE = [["Accueil du site", "../index.html"], ["Mes informations personnelles", "../apropos.html"], ["Réalisations", "../projets.html"], ["Publications et ressources", "../publications.html"], ["Contact", "../contact.html"]];
  /* Plateforme personnelle mise en avant sur l'accueil du magazine, dans « Mon espace personnel » et en pied de page.
     Pour la retirer (après le Nouvel An, par exemple), remplacez l'objet par : const NOEL = null; */
  const NOEL = { title: "Christmas & New Year 2027", text: "Un sticker, un vœu, et une surprise vous attend.", url: "https://mbanze10.github.io/Christmas-elvismbanze-/" };
  if (NOEL) SPACE.push(["Christmas & New Year 2027", NOEL.url]);

  const KIND_PAGE = { news: "actualites.html", article: "articles.html", tutorial: "tutoriels.html", course: "formations.html", module: "formations.html", lesson: "formations.html", video: "videos.html", innovation: "innovations.html", resource: "bibliotheque.html", event: "agenda.html", glossary: "glossaire.html" };
  const RUB = { news: "Actualités", article: "Articles", tutorial: "Tutoriels", course: "Formations", module: "Formations", lesson: "Formations", video: "Vidéos", innovation: "Innovation", resource: "Bibliothèque", event: "Agenda", glossary: "Glossaire" };
  const ART = { news: "news", article: "article", tutorial: "tutorial", course: "course", module: "course", lesson: "tutorial", video: "video", innovation: "innovation", resource: "resource", event: "event", glossary: "article" };
  const GO = { news: "Lire l’article", article: "Lire l’article", innovation: "Lire l’article", tutorial: "Lire le tutoriel", course: "Voir la formation", module: "Voir le module", lesson: "Lire la leçon", video: "Regarder", resource: "Consulter", event: "Voir l’événement" };
  const MAIN = ["news", "article", "tutorial", "course", "innovation", "video", "resource"];
  const TABS = [
    ["news", "Actualités", ["news"], [["Toutes les actualités", "actualites.html"]], "news"],
    ["article", "Articles", ["article"], [["Tous les articles", "articles.html"]], "article"],
    ["learn", "Apprendre", ["tutorial", "course"], [["Tous les tutoriels", "tutoriels.html"], ["Toutes les formations", "formations.html"]], "tutorial"],
    ["video", "Vidéos", ["video"], [["Toutes les vidéos", "videos.html"]], "video"],
    ["innovation", "Innovation", ["innovation"], [["Toute l’innovation", "innovations.html"]], "innovation"],
    ["resource", "Ressources", ["resource"], [["Toute la bibliothèque", "bibliotheque.html"]], "resource"],
    ["event", "Agenda", ["event"], [["Tout l’agenda", "agenda.html"]], "event"]
  ];
  const PAGES = {
    news: { art: "news", kinds: ["news"], title: "Actualités technologiques", lead: "L’essentiel de l’actualité tech, avec la source de chaque information." },
    articles: { art: "article", kinds: ["article"], title: "Articles et analyses", lead: "Analyses et réflexions pour comprendre les enjeux du numérique." },
    tutorials: { art: "tutorial", kinds: ["tutorial"], title: "Tutoriels informatiques", lead: "HTML, CSS, JavaScript, MySQL, Git, Node.js : apprendre pas à pas." },
    courses: { art: "course", kinds: ["course"], title: "Formations et cours", lead: "Des parcours par domaine et par niveau : modules, leçons, exercices." },
    videos: { art: "video", kinds: ["video"], title: "Vidéothèque", lead: "Des vidéos pour apprendre et comprendre." },
    innovations: { art: "innovation", kinds: ["innovation"], title: "Innovation et recherche", lead: "Intelligence artificielle, robotique et technologies émergentes." },
    library: { art: "resource", kinds: ["resource"], title: "Bibliothèque numérique", lead: "Guides, supports et fiches pratiques à télécharger." },
    agenda: { art: "event", kinds: ["event"], title: "Agenda technologique", lead: "Conférences, webinaires et hackathons, avec liens officiels." },
    glossary: { art: "article", kinds: ["glossary"], title: "Glossaire informatique", lead: "Les termes de l’informatique, expliqués simplement." },
    search: { kinds: Object.keys(KINDS).filter((k) => !["module", "lesson", "glossary"].includes(k)), title: "Recherche", lead: "" }
  };

  /* ---------- Éléments communs ---------- */
  const art = (k) => `images/covers/${ART[k] || "article"}.svg`;
  const link = (c) => `article.html?slug=${encodeURIComponent(c.slug)}`;
  const when = (c) => (c.kind === "event" ? fmtDate(c.event_date, true) : fmtDate(c.published_at));
  const label = (c) => (c.categories && c.categories.name) || KINDS[c.kind].label;
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const cover = (c, cls, eager) => `<img ${cls ? `class="${cls}" ` : ""}src="${esc(safeUrl(c.cover_url) || art(c.kind))}" alt="" decoding="async" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  const badge = (c) => {
    if (c.kind === "video") return '<span class="play"></span>';
    if (c.kind === "event" && c.event_date) { const d = new Date(c.event_date); return `<span class="date"><b>${d.getDate()}</b>${esc(d.toLocaleString("fr-FR", { month: "short" }))}</span>`; }
    return "";
  };
  const empty = (m) => `<p class="empty">${esc(m)}</p>`;
  const notice = (m) => `<div class="wrap"><p class="notice">${esc(m)}</p></div>`;
  const previewBanner = () => demoMode ? '<p class="notice preview-notice"><strong>Mode aperçu</strong> — ces exemples sont locaux et ne sont pas enregistrés dans Supabase. Configurez la base pour publier vos propres contenus.</p>' : "";
  const head = (title, lead, a) => `<header class="pagehead"><div class="txt"><h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}</div>${a ? `<img class="art" src="images/covers/${a}.svg" alt="">` : ""}</header>`;

  const card = (c, i, cls) => `<article class="item k-${c.kind}${cls || ""}" style="--i:${i || 0}">
    <a class="cover" href="${link(c)}" tabindex="-1" aria-hidden="true">${cover(c)}${badge(c)}</a>
    <div class="in"><p class="meta"><span class="chip">${esc(label(c))}</span><time>${esc(when(c))}</time></p>
    <h3><a href="${link(c)}">${esc(c.title)}</a></h3>
    ${c.summary ? `<p class="sum">${esc(cut(c.summary, 200))}</p>` : ""}
    <span class="go" aria-hidden="true">${GO[c.kind] || "Lire"}</span></div></article>`;
  const leadCard = (c) => `<article class="lead-card k-${c.kind}">
    <a class="cover" href="${link(c)}" tabindex="-1" aria-hidden="true">${cover(c, "", true)}</a>
    <div class="over"><p class="meta"><span class="flag">À la une</span><span class="chip">${esc(label(c))}</span><time>${esc(when(c))}</time></p>
    <h2><a href="${link(c)}">${esc(c.title)}</a></h2>
    ${c.summary ? `<p class="sum">${esc(cut(c.summary, 170))}</p>` : ""}
    <span class="go" aria-hidden="true">${GO[c.kind] || "Lire"}</span></div></article>`;
  const mini = (c) => `<article class="mini k-${c.kind}"><a class="cover" href="${link(c)}" tabindex="-1" aria-hidden="true">${cover(c)}</a>
    <div><p class="meta"><span class="chip">${esc(label(c))}</span></p><h3><a href="${link(c)}">${esc(c.title)}</a></h3><time>${esc(when(c))}</time></div></article>`;
  const grid = (rows, feat) => `<div class="grid">${rows.map((c, i) => card(c, i, feat && i === 0 ? " feat" : "")).join("")}</div>`;
  const promo = () => (NOEL ? `<aside class="promo" aria-label="Plateforme Christmas"><img src="images/covers/noel.svg" alt=""><div class="txt"><h2>${esc(NOEL.title)}</h2><p>${esc(NOEL.text)}</p></div><a class="more" href="${esc(NOEL.url)}" target="_blank" rel="noopener noreferrer">Ouvrir la plateforme</a></aside>` : "");

  /* Apparition douce des cartes au défilement (désactivée si l'utilisateur préfère moins d'animations). */
  function reveal(root) {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("rv");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    root.querySelectorAll(".item,.mini,.promo,.letter,.kids li").forEach((el) => io.observe(el));
  }

  function shell() {
    const here = location.pathname.split("/").pop() || "index.html";
    const li = ([t, h, k]) => (/^https?:/.test(h) ? `<li><a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>` : `<li class="k-${k || "news"}"><a href="${h}"${h === here ? ' aria-current="page"' : ""}>${esc(t)}</a></li>`);
    document.getElementById("site-header").innerHTML = `<div class="bar">
      <a class="brand" href="index.html"><span class="name">ELVIS MBANZE</span><span class="edition">TECH<br>MAGAZINE</span></a>
      <button class="burger" type="button" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span><b class="sr">Menu</b></button>
      <nav class="menu" id="menu" aria-label="Rubriques"><ul>${NAV.map(li).join("")}
        <li class="drop${LEARN.some((x) => x[1] === here) ? " on" : ""}"><details><summary>Apprendre</summary><ul>${LEARN.map(li).join("")}</ul></details></li>${NAV2.map(li).join("")}
        <li class="srch"><form action="recherche.html" role="search"><input type="search" name="q" placeholder="Rechercher" aria-label="Rechercher dans le magazine"><button type="submit" aria-label="Chercher"><i></i></button></form></li>
        <li class="space"><details><summary>Mon espace personnel</summary><ul>${SPACE.map(li).join("")}</ul></details></li></ul></nav></div>`;
    document.getElementById("site-footer").innerHTML = `<div class="foot"><div>
      <p><strong>ELVIS MBANZE TECH MAGAZINE</strong><br>Comprendre le présent. Explorer les innovations. Préparer l’avenir.<br><span class="sig">Technologie · Innovation · Science · Formation · Connaissance</span></p>
      <p><a href="../index.html">Retour au site d’Elvis MBANZE</a>${NOEL ? `<br><a href="${esc(NOEL.url)}" target="_blank" rel="noopener noreferrer">Christmas &amp; New Year 2027</a>` : ""}<br><a href="../administration/">Administration</a></p>
      <p>© ${new Date().getFullYear()} Elvis MBANZE Mangando</p></div></div>`;
    const b = document.querySelector(".burger"), menu = document.getElementById("menu");
    b.onclick = () => { const o = menu.classList.toggle("open"); b.setAttribute("aria-expanded", String(o)); };
    const dets = [...document.querySelectorAll(".menu details")];
    dets.forEach((d) => d.addEventListener("toggle", () => { if (d.open) dets.forEach((o) => { if (o !== d) o.open = false; }); }));
    document.addEventListener("click", (e) => { if (!e.target.closest(".menu details")) dets.forEach((d) => (d.open = false)); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") dets.forEach((d) => (d.open = false)); });
  }

  /* ---------- Données ---------- */
  async function latest(kinds, n, featured) {
    if (demoMode) return [...localPosts(), ...DEMO_CONTENTS].filter((c) => kinds.includes(c.kind) && (!featured || c.featured)).sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, n);
    let q = db.from("contents").select(SELECT).in("kind", kinds).order("published_at", { ascending: false }).limit(n);
    if (featured) q = q.eq("featured", true);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }
  async function upcoming(n) {
    if (demoMode) return [...localPosts(), ...DEMO_CONTENTS].filter((c) => c.kind === "event" && c.event_date && c.event_date >= new Date().toISOString()).sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, n);
    const day = new Date(); day.setHours(0, 0, 0, 0);
    const { data, error } = await db.from("contents").select(SELECT).eq("kind", "event").gte("event_date", day.toISOString()).order("event_date", { ascending: true }).limit(n);
    if (error) throw error;
    return data || [];
  }

  /* ---------- Accueil du magazine ---------- */
  async function home() {
    const [fe, recent, ...tabs] = await Promise.all([latest(MAIN, 1, true), latest(MAIN, 5), ...TABS.map((t) => (t[0] === "event" ? upcoming(4) : latest(t[2], 4)))]);
    const top = fe[0] || recent[0];
    const live = TABS.map((t, i) => ({ t, rows: tabs[i] })).filter((x) => x.rows.length);
    if (!top && !live.length) {
      app.innerHTML = `<div class="wrap"><h1 class="sr">ELVIS MBANZE TECH MAGAZINE</h1><section class="soon"><h2>Les premières publications arrivent</h2><p>Comprendre le présent. Explorer les innovations. Préparer l’avenir.</p><ul class="rubs">${[...NAV, ...LEARN, ...NAV2].map(([t, h, k]) => `<li class="k-${k}"><a href="${h}">${esc(t)}</a></li>`).join("")}</ul></section>${promo()}</div>`;
      return;
    }
    const side = recent.filter((c) => !top || c.id !== top.id).slice(0, 3);
    const tabBtn = (x, i) => `<button type="button" role="tab" class="k-${x.t[4]}" id="tab-${x.t[0]}" aria-selected="${i === 0}" aria-controls="panel" tabindex="${i === 0 ? 0 : -1}" data-i="${i}">${esc(x.t[1])}</button>`;
    const panel = (x) => `<div class="cards">${x.rows.map((c, i) => card(c, i)).join("")}</div><p class="more-row">${x.t[3].map(([t, h]) => `<a class="btn" href="${h}">${esc(t)}</a>`).join("")}</p>`;
    app.innerHTML = `<div class="wrap">${previewBanner()}<h1 class="sr">ELVIS MBANZE TECH MAGAZINE</h1>
      ${top ? `<section class="bento${side.length ? "" : " solo"}" aria-label="À la une">${leadCard(top)}${side.length ? `<div class="side"><h2>Dernières publications</h2><div class="minis">${side.map(mini).join("")}</div></div>` : ""}</section>` : ""}
      ${live.length ? `<section class="explore"><div class="exh"><h2>Explorer le magazine</h2><div class="tabs" role="tablist" aria-label="Rubriques">${live.map(tabBtn).join("")}</div></div><div class="panel" id="panel" role="tabpanel" aria-labelledby="tab-${live[0].t[0]}">${panel(live[0])}</div></section>` : ""}
      ${promo()}</div>`;
    if (live.length) {
      const tabsEl = app.querySelector(".tabs"), pan = document.getElementById("panel");
      const select = (i, focus) => {
        const btns = [...tabsEl.children];
        btns.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
        pan.setAttribute("aria-labelledby", "tab-" + live[i].t[0]);
        pan.innerHTML = panel(live[i]);
        pan.classList.remove("swap"); void pan.offsetWidth; pan.classList.add("swap");
        reveal(pan);
        if (focus) btns[i].focus();
      };
      tabsEl.addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (b) select(+b.dataset.i); });
      tabsEl.addEventListener("keydown", (e) => {
        const n = live.length, cur = [...tabsEl.children].indexOf(document.activeElement);
        if (e.key === "ArrowRight") { e.preventDefault(); select((cur + 1) % n, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); select((cur + n - 1) % n, true); }
      });
    }
    reveal(app);
  }

  /* ---------- Pages de rubrique ---------- */
  async function listPage(cfg) {
    const p = new URLSearchParams(location.search);
    const q = (p.get("q") || "").replace(/[,()%*\\]/g, " ").trim();
    const cat = p.get("cat") || "";
    const pg = Math.max(1, parseInt(p.get("p"), 10) || 1);
    const past = p.get("past") === "1";
    const isEvent = cfg.kinds[0] === "event";
    const file = location.pathname.split("/").pop() || "index.html";
    const categories = demoMode ? { data: DEMO_CATEGORIES, error: null } : await db.from("categories").select("id,name,slug").order("name");
    if (categories.error) throw categories.error;
    const cats = categories.data || [];
    const c = cats.find((x) => x.slug === cat);
    const url = (o) => { const u = new URLSearchParams(); if (o.q) u.set("q", o.q); if (o.cat) u.set("cat", o.cat); if (past) u.set("past", "1"); const s = u.toString(); return file + (s ? "?" + s : ""); };
    const bar = `<div class="fbar"><form class="filters" method="get" role="search"><input type="search" name="q" value="${esc(q)}" placeholder="Rechercher" aria-label="Rechercher">${c ? `<input type="hidden" name="cat" value="${esc(cat)}">` : ""}${past ? '<input type="hidden" name="past" value="1">' : ""}<button type="submit">Rechercher</button></form>
      ${cats.length ? `<div class="fchips" aria-label="Catégories"><a class="fchip${c ? "" : " on"}" href="${url({ q })}">Toutes</a>${cats.map((x) => `<a class="fchip${x.slug === cat ? " on" : ""}" href="${url({ q, cat: x.slug })}">${esc(x.name)}</a>`).join("")}</div>` : ""}
      ${isEvent ? `<div class="seg"><a class="${past ? "" : "on"}" href="agenda.html">À venir</a><a class="${past ? "on" : ""}" href="agenda.html?past=1">Passés</a></div>` : ""}</div>`;
    if (page === "search" && !q) { app.innerHTML = `<div class="wrap">${head(cfg.title, "")}${bar}${empty("Saisissez un mot ou une expression pour lancer la recherche.")}</div>`; return; }

    const feat = !q && !c && !isEvent && page !== "search";
    const first = feat ? FIRST : PER;
    const size = pg === 1 ? first : PER;
    const from = pg === 1 ? 0 : first + (pg - 2) * PER;
    let data, count, error;
    if (demoMode) {
      let rows = [...localPosts(), ...DEMO_CONTENTS].filter((x) => cfg.kinds.includes(x.kind));
      if (c) rows = rows.filter((x) => x.category_id === c.id);
      if (q) rows = rows.filter((x) => (x.title + " " + (x.summary || "")).toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr")));
      if (isEvent) {
        const now = new Date().toISOString();
        rows = rows.filter((x) => past ? x.event_date < now : x.event_date >= now);
        rows.sort((a, b) => past ? b.event_date.localeCompare(a.event_date) : a.event_date.localeCompare(b.event_date));
      } else rows.sort((a, b) => b.published_at.localeCompare(a.published_at));
      count = rows.length;
      data = rows.slice(from, from + size);
    } else {
      let query = db.from("contents").select(SELECT, { count: "exact" }).in("kind", cfg.kinds);
      if (c) query = query.eq("category_id", c.id);
      if (q) query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
      if (isEvent) {
        const day = new Date(); day.setHours(0, 0, 0, 0);
        query = past ? query.lt("event_date", day.toISOString()).order("event_date", { ascending: false }) : query.gte("event_date", day.toISOString()).order("event_date", { ascending: true });
      } else query = query.order("published_at", { ascending: false });
      ({ data, count, error } = await query.range(from, from + size - 1));
    }
    if (error && error.code !== "PGRST103") throw error;
    const rows = data || [];
    const total = count || 0;
    const pages = total <= first ? 1 : 1 + Math.ceil((total - first) / PER);
    const to = (n) => { const u = new URLSearchParams(location.search); u.set("p", n); return "?" + u.toString(); };
    const pager = pages > 1 ? `<nav class="pager" aria-label="Pagination">${pg > 1 ? `<a href="${to(pg - 1)}">Page précédente</a>` : '<span class="off">Page précédente</span>'}<span>Page ${pg} sur ${pages}</span>${pg < pages ? `<a href="${to(pg + 1)}">Page suivante</a>` : '<span class="off">Page suivante</span>'}</nav>` : "";
    const none = q || c ? "Aucun résultat pour ces critères." : isEvent ? (past ? "Aucun événement passé enregistré." : "Aucun événement à venir pour le moment.") : "Aucun contenu publié dans cette rubrique pour le moment.";
    app.innerHTML = `<div class="wrap">${previewBanner()}${head(cfg.title, cfg.lead, cfg.art)}${bar}${rows.length ? grid(rows, feat && pg === 1) + pager : empty(none)}</div>`;
    reveal(app);
  }

  /* ---------- Glossaire ---------- */
  async function glossary() {
    let rows;
    if (demoMode) rows = DEMO_CONTENTS.filter((x) => x.kind === "glossary").sort((a, b) => a.title.localeCompare(b.title));
    else {
      const { data, error } = await db.from("contents").select("id,title,summary,body").eq("kind", "glossary").order("title").limit(1000);
      if (error) throw error;
      rows = data || [];
    }
    const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const groups = {};
    rows.forEach((t) => { const l = (norm(t.title)[0] || "#").toUpperCase(); (groups[l] = groups[l] || []).push(t); });
    const letters = Object.keys(groups).sort();
    const list = letters.map((l) => `<section class="letter" id="l-${esc(l)}"><h2>${esc(l)}</h2><dl>${groups[l].map((t) => `<div class="term" data-k="${esc(norm(t.title + " " + (t.summary || "")))}"><dt>${esc(t.title)}</dt><dd>${esc(t.summary || "")}${t.body ? md(t.body) : ""}</dd></div>`).join("")}</dl></section>`).join("");
    app.innerHTML = `<div class="wrap">${previewBanner()}${head(PAGES.glossary.title, PAGES.glossary.lead, PAGES.glossary.art)}
      <div class="fbar"><input class="gsearch" type="search" id="gq" placeholder="Rechercher un terme" aria-label="Rechercher un terme">${letters.length > 1 ? `<nav class="az" aria-label="Index alphabétique">${letters.map((l) => `<a href="#l-${esc(l)}">${esc(l)}</a>`).join("")}</nav>` : ""}</div>
      ${rows.length ? list : empty("Le glossaire est vide pour le moment.")}</div>`;
    const gq = document.getElementById("gq");
    gq.oninput = () => {
      const v = norm(gq.value.trim());
      document.querySelectorAll(".letter").forEach((s) => { let n = 0; s.querySelectorAll(".term").forEach((t) => { const ok = !v || t.dataset.k.includes(v); t.hidden = !ok; if (ok) n++; }); s.hidden = !n; });
    };
    reveal(app);
  }

  /* ---------- Page de lecture ---------- */
  const setMeta = (key, val, prop) => {
    const attr = prop ? "property" : "name";
    let m = document.querySelector(`meta[${attr}="${key}"]`);
    if (!m) { m = document.createElement("meta"); m.setAttribute(attr, key); document.head.appendChild(m); }
    m.setAttribute("content", val);
  };
  function progress() {
    const bar = document.createElement("div");
    bar.className = "progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);
    const upd = () => { const h = document.documentElement, m = h.scrollHeight - h.clientHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(1, h.scrollTop / m) : 0})`; };
    window.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true });
    upd();
  }

  async function detail() {
    const slug = new URLSearchParams(location.search).get("slug") || "";
    let c;
    if (demoMode) c = [...localPosts(), ...DEMO_CONTENTS].find((x) => x.slug === slug) || null;
    else {
      const r = await db.from("contents").select(SELECT).eq("slug", slug).maybeSingle();
      if (r.error) throw r.error;
      c = r.data;
    }
    if (!c) {
      document.title = "Contenu introuvable — Elvis MBANZE Tech Magazine";
      app.innerHTML = `<div class="wrap"><section class="soon"><h1>Contenu introuvable</h1><p>Ce contenu n’existe pas ou n’est pas encore publié.</p><p><a class="btn" href="index.html">Retour au magazine</a></p></section></div>`;
      return;
    }
    const noRel = ["module", "lesson", "glossary"].includes(c.kind);
    let kids, parent, rel;
    if (demoMode) {
      kids = { data: [] };
      parent = { data: null };
      rel = { data: noRel ? [] : DEMO_CONTENTS.filter((x) => x.kind === c.kind && x.id !== c.id).slice(0, 3) };
    } else {
      [kids, parent, rel] = await Promise.all([
        db.from("contents").select("title,slug,position,summary").eq("parent_id", c.id).order("position"),
        c.parent_id ? db.from("contents").select("title,slug").eq("id", c.parent_id).maybeSingle() : Promise.resolve({ data: null }),
        noRel ? Promise.resolve({ data: [] }) : db.from("contents").select(SELECT).eq("kind", c.kind).neq("id", c.id).order("published_at", { ascending: false }).limit(3)
      ]);
      for (const result of [kids, parent, rel]) if (result.error) throw result.error;
    }
    const title = `${c.title} — Elvis MBANZE Tech Magazine`;
    document.title = title;
    const desc = (c.summary || "").slice(0, 160);
    setMeta("description", desc); setMeta("og:title", title, 1); setMeta("og:description", desc, 1);
    if (safeUrl(c.cover_url)) setMeta("og:image", safeUrl(c.cover_url), 1);
    const can = document.querySelector('link[rel="canonical"]');
    if (can) can.setAttribute("href", location.origin + location.pathname + "?slug=" + encodeURIComponent(c.slug));

    const emb = c.video_url ? embed(c.video_url) : "";
    const localVideo = c.video_url && /^data:video\//.test(c.video_url);
    const player = emb ? `<div class="video"><iframe src="${esc(emb)}" title="${esc(c.title)}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : localVideo ? `<div class="video"><video controls src="${esc(safeUrl(c.video_url))}"></video></div>` : "";
    const vlink = c.video_url && !emb && !localVideo && safeUrl(c.video_url) ? `<a class="btn" href="${esc(safeUrl(c.video_url))}" target="_blank" rel="noopener noreferrer">Voir la vidéo</a>` : "";
    const src = safeUrl(c.source_url) ? `<a class="btn" href="${esc(safeUrl(c.source_url))}" target="_blank" rel="noopener noreferrer">${c.kind === "event" ? "Site officiel de l’événement" : "Lire la source originale"}</a>` : "";
    const file = safeUrl(c.file_url) ? `<a class="btn" href="${esc(safeUrl(c.file_url))}" target="_blank" rel="noopener noreferrer">Télécharger le document</a>` : "";
    const acts = vlink + src + file;
    const facts = [];
    if (c.kind === "event") facts.push(["Date", fmtDate(c.event_date, true)]);
    if (c.source_name) facts.push([c.kind === "event" ? "Organisateur" : "Source", c.source_name]);
    if (c.source_date) facts.push(["Publié par la source le", fmtDate(c.source_date)]);
    if (c.level) facts.push(["Niveau", c.level]);
    if (c.domain) facts.push(["Domaine", c.domain]);
    const ks = kids.data || [];
    const rubric = KIND_PAGE[c.kind] || "index.html";
    const crumb = `<a href="index.html">Magazine</a> / ${parent.data ? `<a href="article.html?slug=${encodeURIComponent(parent.data.slug)}">${esc(parent.data.title)}</a>` : `<a href="${rubric}">${esc(RUB[c.kind] || "Rubrique")}</a>`}`;
    app.innerHTML = `${previewBanner()}<article class="rd k-${c.kind}">
      <header class="rhead"><div class="rtxt">
        <p class="back">${crumb}</p>
        <p class="meta"><span class="chip">${esc(label(c))}</span><time>${esc(when(c))}</time></p>
        <h1>${esc(c.title)}</h1>${c.summary ? `<p class="lead">${esc(c.summary)}</p>` : ""}
        ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      </div><div class="rcover">${player || cover(c, "", true)}</div></header>
      <div class="read">
        <div class="body">${md(c.body)}</div>
        ${acts ? `<p class="actions">${acts}</p>` : ""}
        ${ks.length ? `<section class="kids"><h2>Au programme</h2><ol>${ks.map((k) => `<li><a href="article.html?slug=${encodeURIComponent(k.slug)}">${esc(k.title)}</a>${k.summary ? `<span>${esc(k.summary)}</span>` : ""}</li>`).join("")}</ol></section>` : ""}
      </div>
      ${(rel.data || []).length ? `<section class="moreread"><h2>À lire aussi</h2><div class="grid">${rel.data.map((x, i) => card(x, i)).join("")}</div></section>` : ""}
      <nav class="bk" aria-label="Retour"><a class="btn" href="index.html">Retour au magazine</a><a class="btn ghost" href="${rubric}">Toute la rubrique ${esc(RUB[c.kind] || "")}</a></nav></article>`;
    progress();
    reveal(app);
  }

  shell();
  (async function () {
    if (!db && !demoMode) { app.innerHTML = notice("Le magazine est momentanément indisponible. Réessayez dans un instant."); return; }
    try {
      if (page === "home") await home();
      else if (page === "detail") await detail();
      else if (page === "glossary") await glossary();
      else await listPage(PAGES[page]);
    } catch (e) {
      console.error(e);
      app.innerHTML = notice("Impossible de charger les contenus pour le moment. Réessayez dans un instant.");
    }
  })();
})();
