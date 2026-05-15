
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Threads
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index threads_user_idx on public.threads (user_id, updated_at desc);
alter table public.threads enable row level security;
create policy "Users view own threads" on public.threads for select using (auth.uid() = user_id);
create policy "Users insert own threads" on public.threads for insert with check (auth.uid() = user_id);
create policy "Users update own threads" on public.threads for update using (auth.uid() = user_id);
create policy "Users delete own threads" on public.threads for delete using (auth.uid() = user_id);

-- Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  parts jsonb not null,
  created_at timestamptz not null default now()
);
create index messages_thread_idx on public.messages (thread_id, created_at);
alter table public.messages enable row level security;
create policy "Users view own messages" on public.messages for select using (auth.uid() = user_id);
create policy "Users insert own messages" on public.messages for insert with check (auth.uid() = user_id);
create policy "Users delete own messages" on public.messages for delete using (auth.uid() = user_id);

-- Links
create table public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  thread_id uuid references public.threads(id) on delete set null,
  url text not null,
  title text,
  description text,
  platform text not null default 'web',
  tags text[] not null default '{}',
  notes text,
  summary text,
  created_at timestamptz not null default now()
);
create index links_user_idx on public.links (user_id, created_at desc);
create index links_user_tags_idx on public.links using gin (tags);
create index links_user_platform_idx on public.links (user_id, platform);
alter table public.links enable row level security;
create policy "Users view own links" on public.links for select using (auth.uid() = user_id);
create policy "Users insert own links" on public.links for insert with check (auth.uid() = user_id);
create policy "Users update own links" on public.links for update using (auth.uid() = user_id);
create policy "Users delete own links" on public.links for delete using (auth.uid() = user_id);
