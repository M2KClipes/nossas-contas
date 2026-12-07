-- Cada registro é um documento: caminho ("quadros/x/meses/2027-01") + conteúdo em JSON.
create table public.membros(id uuid primary key references auth.users on delete cascade);
create table public.dados(caminho text primary key, valor jsonb not null check(jsonb_typeof(valor)='object'), alterado timestamptz not null default now());
alter table public.membros enable row level security;
alter table public.dados enable row level security;
revoke all on public.membros, public.dados from anon, authenticated;
grant select on public.membros to authenticated;
grant select, insert, update, delete on public.dados to authenticated;
create policy "ver a si mesmo" on public.membros for select to authenticated using (id=(select auth.uid()));
-- ter login não basta: só quem está em "membros" vê ou muda as contas
create policy "só o casal" on public.dados for all to authenticated
  using (exists(select 1 from public.membros where id=(select auth.uid())))
  with check (exists(select 1 from public.membros where id=(select auth.uid())));
-- junta no servidor, para os dois celulares marcarem ao mesmo tempo sem um apagar o outro
create function public.juntar(c text, p jsonb) returns void language plpgsql set search_path='' as $$
begin
  update public.dados set alterado=now(), valor=valor||p||case when p?'marcados'
    then jsonb_build_object('marcados',coalesce(valor->'marcados','{}')||(p->'marcados')) else '{}' end where caminho=c;
  if not found then raise exception 'registro não encontrado'; end if;
end $$;
revoke execute on function public.juntar from public, anon;
grant execute on function public.juntar to authenticated;
alter publication supabase_realtime add table public.dados;
