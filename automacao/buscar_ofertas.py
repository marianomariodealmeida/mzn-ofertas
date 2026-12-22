#!/usr/bin/env python3
"""Busca ofertas pelas APIs oficiais dos programas de afiliado.

IMPORTANTE: este script NAO raspa (scraping) Shopee, Mercado Livre,
AliExpress ou Amazon. Raspar essas lojas viola os termos de uso e pode
derrubar a conta de afiliado. A busca automatica so acontece pelas APIs
oficiais, e cada uma exige credencial/aprovacao propria:

- AliExpress Portals: app_key + app_secret (cadastro de desenvolvedor no
  Portals). Com as credenciais, da para buscar produtos
  (aliexpress.affiliate.product.query) e gerar link
  (aliexpress.affiliate.link.generate) ja com seu tracking_id.
- Shopee Affiliate: a API aberta de afiliados e liberada para parceiros
  aprovados; sem acesso, o caminho oficial e gerar o link no painel/app.
- Amazon PA-API 5.0: exige conta de associado aprovada E vendas qualificadas
  recentes (a Amazon libera as chaves depois das primeiras vendas). Sem
  isso, gere o link com sua tag (ver gerar_links.py).
- Mercado Livre: nao ha API publica de afiliados para busca/link. O link
  sai do painel de afiliados ou do app, manualmente.

Uso:
    python3 buscar_ofertas.py "fone bluetooth"

Sem credenciais no config.json, o script apenas explica o que falta
(fallback gracioso) e nao faz nenhuma chamada de rede.
"""
import json
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent


def carregar_config() -> dict:
    caminho = PASTA / "config.json"
    if not caminho.exists():
        return {}
    return json.loads(caminho.read_text(encoding="utf-8"))


def status_programas(config: dict) -> dict:
    ali = config.get("aliexpress", {})
    return {
        "AliExpress Portals": bool(ali.get("app_key") and ali.get("app_secret")),
        "Shopee Affiliate (API)": False,  # requer aprovacao de parceiro
        "Amazon PA-API": False,           # requer chaves apos vendas qualificadas
        "Mercado Livre": False,           # sem API publica de afiliados
    }


def buscar(termo: str) -> None:
    config = carregar_config()
    status = status_programas(config)
    print(f"Busca por: {termo}\n")
    for programa, pronto in status.items():
        print(f"  {'[ok]   ' if pronto else '[falta]'} {programa}")

    if not any(status.values()):
        print(
            "\nNenhuma API configurada ainda. Para automatizar a busca:\n"
            "1. AliExpress: crie o app no Portals e preencha app_key/app_secret\n"
            "   e tracking_id no config.json (copie de config.exemplo.json).\n"
            "2. Shopee/Amazon/Mercado Livre: por enquanto, gere os links nos\n"
            "   paineis oficiais e adicione as ofertas pelo admin.html.\n"
            "\nNada foi raspado de nenhuma loja."
        )
        return

    # Com credenciais do Portals, aqui entra a chamada assinada
    # aliexpress.affiliate.product.query e a conversao dos resultados
    # para o formato do ofertas.json (com link gerado pela API).
    print(
        "\nCredenciais do AliExpress detectadas. A chamada ao Portals ainda "
        "precisa ser ativada/testada com as suas chaves antes de rodar sozinha."
    )


if __name__ == "__main__":
    buscar(" ".join(sys.argv[1:]) or "ofertas de tecnologia")
