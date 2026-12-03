-- ════════════════════════════════════════════════════════════════
-- Sorli · Migració 7
--   · Comentaris en fil (respostes a qualsevol nivell)
--   · M'agrada a comentaris (+ notificació)
--   · "Novetats des de la teva última visita" per membre
--   · Banner editable per l'admin
-- ════════════════════════════════════════════════════════════════

-- ─── Fils de comentaris: es pot respondre a qualsevol comentari ─
-- Només exigim que la resposta sigui del mateix post i limitem la
-- profunditat a 20 (protecció contra cadenes absurdes).
create or replace function private.check_comment_parent()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_post  uuid;
  v_depth int;
begin
  if new.parent_id is null then return new; end if;

  select post_id into v_post from public.comments where id = new.parent_id;
  if v_post is distinct from new.post_id then
    raise exception 'La resposta ha de ser del mateix post' using errcode = '23514';
  end if;

  with recursive chain as (
    select id, parent_id, 1 as depth from public.comments where id = new.parent_id
    union all
    select c.id, c.parent_id, chain.depth + 1
    from public.comments c join chain on c.id = chain.parent_id
    where chain.depth < 25
  )
  select max(depth) into v_depth from chain;

  if v_depth >= 20 then
    raise exception 'El fil és massa llarg' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- ─── M'agrada a comentaris ──────────────────────────────────────
alter type public.notification_type add value if not exists 'comment_like';

create table public.comment_likes (
  comment_id  uuid not null references public.comments (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index comment_likes_user_idx on public.comment_likes (user_id);

create or replace function private.on_comment_like_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_author uuid;
  v_post   uuid;
begin
  select author_id, post_id into v_author, v_post from public.comments where id = new.comment_id;
  if not exists (
    select 1 from public.notifications
    where recipient_id = v_author and actor_id = new.user_id
      and type = 'comment_like' and comment_id = new.comment_id
  ) then
    perform private.notify(v_author, new.user_id, 'comment_like', v_post, new.comment_id);
  end if;
  return new;
end;
$$;
create trigger comment_likes_notify after insert on public.comment_likes
  for each row execute function private.on_comment_like_created();

revoke all on public.comment_likes from anon, authenticated;
grant select, insert, delete on public.comment_likes to authenticated;
revoke all on function private.on_comment_like_created() from public, anon, authenticated;

alter table public.comment_likes enable row level security;
create policy "Membres veuen m'agrades de comentaris" on public.comment_likes for select to authenticated
  using ((select private.is_active_member()));
create policy "Membre fa m'agrada a comentaris en nom propi" on public.comment_likes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "Membre desfà el seu m'agrada de comentari" on public.comment_likes for delete to authenticated
  using (user_id = (select auth.uid()));

-- ─── Novetats per membre ────────────────────────────────────────
-- viewer_state.feed_seen_at: última vegada que vas obrir l'inici.
-- author_seen: última vegada que vas obrir el perfil d'un membre.
create table public.viewer_state (
  viewer_id     uuid primary key references public.profiles (id) on delete cascade,
  feed_seen_at  timestamptz not null default now()
);

create table public.author_seen (
  viewer_id  uuid not null references public.profiles (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  seen_at    timestamptz not null default now(),
  primary key (viewer_id, author_id)
);
create index author_seen_author_idx on public.author_seen (author_id);

revoke all on public.viewer_state, public.author_seen from anon, authenticated;
grant select, insert, update on public.viewer_state, public.author_seen to authenticated;

alter table public.viewer_state enable row level security;
alter table public.author_seen  enable row level security;
create policy "El teu estat" on public.viewer_state for all to authenticated
  using (viewer_id = (select auth.uid())) with check (viewer_id = (select auth.uid()));
create policy "Els teus vistos" on public.author_seen for all to authenticated
  using (viewer_id = (select auth.uid())) with check (viewer_id = (select auth.uid()));

-- Publicacions noves de cada membre des de la teva última visita.
-- (La primera vegada, compten les dels últims 3 dies.)
create or replace function public.new_posts_by_member()
returns table (author_id uuid, new_count bigint)
language sql stable security invoker set search_path = '' as $$
  with me as (
    select coalesce(
      (select feed_seen_at from public.viewer_state where viewer_id = auth.uid()),
      now() - interval '3 days'
    ) as since
  )
  select p.author_id, count(*)
  from public.posts p
  cross join me
  left join public.author_seen s
    on s.viewer_id = auth.uid() and s.author_id = p.author_id
  where p.author_id <> auth.uid()
    and p.created_at > greatest(me.since, coalesce(s.seen_at, '-infinity'::timestamptz))
  group by p.author_id;
$$;

create or replace function public.mark_feed_seen()
returns void language sql security invoker set search_path = '' as $$
  insert into public.viewer_state (viewer_id, feed_seen_at) values (auth.uid(), now())
  on conflict (viewer_id) do update set feed_seen_at = excluded.feed_seen_at;
$$;

create or replace function public.mark_author_seen(p_author uuid)
returns void language sql security invoker set search_path = '' as $$
  insert into public.author_seen (viewer_id, author_id, seen_at) values (auth.uid(), p_author, now())
  on conflict (viewer_id, author_id) do update set seen_at = excluded.seen_at;
$$;

revoke all on function public.new_posts_by_member() from public, anon;
revoke all on function public.mark_feed_seen() from public, anon;
revoke all on function public.mark_author_seen(uuid) from public, anon;
grant execute on function public.new_posts_by_member() to authenticated;
grant execute on function public.mark_feed_seen() to authenticated;
grant execute on function public.mark_author_seen(uuid) to authenticated;

-- ─── Banner (una sola fila, editable per l'admin) ───────────────
create table public.site_banner (
  id                smallint primary key default 1 check (id = 1),
  image_path        text,
  link_url          text check (link_url is null or private.is_http_url(link_url)),
  alt_text          text check (char_length(alt_text) <= 200),
  interval_minutes  integer not null default 5 check (interval_minutes between 1 and 1440),
  active            boolean not null default false,
  updated_by        uuid references public.profiles (id) on delete set null,
  updated_at        timestamptz not null default now()
);
insert into public.site_banner (id) values (1);

create trigger site_banner_set_updated_at before update on public.site_banner
  for each row execute function public.set_updated_at();

revoke all on public.site_banner from anon, authenticated;
grant select on public.site_banner to authenticated;
grant update (image_path, link_url, alt_text, interval_minutes, active, updated_by)
  on public.site_banner to authenticated;

alter table public.site_banner enable row level security;
create policy "Membres veuen el banner" on public.site_banner for select to authenticated
  using ((select private.is_active_member()));
create policy "Admin edita el banner" on public.site_banner for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
