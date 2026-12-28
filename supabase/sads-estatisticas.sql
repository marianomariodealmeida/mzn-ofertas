-- MZN SADS — estatísticas detalhadas por site parceiro (28/12/2026)
-- Formato do anúncio e dispositivo passam a ser guardados em cada evento.
alter table public.ads_eventos add column if not exists tamanho text;
alter table public.ads_eventos add column if not exists dispositivo text;
create index if not exists ads_eventos_projeto_data_idx
  on public.ads_eventos (projeto_id, criado_em desc);
create index if not exists ads_eventos_data_idx
  on public.ads_eventos (criado_em desc);
