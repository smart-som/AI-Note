create extension if not exists pgcrypto;

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  source_type text not null check (source_type in ('manual', 'live_audio', 'audio_upload', 'meeting')),
  source_provider text not null check (source_provider in ('manual_entry', 'browser_mic', 'file_upload', 'zoom', 'google_meet', 'teams')),
  status text not null default 'draft' check (status in ('draft', 'uploaded', 'transcribing', 'transcribed', 'improving', 'ready', 'failed')),
  original_text text,
  improved_text text,
  accepted_version text not null default 'original' check (accepted_version in ('original', 'improved')),
  audio_path text,
  source_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
before update on public.notes
for each row
execute function public.set_updated_at();

alter table public.notes enable row level security;

create policy "Users can view their own notes"
on public.notes
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own notes"
on public.notes
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own notes"
on public.notes
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own notes"
on public.notes
for delete
to authenticated
using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'note-audio',
  'note-audio',
  false,
  52428800,
  array['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm']
)
on conflict (id) do nothing;

create policy "Users can upload note audio"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'note-audio'
  and auth.uid()::text = split_part(name, '/', 1)
);

create policy "Users can read note audio"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'note-audio'
  and auth.uid()::text = split_part(name, '/', 1)
);

create policy "Users can update note audio"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'note-audio'
  and auth.uid()::text = split_part(name, '/', 1)
)
with check (
  bucket_id = 'note-audio'
  and auth.uid()::text = split_part(name, '/', 1)
);

create policy "Users can delete note audio"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'note-audio'
  and auth.uid()::text = split_part(name, '/', 1)
);
