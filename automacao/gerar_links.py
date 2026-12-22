#!/usr/bin/env python3
"""Gera links de afiliado a partir da URL do produto e do config.json.

Uso:
    python3 gerar_links.py shopee "https://shopee.com.br/produto-i.123.456"
    python3 gerar_links.py amazon "https://www.amazon.com.br/dp/B0XXXXXXX"
    python3 gerar_links.py aliexpress "https://pt.aliexpress.com/item/1005000000000.html"
    python3 gerar_links.py "mercado livre" "https://www.mercadolivre.com.br/..."

Como cada programa funciona:
- Amazon: basta acrescentar ?tag=SUA-TAG-20 na URL do produto.
- Shopee: o link curto oficial e gerado no painel/app de afiliados.
  Acrescentar os parametros de afiliado na URL longa costuma funcionar
  para rastreio, mas o metodo garantido pelo programa e o link do painel.
- AliExpress: o link oficial e gerado pela API do Portals
  (aliexpress.affiliate.link.generate) com seu tracking_id; sem credenciais
  de API, gere o link no painel do Portals e cole no site.
- Mercado Livre: nao existe parametro publico de afiliado. O link precisa
  ser gerado no painel de afiliados / app e colado manualmente.
"""
import json
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

PASTA = Path(__file__).resolve().parent


def carregar_config() -> dict:
    caminho = PASTA / "config.json"
    if not caminho.exists():
        raise SystemExit(
            "config.json nao encontrado. Copie config.exemplo.json para "
            "config.json e preencha com seus IDs de afiliado."
        )
    return json.loads(caminho.read_text(encoding="utf-8"))


def _com_parametros(url: str, novos: dict) -> str:
    partes = urlparse(url)
    parametros = dict(parse_qsl(partes.query))
    parametros.update({k: v for k, v in novos.items() if v})
    return urlunparse(partes._replace(query=urlencode(parametros)))


def link_amazon(url: str, config: dict) -> str:
    tag = config.get("amazon", {}).get("tag", "")
    if not tag or tag == "sua-tag-20":
        raise SystemExit("Preencha amazon.tag no config.json com a sua tag de associado.")
    return _com_parametros(url, {"tag": tag})


def link_shopee(url: str, config: dict) -> str:
    cfg = config.get("shopee", {})
    affiliate_id = cfg.get("affiliate_id", "")
    if not affiliate_id or affiliate_id.startswith("SEU_"):
        raise SystemExit("Preencha shopee.affiliate_id no config.json.")
    print(
        "Aviso: o metodo oficial da Shopee e o link curto gerado no painel/app "
        "de afiliados. Este link com parametros pode nao rastrear em todos os casos.",
        file=sys.stderr,
    )
    return _com_parametros(url, {"affiliate_id": affiliate_id, "sub_id": cfg.get("sub_id", "")})


def link_aliexpress(url: str, config: dict) -> str:
    cfg = config.get("aliexpress", {})
    if not cfg.get("app_key") or not cfg.get("app_secret"):
        raise SystemExit(
            "Sem app_key/app_secret do AliExpress Portals nao da para gerar o link "
            "pela API. Gere o link no painel do Portals (com seu tracking_id) e "
            "cole no ofertas.json, ou preencha as credenciais no config.json."
        )
    # Com credenciais, a chamada oficial e aliexpress.affiliate.link.generate
    # (assinatura HMAC no gateway do Portals). Ver buscar_ofertas.py.
    raise SystemExit(
        "Credenciais presentes, mas a chamada ao Portals ainda nao foi ativada "
        "neste script. Use o painel do Portals por enquanto."
    )


def link_mercado_livre(url: str, config: dict) -> str:
    raise SystemExit(
        "Mercado Livre: nao ha parametro publico de afiliado. Gere o link no "
        "painel de afiliados (ou no app, em Compartilhar) e cole no site/admin."
    )


GERADORES = {
    "amazon": link_amazon,
    "shopee": link_shopee,
    "aliexpress": link_aliexpress,
    "mercado livre": link_mercado_livre,
    "mercadolivre": link_mercado_livre,
    "ml": link_mercado_livre,
}


def gerar_link(loja: str, url: str, config: dict) -> str:
    gerador = GERADORES.get(loja.strip().lower())
    if gerador is None:
        raise SystemExit(f"Loja nao suportada: {loja}. Use: {', '.join(sorted(GERADORES))}")
    return gerador(url, config)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    print(gerar_link(sys.argv[1], sys.argv[2], carregar_config()))
