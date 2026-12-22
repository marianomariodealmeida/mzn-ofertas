-- MZN TECH Ofertas — schema Supabase
-- Usuários (Auth), perfis, lista de desejos, histórico de ofertas acessadas,
-- alertas de preço, avaliações, cliques e recomendações.
create extension if not exists pg_trgm;

-- ofertas já existia no projeto (id uuid, preco_novo, link_original, imagem_url)
alter table public.ofertas add column if not exists comissao numeric(5,2);
alter table public.ofertas add column if not exists destaque boolean not null default false;
alter table public.ofertas add column if not exists ativa boolean not null default true;
alter table public.ofertas add column if not exists atualizado_em timestamptz not null default now();
create unique index if not exists ofertas_link_unico on public.ofertas (link_original);
create index if not exists ofertas_titulo_trgm on public.ofertas using gin (titulo gin_trgm_ops);
create index if not exists ofertas_categoria_idx on public.ofertas (categoria);
create index if not exists ofertas_loja_idx on public.ofertas (loja);

create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text,
  avatar_url text,
  criado_em timestamptz not null default now()
);

create table if not exists public.lista_desejos (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  oferta_id uuid not null references public.ofertas(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, oferta_id)
);

create table if not exists public.historico_acessos (
  id bigint generated always as identity primary key,
  usuario_id uuid references auth.users(id) on delete cascade,
  oferta_id uuid not null references public.ofertas(id) on delete cascade,
  acessado_em timestamptz not null default now()
);
create index if not exists historico_usuario_idx on public.historico_acessos (usuario_id, acessado_em desc);
create index if not exists historico_oferta_idx on public.historico_acessos (oferta_id);

create table if not exists public.alertas_preco (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  oferta_id uuid not null references public.ofertas(id) on delete cascade,
  preco_alvo numeric(12,2) not null,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, oferta_id)
);

create table if not exists public.avaliacoes (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  oferta_id uuid not null references public.ofertas(id) on delete cascade,
  nota int not null check (nota between 1 and 5),
  comentario text,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, oferta_id)
);

-- Perfil automático ao cadastrar
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome) values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Registrar clique/acesso (logado ou anônimo)
create or replace function public.registrar_acesso(p_oferta_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.historico_acessos (usuario_id, oferta_id) values (auth.uid(), p_oferta_id);
end $$;

-- Mais acessadas da semana
create or replace view public.ofertas_mais_acessadas as
select o.*, count(h.id) as acessos_semana
from public.ofertas o
left join public.historico_acessos h on h.oferta_id = o.id and h.acessado_em > now() - interval '7 days'
where o.ativa
group by o.id
order by acessos_semana desc, o.comissao desc nulls last;

-- Recomendações pelas categorias que o usuário mais acessa
create or replace function public.recomendadas_para_mim(limite int default 8)
returns setof public.ofertas language sql security definer set search_path = public as $$
  with cats as (
    select o.categoria, count(*) c
    from public.historico_acessos h join public.ofertas o on o.id = h.oferta_id
    where h.usuario_id = auth.uid()
    group by o.categoria order by c desc limit 3
  )
  select o.* from public.ofertas o
  where o.ativa and o.categoria in (select categoria from cats)
    and o.id not in (select oferta_id from public.lista_desejos where usuario_id = auth.uid())
  order by o.comissao desc nulls last
  limit limite;
$$;

alter table public.ofertas enable row level security;
alter table public.perfis enable row level security;
alter table public.lista_desejos enable row level security;
alter table public.historico_acessos enable row level security;
alter table public.alertas_preco enable row level security;
alter table public.avaliacoes enable row level security;

drop policy if exists "ofertas leitura publica" on public.ofertas;
create policy "ofertas leitura publica" on public.ofertas for select using (ativa);
drop policy if exists "perfil proprio" on public.perfis;
create policy "perfil proprio" on public.perfis for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "desejos proprios" on public.lista_desejos;
create policy "desejos proprios" on public.lista_desejos for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);
drop policy if exists "historico proprio" on public.historico_acessos;
create policy "historico proprio" on public.historico_acessos for select using (auth.uid() = usuario_id);
drop policy if exists "alertas proprios" on public.alertas_preco;
create policy "alertas proprios" on public.alertas_preco for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);
drop policy if exists "avaliacoes leitura" on public.avaliacoes;
create policy "avaliacoes leitura" on public.avaliacoes for select using (true);
drop policy if exists "avaliacoes proprias" on public.avaliacoes;
create policy "avaliacoes proprias" on public.avaliacoes for insert with check (auth.uid() = usuario_id);
drop policy if exists "avaliacoes editar" on public.avaliacoes;
create policy "avaliacoes editar" on public.avaliacoes for update using (auth.uid() = usuario_id);
drop policy if exists "avaliacoes apagar" on public.avaliacoes;
create policy "avaliacoes apagar" on public.avaliacoes for delete using (auth.uid() = usuario_id);

-- Realtime para a vitrine atualizar sem recarregar
alter publication supabase_realtime add table public.ofertas;

alter table public.cupons enable row level security;
alter table public.banners enable row level security;
alter table public.configuracoes enable row level security;
alter table public.alertas_desejos enable row level security;
drop policy if exists "cupons leitura" on public.cupons;
create policy "cupons leitura" on public.cupons for select using (true);
drop policy if exists "banners leitura" on public.banners;
create policy "banners leitura" on public.banners for select using (true);
drop policy if exists "config leitura" on public.configuracoes;
create policy "config leitura" on public.configuracoes for select using (true);
drop policy if exists "alertas categoria proprios" on public.alertas;
create policy "alertas categoria proprios" on public.alertas for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
