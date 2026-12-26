/* Utilitaires partagés par le magazine et l'administration. */
(function (w) {
  const C = w.MAG_CONFIG && w.MAG_CONFIG.SUPABASE_URL && w.MAG_CONFIG.SUPABASE_ANON_KEY
    ? w.MAG_CONFIG
    : { SUPABASE_URL: "https://heeobazbzbxbenalnvyk.supabase.co", SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhlZW9iYXpiemJ4YmVuYWxudnlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzMTgwNzQsImV4cCI6MjExMzg5NDA3NH0.sgK8YUITYoTjWcokFhY5MzFXMIMU4n3Z8gonKSOTFL8" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safeUrl = (u) => { if (!u) return ""; const v = String(u).trim(); if (/^data:(?:image\/(?:png|jpeg|gif|webp)|video\/(?:mp4|webm|ogg)|audio\/(?:mpeg|mp4|ogg|wav)|application\/(?:pdf|zip)|text\/plain);base64,/i.test(v)) return v; try { const x = new URL(v); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } }; /* adresse http(s) ou image locale encodée */
  const fmtDate = (d, t) => (d ? new Date(d).toLocaleString("fr-FR", t ? { dateStyle: "long", timeStyle: "short" } : { dateStyle: "long" }) : "");
  const slugify = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

  const KINDS = {
    news: { label: "Actualité" }, article: { label: "Article" }, tutorial: { label: "Tutoriel" },
    course: { label: "Formation" }, module: { label: "Module" }, lesson: { label: "Leçon" },
    video: { label: "Vidéo" }, innovation: { label: "Innovation" }, resource: { label: "Ressource" },
    event: { label: "Événement" }, glossary: { label: "Terme du glossaire" }
  };

  /* Lien de vidéo -> adresse d'intégration (YouTube et Vimeo uniquement). */
  const embed = (u) => {
    try {
      const x = new URL(u), h = x.hostname.replace(/^www\./, "");
      const last = x.pathname.split("/").filter(Boolean).pop() || "";
      if (h === "youtu.be" && last) return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(last);
      if (h.endsWith("youtube.com")) { const id = x.searchParams.get("v") || last; return id ? "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) : ""; }
      if (h === "vimeo.com" && /^\d+$/.test(last)) return "https://player.vimeo.com/video/" + last;
    } catch (e) { /* lien invalide */ }
    return "";
  };

  /* Markdown minimal et sûr : tout le texte est échappé avant la mise en forme. */
  const md = (src) => {
    const inline = (t) => esc(t)
      .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");
    const text = (t) => t.split(/\n{2,}/).map((b) => {
      b = b.trim();
      if (!b) return "";
      const f = b.match(/^!\[([^\]]*)\]\((https?:[^)\s]+)\)$/);
      if (f) return `<figure><img src="${esc(f[2])}" alt="${esc(f[1])}" loading="lazy">${f[1] ? `<figcaption>${esc(f[1])}</figcaption>` : ""}</figure>`;
      const h = b.match(/^(#{1,4})\s+(.+)$/);
      if (h) { const n = h[1].length + 1; return `<h${n}>${inline(h[2])}</h${n}>`; }
      const L = b.split("\n");
      if (L.every((l) => /^[-*]\s+/.test(l))) return "<ul>" + L.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`).join("") + "</ul>";
      if (L.every((l) => /^\d+\.\s+/.test(l))) return "<ol>" + L.map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ""))}</li>`).join("") + "</ol>";
      if (L.every((l) => /^>\s?/.test(l))) return `<blockquote>${inline(L.map((l) => l.replace(/^>\s?/, "")).join(" "))}</blockquote>`;
      return `<p>${L.map(inline).join("<br>")}</p>`;
    }).join("");
    const parts = String(src || "").replace(/\r/g, "").split(/^```[^\n]*\n([\s\S]*?)^```[ \t]*$/m);
    return parts.map((p, i) => (i % 2 ? `<pre><code>${esc(p)}</code></pre>` : text(p))).join("");
  };

  const configured = Boolean(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const db = configured && w.supabase ? w.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
  w.MAG = { esc, safeUrl, fmtDate, slugify, KINDS, embed, md, configured, db };
})(window);
