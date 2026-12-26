-- ELVIS MBANZE TECH MAGAZINE : schéma Supabase.
-- À exécuter une seule fois : Supabase > SQL Editor > New query > coller > Run.

-- 1. Administrateurs : seuls les comptes listés ici peuvent écrire.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 2. Catégories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- 3. Contenus : actualités, articles, tutoriels, formations (modules, leçons), vidéos,
--    innovations, ressources, événements, termes du glossaire.
create table public.contents (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('news','article','tutorial','course','module','lesson','video','innovation','resource','event','glossary')),
  title text not null,
  slug text not null unique,
  summary text,
  body text,
  category_id uuid references public.categories (id) on delete set null,
  parent_id uuid references public.contents (id) on delete cascade,
  position int not null default 0,
  cover_url text,
  video_url text,
  file_url text,
  source_name text,
  source_url text,
  source_date timestamptz,
  event_date timestamptz,
  level text,
  domain text,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create index contents_listing on public.contents (kind, status, published_at desc);
create index contents_parent on public.contents (parent_id, position);

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger contents_touch before update on public.contents
  for each row execute function public.touch_updated_at();

-- 4. Veille : flux RSS et propositions en attente de validation.
create table public.feeds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.news_proposals (
  id uuid primary key default gen_random_uuid(),
  feed_name text not null,
  title text not null,
  title_key text not null unique,   -- détection des doublons par titre
  link text not null unique,        -- détection des doublons par adresse
  summary text,
  image_url text,
  published_at timestamptz,         -- date de publication chez la source
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now()
);

-- 5. Médiathèque
create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  url text not null,
  name text not null,
  mime text,
  size bigint,
  created_at timestamptz not null default now()
);

-- 6. Sécurité : RLS activée partout.
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.contents enable row level security;
alter table public.feeds enable row level security;
alter table public.news_proposals enable row level security;
alter table public.media enable row level security;

create policy "admin lit sa ligne" on public.admins for select using (user_id = auth.uid());

create policy "public lit les categories" on public.categories for select using (true);
create policy "admin gere les categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

-- Le public ne voit que le contenu publié dont la date est passée (publication programmée comprise).
create policy "public lit le contenu publie" on public.contents for select
  using (status = 'published' and published_at <= now());
create policy "admin gere les contenus" on public.contents for all using (public.is_admin()) with check (public.is_admin());

create policy "admin gere les flux" on public.feeds for all using (public.is_admin()) with check (public.is_admin());
create policy "admin gere les propositions" on public.news_proposals for all using (public.is_admin()) with check (public.is_admin());
create policy "admin gere la mediatheque" on public.media for all using (public.is_admin()) with check (public.is_admin());

-- 7. Stockage des fichiers (images, PDF…) : lecture publique, écriture réservée à l'administrateur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('magazine', 'magazine', true, 20971520,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/zip','text/plain'])
on conflict (id) do nothing;

create policy "admin envoie des fichiers" on storage.objects for insert to authenticated
  with check (bucket_id = 'magazine' and public.is_admin());
create policy "admin modifie des fichiers" on storage.objects for update to authenticated
  using (bucket_id = 'magazine' and public.is_admin());
create policy "admin supprime des fichiers" on storage.objects for delete to authenticated
  using (bucket_id = 'magazine' and public.is_admin());

-- 8. Après avoir créé votre utilisateur (Authentication > Users > Add user), exécutez séparément :
-- insert into public.admins (user_id) select id from auth.users where email = 'VOTRE_ADRESSE_EMAIL';
