/* Administration privée : connexion Supabase, contenus, propositions, flux RSS, catégories, médiathèque. */
(function () {
  const { esc, safeUrl, fmtDate, slugify, db, configured, KINDS } = MAG;
  const root = document.getElementById("admin");
  const $ = (s) => root.querySelector(s);
  const nul = (x) => (x && String(x).trim()) || null;
  const iso = (x) => (x ? new Date(x).toISOString() : null);
  const local = (x) => { if (!x) return ""; const d = new Date(x); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const note = (m, ok) => { const n = $("#msg"); if (n) { n.textContent = m || ""; n.className = ok ? "ok" : "err"; } };
  const opt = (arr, cur, blank) => (blank !== undefined ? `<option value="">${esc(blank)}</option>` : "") + arr.map(([v, t]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(t)}</option>`).join("");
  const KOPT = Object.entries(KINDS).map(([k, v]) => [k, v.label]);
  const LOCAL_KEY = "elvismbanze-local-publications";
  const LOCAL_ADMIN = { username: "admin", password: "Elvis2026!" };
  const localPosts = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch (e) { return []; } };
  const TABS = [["publish", "Publier"], ["dashboard", "Tableau de bord"], ["contents", "Contenus"], ["proposals", "Propositions"], ["feeds", "Flux RSS"], ["categories", "Catégories"], ["media", "Médiathèque"]];
  let cats = [];

  function login(msg) {
    if (!db) {
      root.innerHTML = `<form class="login" id="lf"><h1>Administration</h1><p>ELVIS MBANZE TECH MAGAZINE</p><p id="msg" class="err">${esc(msg || "")}</p><label>Nom d’administrateur<input name="username" required autocomplete="username"></label><label>Mot de passe<input name="password" type="password" required autocomplete="current-password"></label><button class="primary">Se connecter</button></form>`;
      $("#lf").onsubmit = (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        if (v.username !== LOCAL_ADMIN.username || v.password !== LOCAL_ADMIN.password) return note("Nom d’administrateur ou mot de passe incorrect.");
        sessionStorage.setItem("elvismbanze-admin", "connected");
        enter({ id: "local-admin", local: true });
      };
      return;
    }
    root.innerHTML = `<form class="login" id="lf"><h1>Administration</h1><p>ELVIS MBANZE TECH MAGAZINE</p><p id="msg" class="err">${esc(msg || "")}</p><label>Adresse e-mail<input name="email" type="email" required autocomplete="username"></label><label>Mot de passe<input name="password" type="password" required autocomplete="current-password"></label><button class="primary">Se connecter</button></form>`;
    $("#lf").onsubmit = async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.target));
      const r = await db.auth.signInWithPassword({ email: v.email, password: v.password });
      if (r.error) return note("Adresse e-mail ou mot de passe incorrect.");
      enter(r.data.user);
    };
  }

  async function enter(user) {
    if (!db) {
      if (user.local && sessionStorage.getItem("elvismbanze-admin") !== "connected") return login();
      cats = [];
    } else {
      const a = await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!a.data) { await db.auth.signOut(); return login("Ce compte n’a pas les droits d’administration."); }
      cats = (await db.from("categories").select("*").order("name")).data || [];
    }
    root.innerHTML = `<header class="top"><strong>Tech Magazine · Administration</strong><nav>${TABS.map(([k, t]) => `<button data-t="${k}">${t}</button>`).join("")}</nav><span><a href="../magazine/index.html" target="_blank" rel="noopener">Voir le magazine</a> <button id="out">Se déconnecter</button></span></header><p id="msg" role="status"></p><section id="view"></section>`;
    root.querySelectorAll("nav button").forEach((b) => (b.onclick = () => show(b.dataset.t)));
    $("#out").onclick = async () => { if (db) await db.auth.signOut(); sessionStorage.removeItem("elvismbanze-admin"); login(); };
    show("publish");
  }

  async function publish(el) {
    el.innerHTML = `<h2>Partager quelque chose</h2><p class="hint">Choisissez un format. La publication apparaîtra dans le Tech Magazine selon sa rubrique.</p><div class="publish-grid">
      <button class="publish-card" data-kind="article" data-publish="photo"><b>Photo</b><span>Partager une image avec une légende</span></button>
      <button class="publish-card" data-kind="video" data-publish="video"><b>Vidéo</b><span>Lien YouTube ou Vimeo</span></button>
      <button class="publish-card" data-kind="tutorial" data-publish="tutoriel"><b>Tutoriel</b><span>Expliquer une méthode pas à pas</span></button>
      <button class="publish-card" data-kind="course" data-publish="formation"><b>Formation</b><span>Créer un cours ou une formation</span></button>
      <button class="publish-card" data-kind="news" data-publish="actualite"><b>Actualité</b><span>Partager une information avec sa source</span></button>
      <button class="publish-card" data-kind="resource" data-publish="ressource"><b>Ressource</b><span>Publier un PDF, ZIP ou fichier</span></button>
    </div>`;
    el.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => editor(el, null, b.dataset.kind, b.dataset.publish)));
  }

  async function upload(file, folder) {
    if (!db) {
      if (file.size > 4 * 1024 * 1024) throw new Error("Les images locales sont limitées à 4 Mo.");
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("Impossible de lire l’image."));
        reader.readAsDataURL(file);
      });
    }
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${folder}/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, "")) || "fichier"}.${ext}`;
    const up = await db.storage.from("magazine").upload(path, file, { cacheControl: "3600", upsert: false });
    if (up.error) throw up.error;
    const url = db.storage.from("magazine").getPublicUrl(path).data.publicUrl;
    const ins = await db.from("media").insert({ path, url, name: file.name, mime: file.type || null, size: file.size });
    if (ins.error) throw ins.error;
    return url;
  }

  async function dashboard(el) {
    const [c, p] = await Promise.all([db.from("contents").select("kind,status,published_at").limit(5000), db.from("news_proposals").select("id", { count: "exact", head: true }).eq("status", "pending")]);
    if (c.error) return note(c.error.message);
    const now = new Date();
    const live = c.data.filter((r) => r.status === "published" && new Date(r.published_at) <= now);
    const sched = c.data.filter((r) => r.status === "published" && new Date(r.published_at) > now).length;
    const draft = c.data.filter((r) => r.status === "draft").length;
    const byKind = KOPT.map(([k, t]) => [t, live.filter((r) => r.kind === k).length]).filter((x) => x[1]);
    const months = {};
    live.forEach((r) => { const m = r.published_at.slice(0, 7); months[m] = (months[m] || 0) + 1; });
    const mk = Object.keys(months).sort().reverse().slice(0, 12);
    el.innerHTML = `<h2>Tableau de bord</h2><div class="stats"><div><b>${live.length}</b>Publiés</div><div><b>${sched}</b>Programmés</div><div><b>${draft}</b>Brouillons</div><div><b>${p.count || 0}</b>Propositions en attente</div></div><h3>Publiés par type</h3>${byKind.length ? `<table>${byKind.map(([t, n]) => `<tr><td>${esc(t)}</td><td>${n}</td></tr>`).join("")}</table>` : "<p>Rien n’est encore publié.</p>"}<h3>Publiés par mois</h3>${mk.length ? `<table>${mk.map((m) => `<tr><td>${m}</td><td>${months[m]}</td></tr>`).join("")}</table>` : "<p>Aucune publication pour le moment.</p>"}`;
  }

  async function contents(el, f = {}) {
    let q = db.from("contents").select("id,title,kind,status,published_at").order("updated_at", { ascending: false }).limit(200);
    if (f.kind) q = q.eq("kind", f.kind);
    if (f.status) q = q.eq("status", f.status);
    const { data, error } = await q;
    if (error) return note(error.message);
    const st = (r) => (r.status === "draft" ? "Brouillon" : new Date(r.published_at) > new Date() ? "Programmé le " + fmtDate(r.published_at, true) : "Publié");
    el.innerHTML = `<h2>Contenus</h2><div class="row"><select id="fk">${opt(KOPT, f.kind, "Tous les types")}</select><select id="fs">${opt([["draft", "Brouillons"], ["published", "Publiés et programmés"]], f.status, "Tous les états")}</select><button id="new" class="primary">Nouveau contenu</button></div>${data.length ? `<table>${data.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(KINDS[r.kind].label)}</td><td>${esc(st(r))}</td><td><button data-id="${r.id}">Modifier</button></td></tr>`).join("")}</table>` : "<p>Aucun contenu pour ces critères.</p>"}`;
    $("#fk").onchange = $("#fs").onchange = () => contents(el, { kind: $("#fk").value, status: $("#fs").value });
    $("#new").onclick = () => editor(el);
    el.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => editor(el, b.dataset.id)));
  }

  async function editor(el, id, presetKind, presetLabel) {
    let r = { kind: presetKind || "article", status: "draft" };
    if (id) { const x = await db.from("contents").select("*").eq("id", id).single(); if (x.error) return note(x.error.message); r = x.data; }
    const par = (await db.from("contents").select("id,title,kind").in("kind", ["course", "module", "tutorial"]).neq("id", id || "00000000-0000-0000-0000-000000000000").order("title")).data || [];
    const v = (k) => esc(r[k] == null ? "" : r[k]);
    const fld = (k, label, inner) => `<label class="f" data-k="${k}">${label}${inner}</label>`;
    el.innerHTML = `<h2>${id ? "Modifier le contenu" : presetLabel ? `Nouvelle publication : ${esc(presetLabel)}` : "Nouveau contenu"}</h2><form id="ef" class="editor">
      ${fld("", "Type", `<select name="kind">${opt(KOPT, r.kind)}</select>`)}
      ${fld("", "Titre", `<input name="title" required value="${v("title")}">`)}
      ${fld("", "Adresse de la page (laisser vide pour la créer automatiquement)", `<input name="slug" value="${v("slug")}" pattern="[a-z0-9\\-]*">`)}
      ${fld("", "Résumé (ou définition pour le glossaire)", `<textarea name="summary" rows="3">${v("summary")}</textarea>`)}
      ${fld("", "Texte (Markdown)", `<textarea name="body" rows="14">${v("body")}</textarea>`)}
      <p class="hint">Titre : « ## Titre » suivi d’une ligne vide. Gras : **texte**. Lien : [texte](https://…). Image : ![description](https://…). Code : entre deux lignes de &#96;&#96;&#96;.</p>
      ${fld("", "Catégorie", `<select name="category_id">${opt(cats.map((c) => [c.id, c.name]), r.category_id, "Sans catégorie")}</select>`)}
      ${fld("", "Image de couverture", `<input name="cover_url" value="${v("cover_url")}" placeholder="https://…"><input type="file" accept="image/*" data-up="cover_url" data-dir="images">`)}
      ${fld("video article tutorial lesson course innovation", "Vidéo (lien YouTube ou Vimeo)", `<input name="video_url" value="${v("video_url")}" placeholder="https://www.youtube.com/watch?v=…">`)}
      ${fld("resource lesson module tutorial course", "Fichier à télécharger (PDF, ZIP, texte)", `<input name="file_url" value="${v("file_url")}"><input type="file" data-up="file_url" data-dir="files"><span><input type="checkbox" name="rights"> Je confirme avoir le droit de diffuser ce fichier.</span>`)}
      ${fld("news event article innovation resource", "Source ou organisateur", `<input name="source_name" value="${v("source_name")}">`)}
      ${fld("news event article innovation resource", "Lien de la source originale ou lien officiel", `<input name="source_url" value="${v("source_url")}" placeholder="https://…">`)}
      ${fld("news", "Date de publication par la source", `<input type="date" name="source_date" value="${r.source_date ? r.source_date.slice(0, 10) : ""}">`)}
      ${fld("event", "Date et heure de l’événement", `<input type="datetime-local" name="event_date" value="${local(r.event_date)}">`)}
      ${fld("course tutorial resource", "Niveau", `<input name="level" value="${v("level")}" placeholder="Débutant, intermédiaire, avancé">`)}
      ${fld("course tutorial resource", "Domaine", `<input name="domain" value="${v("domain")}" placeholder="Développement web, bases de données…">`)}
      ${fld("module lesson", "Appartient à", `<select name="parent_id">${opt(par.map((x) => [x.id, `${KINDS[x.kind].label} : ${x.title}`]), r.parent_id, "Aucun")}</select>`)}
      ${fld("module lesson", "Ordre dans la formation", `<input type="number" name="position" value="${r.position || 0}">`)}
      ${fld("", "Date de publication (une date à venir programme la publication)", `<input type="datetime-local" name="published_at" value="${local(r.published_at)}">`)}
      <label class="chk"><input type="checkbox" name="featured"${r.featured ? " checked" : ""}> Mettre à la une sur l’accueil du magazine</label>
      <div class="row"><button type="button" id="draft">Enregistrer comme brouillon</button><button type="button" id="pub" class="primary">Publier ou programmer</button>${id ? `<button type="button" id="del" class="danger">Supprimer</button>` : ""}<button type="button" id="back">Retour à la liste</button></div>
      ${r.status === "published" ? `<p class="hint">Ce contenu est en ligne ou programmé. « Enregistrer comme brouillon » le retire du site.</p>` : ""}
    </form>`;
    const f = $("#ef");
    const apply = () => f.querySelectorAll("[data-k]").forEach((n) => { const k = n.dataset.k; n.hidden = !!k && !k.split(" ").includes(f.elements.kind.value); });
    f.elements.kind.onchange = apply; apply();
    f.querySelectorAll("[data-up]").forEach((i) => (i.onchange = async () => {
      if (!i.files[0]) return;
      try { note("Envoi du fichier…", true); f.elements[i.dataset.up].value = await upload(i.files[0], i.dataset.dir); note("Fichier envoyé. Pensez à enregistrer le contenu.", true); }
      catch (e) { note("Envoi impossible : " + e.message); }
    }));
    const go = async (publish) => {
      if (!f.reportValidity()) return;
      const v = Object.fromEntries(new FormData(f));
      const rec = { kind: v.kind, title: v.title.trim(), slug: nul(v.slug) || slugify(v.title) || "contenu-" + Date.now().toString(36), summary: nul(v.summary), body: nul(v.body), category_id: nul(v.category_id), cover_url: nul(v.cover_url), video_url: nul(v.video_url), file_url: nul(v.file_url), source_name: nul(v.source_name), source_url: nul(v.source_url), source_date: iso(v.source_date), event_date: iso(v.event_date), level: nul(v.level), domain: nul(v.domain), parent_id: nul(v.parent_id), position: parseInt(v.position, 10) || 0, featured: v.featured === "on", status: publish ? "published" : "draft", published_at: iso(v.published_at) };
      if (publish && !rec.published_at) rec.published_at = new Date().toISOString();
      if (publish && rec.kind === "news" && !rec.source_url) return note("Une actualité doit indiquer le lien de sa source originale.");
      if (publish && rec.kind === "event" && !rec.event_date) return note("Indiquez la date de l’événement.");
      if (rec.kind === "resource" && rec.file_url && rec.file_url !== r.file_url && !v.rights) return note("Confirmez que vous avez le droit de diffuser ce fichier.");
      if (!db) {
        rec.id = "local-" + Date.now().toString(36);
        rec.categories = null;
        rec.status = publish ? "published" : "draft";
        const posts = localPosts().filter((post) => post.id !== id);
        posts.unshift(rec);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(posts)); }
        catch (e) { return note("Publication trop volumineuse pour le navigateur. Utilisez une image plus petite ou Supabase."); }
        publish(el);
        note(publish ? "Publication enregistrée sur cet appareil." : "Brouillon enregistré sur cet appareil.", true);
        return;
      }
      const res = id ? await db.from("contents").update(rec).eq("id", id).select("id").single() : await db.from("contents").insert(rec).select("id").single();
      if (res.error) return note(res.error.code === "23505" ? "Cette adresse de page existe déjà : modifiez-la." : res.error.message);
      await editor(el, res.data.id);
      note(publish ? "Publié (ou programmé si la date est à venir)." : "Brouillon enregistré.", true);
    };
    $("#draft").onclick = () => go(false);
    $("#pub").onclick = () => go(true);
    $("#back").onclick = () => contents(el);
    if (id) $("#del").onclick = async () => {
      if (!confirm("Supprimer définitivement ce contenu (et les modules ou leçons qui lui sont rattachés) ?")) return;
      const d = await db.from("contents").delete().eq("id", id);
      if (d.error) return note(d.error.message);
      contents(el); note("Contenu supprimé.", true);
    };
  }

  async function proposals(el) {
    const { data, error } = await db.from("news_proposals").select("*").eq("status", "pending").order("published_at", { ascending: false }).limit(100);
    if (error) return note(error.message);
    el.innerHTML = `<h2>Propositions en attente</h2><p class="hint">Rien n’est publié automatiquement : créez un brouillon, relisez-le, puis publiez-le.</p>${data.length ? data.map((p) => `<article class="prop"><h3>${esc(p.title)}</h3><p class="hint">${esc(p.feed_name)} · ${esc(fmtDate(p.published_at))}</p><p>${esc(p.summary || "")}</p><p class="row"><a href="${esc(safeUrl(p.link))}" target="_blank" rel="noopener noreferrer">Ouvrir la source</a><button data-ok="${p.id}" class="primary">Créer un brouillon</button><button data-no="${p.id}">Rejeter</button></p></article>`).join("") : "<p>Aucune proposition en attente.</p>"}`;
    el.querySelectorAll("[data-no]").forEach((b) => (b.onclick = async () => { await db.from("news_proposals").update({ status: "rejected" }).eq("id", b.dataset.no); proposals(el); }));
    el.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = async () => {
      const p = data.find((x) => x.id === b.dataset.ok);
      const ins = await db.from("contents").insert({ kind: "news", title: p.title, slug: (slugify(p.title) || "actualite") + "-" + Date.now().toString(36), summary: p.summary, source_name: p.feed_name, source_url: p.link, source_date: p.published_at, cover_url: p.image_url, status: "draft" }).select("id").single();
      if (ins.error) return note(ins.error.message);
      await db.from("news_proposals").update({ status: "accepted" }).eq("id", p.id);
      editor(el, ins.data.id);
    }));
  }

  async function feeds(el) {
    const { data, error } = await db.from("feeds").select("*").order("name");
    if (error) return note(error.message);
    el.innerHTML = `<h2>Flux RSS</h2><p class="hint">Ajoutez uniquement des sources fiables dont la reprise des informations est autorisée.</p><form id="ff" class="row"><input name="name" placeholder="Nom de la source" required><input name="url" type="url" placeholder="https://…/rss" required><button class="primary">Ajouter</button></form>${data.length ? `<table>${data.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.url)}</td><td><button data-tg="${x.id}">${x.active ? "Désactiver" : "Activer"}</button> <button data-d="${x.id}">Supprimer</button></td></tr>`).join("")}</table>` : "<p>Aucun flux configuré.</p>"}`;
    $("#ff").onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); const r = await db.from("feeds").insert({ name: v.name.trim(), url: v.url.trim() }); if (r.error) note(r.error.message); else feeds(el); };
    el.querySelectorAll("[data-tg]").forEach((b) => (b.onclick = async () => { const x = data.find((y) => y.id === b.dataset.tg); await db.from("feeds").update({ active: !x.active }).eq("id", x.id); feeds(el); }));
    el.querySelectorAll("[data-d]").forEach((b) => (b.onclick = async () => { await db.from("feeds").delete().eq("id", b.dataset.d); feeds(el); }));
  }

  async function categories(el) {
    const { data, error } = await db.from("categories").select("*").order("name");
    if (error) return note(error.message);
    cats = data;
    el.innerHTML = `<h2>Catégories</h2><form id="cf" class="row"><input name="name" placeholder="Nouvelle catégorie" required><button class="primary">Ajouter</button></form>${data.length ? `<table>${data.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.slug)}</td><td><button data-d="${c.id}">Supprimer</button></td></tr>`).join("")}</table>` : "<p>Aucune catégorie.</p>"}`;
    $("#cf").onsubmit = async (e) => { e.preventDefault(); const name = new FormData(e.target).get("name").trim(); const r = await db.from("categories").insert({ name, slug: slugify(name) || "categorie-" + Date.now().toString(36) }); if (r.error) note(r.error.message); else categories(el); };
    el.querySelectorAll("[data-d]").forEach((b) => (b.onclick = async () => { if (confirm("Supprimer cette catégorie ? Les contenus resteront, sans catégorie.")) { await db.from("categories").delete().eq("id", b.dataset.d); categories(el); } }));
  }

  async function media(el) {
    const { data, error } = await db.from("media").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) return note(error.message);
    el.innerHTML = `<h2>Médiathèque</h2><p class="hint">Importez uniquement des fichiers que vous avez le droit de diffuser. Formats : images, PDF, ZIP, texte. 20 Mo maximum.</p><input type="file" id="mf"><div class="media">${data.length ? data.map((m) => `<figure>${(m.mime || "").startsWith("image/") ? `<img src="${esc(safeUrl(m.url))}" alt="" loading="lazy">` : `<span class="file">${esc((m.name.split(".").pop() || "").toUpperCase())}</span>`}<figcaption>${esc(m.name)}<br><button data-c="${m.id}">Copier le lien</button> <button data-x="${m.id}">Supprimer</button></figcaption></figure>`).join("") : "<p>Aucun fichier importé.</p>"}</div>`;
    $("#mf").onchange = async (e) => { if (!e.target.files[0]) return; try { await upload(e.target.files[0], "files"); await media(el); note("Fichier importé.", true); } catch (x) { note("Envoi impossible : " + x.message); } };
    el.querySelectorAll("[data-c]").forEach((b) => (b.onclick = async () => { const m = data.find((x) => x.id === b.dataset.c); try { await navigator.clipboard.writeText(m.url); note("Lien copié.", true); } catch (e) { note(m.url, true); } }));
    el.querySelectorAll("[data-x]").forEach((b) => (b.onclick = async () => {
      const m = data.find((x) => x.id === b.dataset.x);
      if (!confirm("Supprimer ce fichier ? Les contenus qui l’utilisent perdront ce lien.")) return;
      await db.storage.from("magazine").remove([m.path]);
      await db.from("media").delete().eq("id", m.id);
      media(el);
    }));
  }

  const VIEWS = { publish, dashboard, contents, proposals, feeds, categories, media };
  async function show(t) { try { note(""); await VIEWS[t]($("#view")); } catch (e) { note(e.message); } }

  (async function () {
    if (!db) {
      if (sessionStorage.getItem("elvismbanze-admin") === "connected") enter({ id: "local-admin", local: true });
      else login();
      return;
    }
    const s = await db.auth.getSession();
    if (s.data.session) enter(s.data.session.user); else login();
  })();
})();
