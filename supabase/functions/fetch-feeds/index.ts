// Veille technologique : lit les flux RSS actifs et range les articles trouvés dans « news_proposals » (statut pending).
// Rien n'est publié : chaque proposition attend la validation de l'administrateur.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { XMLParser } from "https://esm.sh/fast-xml-parser@4.4.1";

const text = (v: any): string => (v && typeof v === "object" ? String(v["#text"] ?? "") : String(v ?? ""));
const strip = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const keyOf = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 120);
const pickLink = (l: any): string => {
  const a = Array.isArray(l) ? l : [l];
  const alt = a.find((x) => x && typeof x === "object" && (!x["@_rel"] || x["@_rel"] === "alternate")) ?? a[0];
  return typeof alt === "object" ? String(alt?.["@_href"] ?? "") : String(alt ?? "");
};

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("Forbidden", { status: 403 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const { data: feeds } = await db.from("feeds").select("name,url").eq("active", true);
  let added = 0, duplicates = 0;
  const errors: string[] = [];

  for (const f of feeds ?? []) {
    try {
      const res = await fetch(f.url, { headers: { "user-agent": "ElvisMagazineVeille/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const doc = parser.parse(await res.text());
      const raw = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? [];
      for (const it of (Array.isArray(raw) ? raw : [raw]).slice(0, 30)) {
        const title = strip(text(it.title));
        const link = pickLink(it.link);
        if (!title || !/^https?:\/\//.test(link)) continue;
        const d = new Date(text(it.pubDate ?? it.published ?? it.updated));
        const image = it.enclosure?.["@_url"] ?? it["media:content"]?.["@_url"] ?? it["media:thumbnail"]?.["@_url"] ?? "";
        const { error } = await db.from("news_proposals").insert({
          feed_name: f.name, title, title_key: keyOf(title), link,
          summary: strip(text(it.description ?? it.summary ?? it["content:encoded"])).slice(0, 500) || null,
          image_url: /^https?:\/\//.test(image) ? image : null,
          published_at: isNaN(d.getTime()) ? null : d.toISOString(),
        });
        if (!error) added++; else if (error.code === "23505") duplicates++; else errors.push(`${f.name}: ${error.message}`);
      }
    } catch (e) { errors.push(`${f.name}: ${e instanceof Error ? e.message : e}`); }
  }
  return Response.json({ added, duplicates, errors });
});
