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
    el.innerHTML = `<div class="composer-head"><div><p class="eyebrow">Centre de publication</p><h2>Créer une publication</h2></div><button type="button" id="advanced">Éditeur avancé</button></div>
      <div class="composer-layout">
        <form id="composer" class="composer">
          <div class="format-tabs" role="group" aria-label="Type de publication">
            <button type="button" class="format-tab on" data-kind="article"><b>Photo</b><span>Image</span></button>
            <button type="button" class="format-tab" data-kind="video"><b>Vidéo</b><span>YouTube / lien</span></button>
            <button type="button" class="format-tab" data-kind="tutorial"><b>Tutoriel</b><span>Pas à pas</span></button>
            <button type="button" class="format-tab" data-kind="course"><b>Formation</b><span>Programme</span></button>
            <button type="button" class="format-tab" data-kind="news"><b>Actualité</b><span>Information</span></button>
            <button type="button" class="format-tab" data-kind="event"><b>Événement</b><span>En ligne</span></button>
            <button type="button" class="format-tab" data-kind="resource"><b>Ressource</b><span>PDF / fichier</span></button>
          </div>
          <input type="hidden" name="kind" value="article">
          <label>Titre de la publication<input name="title" required maxlength="160" placeholder="À propos de quoi voulez-vous parler ?"></label>
          <label>Description<textarea name="summary" rows="4" placeholder="Écrivez un résumé, une légende ou les informations principales..."></textarea></label>
          <label>Contenu complet<textarea name="body" rows="8" placeholder="Ajoutez les détails, les étapes, les liens utiles..."></textarea></label>
          <div class="cover-composer"><div class="cover-label"><b>Image de couverture</b><small>Ajoutez une image attrayante pour représenter la publication</small></div><div id="cover-drop" class="cover-drop"><span>Choisir une couverture</span><small>PNG, JPG ou WebP — 4 Mo maximum</small><input type="file" accept="image/png,image/jpeg,image/webp" id="composer-image"></div><button type="button" id="paste-image">Utiliser une URL d’image</button></div>
          <input type="hidden" name="cover_url">
          <label id="video-field" hidden>Lien vidéo YouTube ou Vimeo<input name="video_url" type="url" placeholder="https://www.youtube.com/watch?v=..."></label>
          <label id="source-field" hidden>Source ou organisateur<input name="source_name" placeholder="Nom de la source ou organisateur"></label>
          <label id="source-link-field" hidden>Lien officiel ou lien de la source<input name="source_url" type="url" placeholder="https://..."></label>
          <label id="event-field" hidden>Date et heure de l'événement en ligne<input name="event_date" type="datetime-local"></label>
          <label id="resource-field" hidden>Ressource téléchargeable ou lien externe<input name="file_url" type="url" placeholder="https://.../document.pdf"><div class="file-import"><input type="file" id="composer-file" accept=".pdf,.doc,.docx,.zip,.txt,.mp3,.m4a,.wav"><button type="button" id="import-file">Importer un fichier</button><span id="file-name">PDF, DOC, ZIP, audio ou document</span></div></label>
          <label id="video-upload-field" hidden>Importer une vidéo depuis cet appareil<input type="file" id="composer-video" accept="video/mp4,video/webm,video/ogg"><div class="video-actions"><button type="button" id="compress-video">Compresser la vidéo</button><span id="video-name">MP4, WebM ou OGG</span></div></label>
          <div class="schedule-row"><label>Publication<input name="published_at" type="datetime-local"></label><label class="chk"><input type="checkbox" name="featured"> Mettre à la une</label></div>
          <div class="composer-actions"><button type="button" id="draft" class="secondary">Enregistrer un brouillon</button><button type="submit" class="primary" id="publish-now">Publier maintenant</button></div>
        </form>
        <aside class="post-preview"><div class="preview-head"><span class="avatar">EM</span><div><b>Elvis MBANZE</b><small>Publication</small></div></div><div id="preview-image" class="preview-image">Aperçu de l'image</div><h3 id="preview-title">Titre de votre publication</h3><p id="preview-summary">Votre description apparaîtra ici.</p><div class="preview-actions"><span>Voir la vidéo</span><span>Lire la suite</span></div></aside>
      </div>`;

    const f = $("#composer");
    const applyKind = (kind) => {
      f.elements.kind.value = kind;
      $("#video-field").hidden = !["video", "article", "tutorial", "course"].includes(kind);
      $("#source-field").hidden = !["news", "event", "article", "innovation", "resource"].includes(kind);
      $("#source-link-field").hidden = !["news", "event", "article", "innovation", "resource"].includes(kind);
      $("#event-field").hidden = kind !== "event";
      $("#resource-field").hidden = kind !== "resource";
      $("#video-upload-field").hidden = kind !== "video";
    };
    el.querySelectorAll(".format-tab").forEach((b) => (b.onclick = () => { el.querySelectorAll(".format-tab").forEach((x) => x.classList.remove("on")); b.classList.add("on"); applyKind(b.dataset.kind); }));
    $("#advanced").onclick = () => editor(el);

    const preview = () => { $("#preview-title").textContent = f.elements.title.value || "Titre de votre publication"; $("#preview-summary").textContent = f.elements.summary.value || "Votre description apparaîtra ici."; };
    f.elements.title.oninput = f.elements.summary.oninput = preview;
    $("#cover-drop").onclick = () => $("#composer-image").click();
    $("#paste-image").onclick = () => { const u = prompt("Collez l’adresse publique de l’image :"); if (u && safeUrl(u)) { f.elements.cover_url.value = u; $("#preview-image").innerHTML = `<img src="${esc(safeUrl(u))}" alt="">`; } else if (u) note("Adresse d’image invalide."); };
    $("#composer-image").onchange = async (e) => { if (!e.target.files[0]) return; try { note("Import de l’image…", true); const u = await upload(e.target.files[0], "images"); f.elements.cover_url.value = u; $("#preview-image").innerHTML = `<img src="${esc(safeUrl(u))}" alt="">`; $("#cover-drop").innerHTML = `<img src="${esc(safeUrl(u))}" alt="" style="width:100%;height:7.5rem;object-fit:cover;border-radius:6px">`; note("Image prête à publier.", true); } catch (x) { note("Import impossible : " + x.message); } };
    $("#import-file").onclick = () => $("#composer-file").click();
    $("#composer-file").onchange = async (e) => { if (!e.target.files[0]) return; const file = e.target.files[0]; try { note("Import du fichier…", true); const u = await upload(file, "files"); f.elements.file_url.value = u; $("#file-name").textContent = file.name + " — prêt"; note("Fichier prêt à publier.", true); } catch (x) { note("Import impossible : " + x.message); } };
    let selectedVideo = null;
    $("#composer-video").onchange = async (e) => { if (!e.target.files[0]) return; selectedVideo = e.target.files[0]; $("#video-name").textContent = selectedVideo.name + " — " + Math.max(1, Math.round(selectedVideo.size / 1024 / 1024)) + " Mo"; $("#compress-video").hidden = selectedVideo.size <= 20 * 1024 * 1024; };
    $("#compress-video").onclick = async () => { if (!selectedVideo) return note("Choisissez d’abord une vidéo."); try { const file = await compressVideo(selectedVideo); selectedVideo = file; $("#video-name").textContent = file.name + " — " + Math.max(1, Math.round(file.size / 1024 / 1024)) + " Mo"; note("Vidéo compressée.", true); } catch (x) { note("Compression impossible : " + x.message); } };
    const importVideo = async () => { if (!selectedVideo) return note("Choisissez une vidéo."); try { note("Import de la vidéo…", true); const u = await upload(selectedVideo, "videos"); f.elements.video_url.value = u; $("#video-name").textContent = selectedVideo.name + " — prêt"; $("#preview-image").innerHTML = `<video src="${esc(safeUrl(u))}" controls></video>`; note("Vidéo prête à publier.", true); } catch (x) { note("Import impossible : " + x.message); } };
    $("#video-upload-field").addEventListener("change", () => { if (selectedVideo && selectedVideo.size <= 20 * 1024 * 1024) importVideo(); });

    const save = async (draft) => {
      if (!f.reportValidity()) return;
      const v = Object.fromEntries(new FormData(f));
      const publishedAt = nul(v.published_at) || (draft ? null : new Date().toISOString());
      if (!v.cover_url) return note("Ajoutez une image de couverture avant de publier.");
      if (v.kind === "news" && !v.source_url) return note("Ajoutez le lien officiel de l’actualité.");
      if (v.kind === "event" && !v.event_date) return note("Ajoutez la date et l’heure de l’événement en ligne.");
      const rec = { kind: v.kind, title: v.title.trim(), slug: slugify(v.title) || "publication-" + Date.now().toString(36), summary: nul(v.summary), body: nul(v.body), cover_url: nul(v.cover_url), video_url: nul(v.video_url), file_url: nul(v.file_url), source_name: nul(v.source_name), source_url: nul(v.source_url), event_date: iso(v.event_date), featured: v.featured === "on", status: draft ? "draft" : "published", published_at: publishedAt };

      if (!db) {
        rec.id = "local-" + Date.now().toString(36);
        rec.categories = null;
        const posts = localPosts().filter((post) => post.status !== "__deleted__");
        posts.unshift(rec);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(posts)); }
        catch (x) { return note("Publication trop volumineuse pour le navigateur. Importez une image plus petite."); }
        publish(el);
        return note(draft ? "Brouillon enregistré sur cet appareil." : "Publication enregistrée et visible sur cet appareil.", true);
      }
      if (!draft && !rec.published_at) rec.published_at = new Date().toISOString();
      if (draft) rec.status = "draft";
      const res = await db.from("contents").insert(rec).select("id").single();
      if (res.error) return note(res.error.code === "23505" ? "Une publication porte déjà ce titre. Modifiez le titre." : res.error.message);
      publish(el); note(draft ? "Brouillon enregistré." : "Publication envoyée.", true);
    };
    $("#draft").onclick = () => save(true);
    f.onsubmit = (e) => { e.preventDefault(); save(false); };
  }

  async function compressVideo(file) {
    if (!window.FFmpegWASM) throw new Error("Le moteur de compression n’est pas disponible. Utilisez YouTube ou Vimeo.");
    const { FFmpeg } = window.FFmpegWASM;
    const ffmpeg = new FFmpeg();
    ffmpeg.on("log", () => {});
    await ffmpeg.load({
      coreURL: "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.js",
      wasmURL: "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.wasm"
    });
    const input = "source." + (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "source.mp4";
    await ffmpeg.writeFile(input, await file.arrayBuffer());
    await ffmpeg.exec(["-i", input, "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "28", "-preset", "veryfast", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "compressed.mp4"]);
    const data = await ffmpeg.readFile("compressed.mp4");
    const blob = new Blob([data], { type: "video/mp4" });
    if (blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + "-compact.mp4", { type: "video/mp4" });
  }

  async function upload(file, folder) {
    if (!db) {
      if (file.size > 8 * 1024 * 1024) throw new Error("Le fichier local est limité à 8 Mo.");
      if (!/^image\//.test(file.type) && folder === "images") throw new Error("Choisissez une image valide.");
      if (/^video\//.test(file.type) && file.size > 8 * 1024 * 1024) throw new Error("La vidéo locale est limitée à 8 Mo.");
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("Impossible de lire le fichier."));
        reader.readAsDataURL(file);
      });
    }
    if (file.size > 20 * 1024 * 1024) throw new Error("Limite Supabase : 20 Mo par fichier. Pour une grosse vidéo, utilisez YouTube ou Vimeo.");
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
    if (!db) {
      const posts = localPosts();
      const published = posts.filter((r) => r.status === "published");
      const draft = posts.filter((r) => r.status === "draft");
      const scheduled = published.filter((r) => r.published_at && new Date(r.published_at) > new Date()).length;
      el.innerHTML = `<h2>Tableau de bord</h2><div class="stats"><div><b>${published.length}</b>Publiés</div><div><b>${scheduled}</b>Programmés</div><div><b>${draft.length}</b>Brouillons</div><div><b>0</b>Propositions</div></div><h3>Publiés par type</h3>${published.length ? `<table>${published.map((r) => `<tr><td>${esc(KINDS[r.kind]?.label || r.kind)}</td><td>${esc(r.title)}</td></tr>`).join("")}</table>` : "<p>Aucune publication enregistrée pour le moment.</p>"}`;
      return;
    }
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
    if (!db) {
      let data = localPosts();
      if (f.kind) data = data.filter((r) => r.kind === f.kind);
      if (f.status) data = data.filter((r) => r.status === f.status);
      const st = (r) => r.status === "draft" ? "Brouillon" : new Date(r.published_at) > new Date() ? "Programmé le " + fmtDate(r.published_at, true) : "Publié";
      el.innerHTML = `<h2>Contenus</h2><div class="row"><select id="fk">${opt(KOPT, f.kind, "Tous les types")}</select><select id="fs">${opt([["draft", "Brouillons"], ["published", "Publiés et programmés"]], f.status, "Tous les états")}</select><button id="new" class="primary">Nouvelle publication</button></div>${data.length ? `<table>${data.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(KINDS[r.kind]?.label || r.kind)}</td><td>${esc(st(r))}</td><td><button data-id="${esc(r.id)}">Modifier</button></td></tr>`).join("")}</table>` : "<p>Aucune publication pour ces critères.</p>"}`;
      $("#fk").onchange = $("#fs").onchange = () => contents(el, { kind: $("#fk").value, status: $("#fs").value });
      $("#new").onclick = () => publish(el);
      el.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { const r = localPosts().find((x) => x.id === b.dataset.id); if (r) editor(el, r.id); }));
      return;
    }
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
    if (id) {
      if (!db) r = localPosts().find((post) => post.id === id) || r;
      else { const x = await db.from("contents").select("*").eq("id", id).single(); if (x.error) return note(x.error.message); r = x.data; }
    }
    const par = !db ? [] : (await db.from("contents").select("id,title,kind").in("kind", ["course", "module", "tutorial"]).neq("id", id || "00000000-0000-0000-0000-000000000000").order("title")).data || [];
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
