-- Run this in Supabase SQL Editor after creating your project.

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can read all profiles"
  on public.profiles for select
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Games (saved by user)
create table if not exists public.games (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  result text not null,
  pgn text,
  fen text,
  difficulty text,
  created_at timestamptz default now()
);

alter table public.games enable row level security;

create policy "Users can read own games"
  on public.games for select
  using (auth.uid() = user_id);

create policy "Users can insert own games"
  on public.games for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own games"
  on public.games for delete
  using (auth.uid() = user_id);

-- Friends (bidirectional)
create table if not exists public.friends (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  friend_id uuid references auth.users on delete cascade not null,
  status text default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz default now(),
  unique(user_id, friend_id)
);

alter table public.friends enable row level security;

create policy "Users can read own friends"
  on public.friends for select
  using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Users can insert own friend requests"
  on public.friends for insert
  with check (auth.uid() = user_id);

create policy "Users can update (accept) friend requests where they are friend_id"
  on public.friends for update
  using (auth.uid() = friend_id);

create policy "Users can delete own friend links"
  on public.friends for delete
  using (auth.uid() = user_id or auth.uid() = friend_id);

-- Trigger: create profile on signup (optional, if you prefer manual upsert in app)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
