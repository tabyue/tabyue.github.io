-- ============================================================
-- 具身智能知识门户 · 访问统计（Supabase SQL Editor 里整段跑一次）
--
-- 权限模型：
--   anon         只能 INSERT 一条受字段约束的 PV，不能 SELECT / UPDATE / DELETE
--   authenticated+管理员（stats_admins 里的 uid）  只能通过 4 个 RPC 读聚合结果
--   前端只放 anon public key；读权限由 RLS 在数据库层挡住，不靠前端藏数据
--
-- 跑完之后：
--   1. Authentication → Users → Add user，建一个只有你知道的邮箱+密码（勾 Auto Confirm User）
--   2. 再跑本文件最后那句 insert，把该邮箱的 uid 加进 stats_admins
--   3. 把 Project URL 和 anon public key 填进 analytics-config.js
-- ============================================================

create table if not exists public.stats_admins (
  uid uuid primary key references auth.users(id) on delete cascade
);
alter table public.stats_admins enable row level security;
-- 故意不建任何 policy：这张表只有 SQL Editor / security definer 函数能碰

create table if not exists public.pageviews (
  id      bigint generated always as identity primary key,
  ts      timestamptz not null default now(),
  d       date not null,                       -- Asia/Shanghai 自然日，按日聚合用
  path    text not null,                       -- 规范化路由，如 /learn/vla-models/3
  sec     text not null,                       -- 一级板块
  module  text,                               -- learn 模块 id
  chapter int,                                -- 章节号，1-based
  vid     text not null,                       -- 匿名访客 id（localStorage UUID）
  sid     text not null,                       -- 会话 id（sessionStorage，30 分钟切分）
  ref     text,                               -- 来源域名，不含 path/query
  dur     int                                 -- 该页停留毫秒，仅由 stats_leave 回填
);
create index if not exists pageviews_ts_idx  on public.pageviews (ts);
create index if not exists pageviews_d_idx   on public.pageviews (d);
create index if not exists pageviews_sec_idx on public.pageviews (sec);
alter table public.pageviews enable row level security;

-- 管理员判定：security definer 绕过 stats_admins 自身的 RLS，避免子查询被自己的策略挡住
create or replace function public.is_stats_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.stats_admins where uid = auth.uid());
$$;

drop policy if exists "anon_insert_pv_only" on public.pageviews;
create policy "anon_insert_pv_only" on public.pageviews
for insert to anon with check (
  ts between now() - interval '2 minutes' and now() + interval '2 minutes'
  and length(path) between 1 and 200
  and sec in ('home','learn','papers','opensource','models','datasets',
              'hardware','news','jobs','glossary','daily-english')
  and length(vid) between 8 and 64 and vid ~ '^[A-Za-z0-9-]+$'
  and length(sid) between 8 and 64 and sid ~ '^[A-Za-z0-9-]+$'
  and (module is null or length(module) <= 80)
  and (chapter is null or chapter between 1 and 999)
  and (ref is null or length(ref) <= 120)
  and dur is null                            -- 停留时长不许客户端直接写
);

drop policy if exists "admin_select_pv" on public.pageviews;
create policy "admin_select_pv" on public.pageviews
for select to authenticated using (public.is_stats_admin());
-- 没有任何 update / delete policy：anon 与管理员都不能直接改原始记录

-- 汇总：PV / UV / 会话数 / 覆盖页面数 / 平均停留
create or replace function public.stats_summary(p_from timestamptz, p_to timestamptz)
returns table(pv bigint, uv bigint, sessions bigint, pages bigint, avg_dur numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_stats_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
  select count(*)::bigint, count(distinct v.vid)::bigint, count(distinct v.sid)::bigint,
         count(distinct v.path)::bigint,
         coalesce(avg(v.dur) filter (where v.dur between 0 and 600000), 0)::numeric
  from public.pageviews v
  where (p_from is null or v.ts >= p_from) and (p_to is null or v.ts < p_to);
end $$;

-- 页面明细：p_level = section | module | path，逐级下钻
--   section → 11 个板块
--   module  → learn 下 32 个模块（p_parent = 'learn'）
--   path    → 具体路径；p_scope = section 时按板块过滤，= module 时按模块过滤
create or replace function public.stats_by_page(
  p_from timestamptz, p_to timestamptz, p_level text, p_parent text, p_scope text
)
returns table(key text, pv bigint, uv bigint, avg_dur numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_stats_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  p_level := coalesce(p_level, 'section');
  p_scope := coalesce(p_scope, 'section');
  return query
  select x.k, count(*)::bigint, count(distinct x.vid)::bigint,
         coalesce(avg(x.dur) filter (where x.dur between 0 and 600000), 0)::numeric
  from (
    select case p_level
             when 'path'   then v.path
             when 'module' then coalesce(v.module, '')
             else v.sec
           end as k,
           v.vid, v.dur
    from public.pageviews v
    where (p_from is null or v.ts >= p_from)
      and (p_to is null or v.ts < p_to)
      and (p_level <> 'module' or v.sec = coalesce(p_parent, 'learn'))
      and (p_level <> 'path' or p_scope <> 'section' or v.sec = p_parent)
      and (p_level <> 'path' or p_scope <> 'module'
           or (v.sec = 'learn' and coalesce(v.module,'') = coalesce(p_parent,'')))
  ) x
  group by x.k order by count(*) desc, x.k;
end $$;

-- 近 N 天趋势（按上海自然日）
create or replace function public.stats_daily(p_days int)
returns table(d text, pv bigint, uv bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_stats_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
  select to_char(v.d, 'YYYY-MM-DD'), count(*)::bigint, count(distinct v.vid)::bigint
  from public.pageviews v
  where v.d >= ((now() at time zone 'Asia/Shanghai')::date
                - (least(greatest(coalesce(p_days, 30), 1), 365) - 1))
  group by v.d order by v.d;
end $$;

-- 离开页面时回填停留：只能改「自己 vid + 自己那条 id」，且只填一次
create or replace function public.stats_leave(p_id bigint, p_vid text, p_dur int)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_id is null or p_vid is null or p_dur is null or p_dur < 0 or p_dur > 600000 then return; end if;
  update public.pageviews set dur = p_dur
  where id = p_id and vid = p_vid and dur is null;
end $$;

revoke all on function public.is_stats_admin() from public;
revoke all on function public.stats_summary(timestamptz, timestamptz) from public;
revoke all on function public.stats_by_page(timestamptz, timestamptz, text, text, text) from public;
revoke all on function public.stats_daily(int) from public;
revoke all on function public.stats_leave(bigint, text, int) from public;

grant execute on function public.is_stats_admin() to anon, authenticated;
grant execute on function public.stats_summary(timestamptz, timestamptz) to authenticated;
grant execute on function public.stats_by_page(timestamptz, timestamptz, text, text, text) to authenticated;
grant execute on function public.stats_daily(int) to authenticated;
grant execute on function public.stats_leave(bigint, text, int) to anon, authenticated;

-- ★ 最后一步：在 Authentication 里建好管理员账号后，改成那个邮箱再单独跑这一句
-- insert into public.stats_admins(uid)
-- select id from auth.users where email = 'your-admin@example.com'
-- on conflict (uid) do nothing;
