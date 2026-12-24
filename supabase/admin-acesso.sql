-- Admin MZN TECH Ofertas (24/12/2026): papel admin + RLS + fechar escrita anon
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'mariano.mariodealmeida@gmail.com';

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;
revoke all on function public.eh_admin() from public;
grant execute on function public.eh_admin() to authenticated;

-- Leitura completa (com comissao) so para admin, via RPC; coluna continua fechada
create or replace function public.admin_ofertas()
returns setof public.ofertas language sql stable security definer set search_path = public as $$
  select * from public.ofertas where public.eh_admin() order by criado_em desc;
$$;
revoke all on function public.admin_ofertas() from public;
grant execute on function public.admin_ofertas() to authenticated;

-- Politicas de escrita apenas admin nas tabelas de conteudo
drop policy if exists "ofertas admin escreve" on public.ofertas;
create policy "ofertas admin escreve" on public.ofertas for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "cupons admin escreve" on public.cupons;
create policy "cupons admin escreve" on public.cupons for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "banners admin escreve" on public.banners;
create policy "banners admin escreve" on public.banners for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "config admin escreve" on public.configuracoes;
create policy "config admin escreve" on public.configuracoes for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "buscas admin le" on public.buscas_lojas;
create policy "buscas admin le" on public.buscas_lojas for select to authenticated
  using (public.eh_admin());
drop policy if exists "buscas admin apaga" on public.buscas_lojas;
create policy "buscas admin apaga" on public.buscas_lojas for delete to authenticated
  using (public.eh_admin());

-- Anon: nenhuma escrita nas tabelas de conteudo (so leitura publica ja concedida)
revoke insert, update, delete, truncate, references, trigger
  on public.ofertas, public.cupons, public.banners, public.configuracoes from anon;
-- buscas_lojas: anon/authenticated so inserem termo; leitura so admin (policy acima)
revoke select, update, delete, truncate, references, trigger on public.buscas_lojas from anon;
revoke update, truncate, references, trigger on public.buscas_lojas from authenticated;
-- Tabelas pessoais: anon nao escreve nada (RLS ja barrava; agora nem permissao)
revoke insert, update, delete, truncate, references, trigger
  on public.perfis, public.lista_desejos, public.historico_acessos,
     public.alertas, public.alertas_preco, public.alertas_desejos, public.avaliacoes from anon;
revoke truncate, references, trigger
  on public.ofertas, public.cupons, public.banners, public.configuracoes,
     public.perfis, public.lista_desejos, public.historico_acessos,
     public.alertas, public.alertas_preco, public.alertas_desejos, public.avaliacoes from authenticated;
