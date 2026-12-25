-- Painel admin completo (24/12/2026): cupons e configurações de verdade.
-- Cupons ganham os campos que a seção pública mostra; leitura pública só
-- de cupom ativo, escrita só admin (policy já existente "cupons admin escreve").
alter table public.cupons add column if not exists titulo text;
alter table public.cupons add column if not exists percentual text;
alter table public.cupons add column if not exists regras text;
alter table public.cupons add column if not exists nota text;
alter table public.cupons add column if not exists ativo boolean not null default true;
alter table public.cupons add column if not exists ordem int not null default 0;

drop policy if exists "cupons leitura" on public.cupons;
create policy "cupons leitura" on public.cupons for select to anon, authenticated
  using (ativo);

-- Cupom real que já estava no código do site vira dado editável no painel.
insert into public.cupons (codigo, desconto_descricao, loja, titulo, percentual, regras, nota, ativo, ordem)
select 'MELHORDOMELI', '15% OFF', 'Mercado Livre',
  '15% OFF no Mercado Livre comprando pelo link da MZN TECH Ofertas', '15%',
  E'Compra mínima de R$ 1\nDesconto máximo de R$ 500\nSó produtos participantes\nVálido enquanto durarem os estoques',
  'Como usar: copie o código, abra a oferta do Mercado Livre aqui pelo site e aplique o cupom ao fechar a compra. Vale apenas nos produtos participantes da promoção.',
  true, 1
where not exists (select 1 from public.cupons where codigo = 'MELHORDOMELI');

-- Configurações que o site público lê de verdade (leitura pública, escrita admin).
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.configuracoes'::regclass and contype='p') then
    alter table public.configuracoes add primary key (chave);
  end if;
end $$;
insert into public.configuracoes (chave, valor) values
  ('aviso_topo', ''),
  ('hero_titulo', 'Ofertas de verdade, selecionadas a dedo'),
  ('hero_subtitulo', 'Os melhores preços das três lojas reunidos num lugar só — desconto real, foto do produto e link direto para a loja. Sem enrolação.'),
  ('mostrar_destaques', 'sim'),
  ('mostrar_cupons', 'sim')
on conflict (chave) do nothing;

-- Resumo para a visão geral do painel (contagens, sem dado pessoal exposto)
create or replace function public.admin_resumo()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.eh_admin() then jsonb_build_object(
    'usuarios', (select count(*) from auth.users),
    'desejos', (select count(*) from public.lista_desejos),
    'acessos_7d', (select count(*) from public.historico_acessos where acessado_em > now() - interval '7 days'),
    'alertas', (select count(*) from public.alertas) + (select count(*) from public.alertas_preco)
  ) else '{}'::jsonb end;
$$;
revoke all on function public.admin_resumo() from public;
grant execute on function public.admin_resumo() to authenticated;
