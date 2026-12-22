-- MZN SADS (MZN Sistems ADS) — rede de anúncios própria
create table if not exists public.ads_projetos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  dominio text,
  slug text not null unique,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.ads_campanhas (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ads_projetos(id) on delete cascade,
  nome text not null,
  cliente text,
  tipo text not null default 'ofertas' check (tipo in ('ofertas','personalizado')),
  titulo text,
  imagem_url text,
  link_destino text,
  termo_busca text,
  tamanhos text[] not null default array['728x90','300x250','320x50','160x600','970x250'],
  ativo boolean not null default true,
  inicio date,
  fim date,
  peso int not null default 1,
  criado_em timestamptz not null default now()
);
create table if not exists public.ads_eventos (
  id bigint generated always as identity primary key,
  projeto_id uuid references public.ads_projetos(id) on delete set null,
  campanha_id uuid references public.ads_campanhas(id) on delete set null,
  oferta_titulo text,
  tipo text not null check (tipo in ('impressao','clique')),
  pagina text,
  criado_em timestamptz not null default now()
);
alter table public.ads_projetos enable row level security;
alter table public.ads_campanhas enable row level security;
alter table public.ads_eventos enable row level security;

drop policy if exists ads_projetos_leitura on public.ads_projetos;
create policy ads_projetos_leitura on public.ads_projetos for select using (ativo);
drop policy if exists ads_campanhas_leitura on public.ads_campanhas;
create policy ads_campanhas_leitura on public.ads_campanhas for select using (ativo and (inicio is null or inicio <= current_date) and (fim is null or fim >= current_date));
drop policy if exists ads_eventos_insercao on public.ads_eventos;
create policy ads_eventos_insercao on public.ads_eventos for insert with check (true);

drop policy if exists ads_projetos_admin on public.ads_projetos;
create policy ads_projetos_admin on public.ads_projetos for all to authenticated
  using ((auth.jwt() ->> 'email') = 'mariano.mariodealmeida@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'mariano.mariodealmeida@gmail.com');
drop policy if exists ads_campanhas_admin on public.ads_campanhas;
create policy ads_campanhas_admin on public.ads_campanhas for all to authenticated
  using ((auth.jwt() ->> 'email') = 'mariano.mariodealmeida@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'mariano.mariodealmeida@gmail.com');
drop policy if exists ads_eventos_admin on public.ads_eventos;
create policy ads_eventos_admin on public.ads_eventos for select to authenticated
  using ((auth.jwt() ->> 'email') = 'mariano.mariodealmeida@gmail.com');

insert into public.ads_projetos (nome, dominio, slug) values
  ('ChromeAgenda', 'marianomariodealmeida.github.io/Agendamento-de-Chromes', 'chromeagenda')
on conflict (slug) do nothing;
insert into public.ads_campanhas (projeto_id, nome, cliente, tipo)
select id, 'Ofertas MZN TECH (padrão)', 'MZN TECH Ofertas', 'ofertas'
from public.ads_projetos where slug = 'chromeagenda'
and not exists (select 1 from public.ads_campanhas c join public.ads_projetos p on p.id = c.projeto_id where p.slug = 'chromeagenda');
