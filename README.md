# MZN TECH Ofertas

Site de ofertas de afiliado da MZN TECH Ofertas (Shopee, Mercado Livre,
AliExpress e Amazon). Site estático, pronto para GitHub Pages — sem servidor,
sem banco de dados: as ofertas ficam no arquivo `ofertas.json`.

## Estrutura

```
mzn-ofertas/
├── index.html          # vitrine pública (busca, filtros, destaques)
├── admin.html          # painel para adicionar/editar ofertas e exportar o JSON
├── ofertas.json        # as ofertas que o site mostra
├── assets/
│   ├── css/styles.css  # visual tech azul/dourado, mobile-first
│   ├── js/app.js       # carrega o ofertas.json e monta os cards
│   ├── js/admin.js     # lógica do painel (rascunho em localStorage)
│   └── img/            # imagens de exemplo
└── automacao/          # scripts Python (arte, links, busca via API)
    └── README.md       # o que cada programa de afiliado permite automatizar
```

## Como usar no dia a dia

1. Ache um produto bom e **gere seu link de afiliado no painel/app da loja**
   (Shopee, Mercado Livre e AliExpress) ou monte com sua tag (Amazon —
   `automacao/gerar_links.py` faz isso).
2. Abra o `admin.html`, preencha título, preços, loja, categoria, foto e o
   link de afiliado. O rascunho fica salvo no navegador.
3. Clique em **Exportar ofertas.json** e substitua o arquivo no repositório.
4. Gere a arte para divulgar: `python3 automacao/gerar_arte.py <id-da-oferta>`
   (PNG 1080×1080 em `automacao/artes/`).
5. Poste a arte nas redes apontando para o site.

> As 4 ofertas que vêm no `ofertas.json` são **exemplos** (marcadas com selo
> "Exemplo" e link `#`). Apague-as pelo admin ao cadastrar as reais.

## Testar localmente

O site lê o `ofertas.json` via `fetch`, então precisa de um servidor local
(abrir o arquivo direto no navegador não carrega as ofertas):

```bash
cd mzn-ofertas
python3 -m http.server 8000
# abra http://localhost:8000  (admin em http://localhost:8000/admin.html)
```

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub (ex.: `mzn-ofertas`) e suba estes
   arquivos na branch `main`. **Não suba o `automacao/config.json`** (seus IDs
   de afiliado) — ele já está no `.gitignore`.
2. No repositório: **Settings → Pages → Build and deployment → Source:
   Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. Em 1–2 minutos o site fica no ar em
   `https://SEU-USUARIO.github.io/mzn-ofertas/`.
4. Para atualizar as ofertas depois: edite pelo `admin.html`, exporte o
   `ofertas.json`, substitua no repositório e faça commit — o Pages republica
   sozinho.

## Avisos importantes

- Os links são de afiliado: o rodapé do site já traz o aviso de comissão,
  como os programas exigem. Mantenha esse aviso.
- Preço muda toda hora: confira o valor na loja antes de divulgar e atualize
  ou remova ofertas vencidas.
- Não raspe preços das lojas nem automatize contra os termos — risco de
  perder as contas de afiliado. O que dá para automatizar legalmente está em
  `automacao/README.md`.
