# Automação — MZN TECH Ofertas

Scripts em Python para acelerar o trabalho de afiliado **sem violar os termos
das lojas**. Nada aqui raspa (scraping) Shopee, Mercado Livre, AliExpress ou
Amazon — isso pode derrubar sua conta de afiliado.

## O que cada programa permite automatizar

| Programa | Link de afiliado | Busca automática de produtos | O que você precisa |
|---|---|---|---|
| **Amazon Associados** | ✅ Montar na URL com sua `tag` (`?tag=sua-tag-20`) | ⚠️ PA-API 5.0 só depois de vendas qualificadas recentes | Sua tag de associado |
| **Shopee Afiliados** | ⚠️ Oficial é o link curto do painel/app; parâmetro na URL pode não rastrear sempre | ⚠️ API aberta só para parceiros aprovados | Seu ID de afiliado; links gerados no painel |
| **AliExpress Portals** | ✅ Pela API (`aliexpress.affiliate.link.generate`) com `tracking_id` | ✅ Pela API (`aliexpress.affiliate.product.query`) | Cadastro de desenvolvedor no Portals: `app_key`, `app_secret`, `tracking_id` |
| **Mercado Livre Afiliados** | ❌ Sem parâmetro/API pública — link só pelo painel ou app | ❌ Sem API pública de afiliados | Gerar o link no painel/app e colar no site |

Resumo honesto: **100% automático nas 4 lojas não existe** dentro das regras.
O fluxo realista é: você escolhe o produto, gera o link no painel da loja
(1 clique), cola no `admin.html` — e a arte de divulgação sai automática.
Se você conseguir as credenciais do AliExpress Portals, a parte do AliExpress
dá para automatizar de verdade (busca + link).

## Configuração

```bash
cp config.exemplo.json config.json
# edite o config.json com seus IDs (nunca publique esse arquivo)
```

## Scripts

### `gerar_arte.py` — arte da oferta (PNG 1080×1080)

Gera a imagem pronta para postar (Instagram/Facebook/WhatsApp) a partir de uma
oferta do `../ofertas.json`: foto, título, preço, desconto e marca.

```bash
python3 gerar_arte.py            # primeira oferta
python3 gerar_arte.py exemplo-2  # oferta pelo id
python3 gerar_arte.py --todas    # todas de uma vez
```

Saída em `artes/`. Requer Pillow: `pip install Pillow`.

### `gerar_links.py` — link de afiliado a partir da URL do produto

```bash
python3 gerar_links.py amazon "https://www.amazon.com.br/dp/B0XXXXXXX"
python3 gerar_links.py shopee "https://shopee.com.br/produto-i.123.456"
python3 gerar_links.py "mercado livre" "https://www.mercadolivre.com.br/..."
```

Amazon monta na hora com sua tag. Shopee avisa da limitação. Mercado Livre e
AliExpress (sem credenciais de API) explicam o caminho oficial.

### `buscar_ofertas.py` — busca pelas APIs oficiais

```bash
python3 buscar_ofertas.py "fone bluetooth"
```

Sem credenciais, ele só mostra o que falta em cada programa (não faz nenhuma
chamada de rede). Com as chaves do AliExpress Portals no `config.json`, é aqui
que a busca automática entra — a chamada precisa ser ativada e testada com as
suas chaves antes de rodar sozinha.
