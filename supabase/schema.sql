-- 장학모아 데이터베이스 구조
-- Supabase > SQL Editor 에 이 파일 전체를 붙여넣고 [Run] 을 누르세요.

create extension if not exists pgcrypto;

-- 장학금 (수집기가 씀, 누구나 읽음)
create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  title text not null,
  org text not null default '',
  category text not null check (category in ('교내','국가','지역','분야')),
  tags text[] not null default '{}',
  amount_text text not null default '',
  amount_won bigint,
  deadline date,
  select_count int,
  docs text[] not null default '{}',
  docs_load text check (docs_load in ('low','mid','high')),
  stackable boolean,
  conditions jsonb not null default '{}',
  uncertain text[] not null default '{}',
  how_to_apply text not null default '',
  poster_url text,
  source_url text not null default '',
  source_name text not null default '',
  first_seen_at timestamptz not null default now()
);

-- 수집 기록 (출처별 성공/실패)
create table if not exists public.collect_runs (
  id bigint generated always as identity primary key,
  source text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  ok boolean not null,
  count int not null default 0,
  error text
);

-- 사용자별 데이터 (본인만)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'
);
create table if not exists public.weights (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'
);
create table if not exists public.likes (
  user_id uuid not null references auth.users on delete cascade,
  scholarship_id uuid not null references public.scholarships on delete cascade,
  primary key (user_id, scholarship_id)
);
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  scholarship_id uuid not null references public.scholarships on delete cascade,
  kind text not null check (kind in ('up','down')),
  reason text,
  created_at timestamptz not null default now()
);

-- 보안 규칙 (RLS)
alter table public.scholarships enable row level security;
alter table public.collect_runs enable row level security;
alter table public.profiles enable row level security;
alter table public.weights enable row level security;
alter table public.likes enable row level security;
alter table public.feedback enable row level security;

-- 누구나 읽기 (쓰기 정책 없음 → service role 키만 쓸 수 있음)
drop policy if exists "public read" on public.scholarships;
create policy "public read" on public.scholarships for select using (true);
drop policy if exists "public read" on public.collect_runs;
create policy "public read" on public.collect_runs for select using (true);

-- 본인만 읽고 쓰기
drop policy if exists "own rows" on public.profiles;
create policy "own rows" on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own rows" on public.weights;
create policy "own rows" on public.weights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own rows" on public.likes;
create policy "own rows" on public.likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own rows" on public.feedback;
create policy "own rows" on public.feedback for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
