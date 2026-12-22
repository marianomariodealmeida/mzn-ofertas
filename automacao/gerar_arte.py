#!/usr/bin/env python3
"""Gera a arte de uma oferta em PNG 1080x1080 (feed do Instagram/Facebook).

Uso:
    python3 gerar_arte.py                 # arte da 1a oferta do ../ofertas.json
    python3 gerar_arte.py exemplo-2       # arte da oferta com esse id
    python3 gerar_arte.py --todas         # arte de todas as ofertas

As artes saem em automacao/artes/. A foto do produto pode ser URL http(s)
ou caminho local (relativo a raiz do site). Se a foto nao carregar, a arte
usa um fundo ilustrativo com o nome da loja.
"""
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

PASTA = Path(__file__).resolve().parent
RAIZ = PASTA.parent
SAIDA = PASTA / "artes"

AZUL_FUNDO = (7, 20, 38)
AZUL_CARD = (13, 34, 66)
DOURADO = (245, 197, 66)
BRANCO = (238, 243, 251)
CINZA = (169, 188, 216)
VERDE = (46, 204, 113)

FONTES_BOLD = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
]
FONTES_REGULAR = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
]


def fonte(tamanho: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    for caminho in FONTES_BOLD if bold else FONTES_REGULAR:
        if Path(caminho).exists():
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def formatar_preco(valor: float) -> str:
    texto = f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {texto}"


def carregar_foto(oferta: dict) -> Image.Image | None:
    origem = oferta.get("imagem", "")
    try:
        if origem.startswith(("http://", "https://")):
            pedido = urllib.request.Request(origem, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(pedido, timeout=20) as resposta:
                return Image.open(io.BytesIO(resposta.read())).convert("RGB")
        caminho = (RAIZ / origem).resolve()
        if caminho.suffix.lower() == ".svg":
            return None  # Pillow nao le SVG; usa o fundo ilustrativo
        if caminho.exists():
            return Image.open(caminho).convert("RGB")
    except Exception as erro:
        print(f"Aviso: nao consegui carregar a foto ({erro}). Usando fundo ilustrativo.")
    return None


def quebrar_texto(desenho, texto: str, fonte_usada, largura_max: int, max_linhas: int = 3):
    palavras, linhas, atual = texto.split(), [], ""
    for palavra in palavras:
        teste = f"{atual} {palavra}".strip()
        if desenho.textlength(teste, font=fonte_usada) <= largura_max:
            atual = teste
        else:
            linhas.append(atual)
            atual = palavra
            if len(linhas) == max_linhas:
                break
    if atual and len(linhas) < max_linhas:
        linhas.append(atual)
    if len(linhas) == max_linhas and desenho.textlength(linhas[-1], font=fonte_usada) > largura_max:
        linhas[-1] = linhas[-1][:40].rstrip() + "…"
    return linhas


def gerar_arte(oferta: dict) -> Path:
    img = Image.new("RGB", (1080, 1080), AZUL_FUNDO)
    d = ImageDraw.Draw(img)

    # Moldura dourada
    d.rounded_rectangle([24, 24, 1056, 1056], radius=36, outline=DOURADO, width=6)

    # Cabecalho da marca
    d.text((64, 56), "MZN", font=fonte(64, bold=True), fill=DOURADO)
    largura_mzn = d.textlength("MZN ", font=fonte(64, bold=True))
    d.text((64 + largura_mzn, 56), "TECH Ofertas", font=fonte(64, bold=True), fill=BRANCO)
    d.line([64, 150, 1016, 150], fill=DOURADO, width=3)

    # Foto do produto (area branca central)
    area = (64, 180, 1016, 640)
    d.rounded_rectangle(area, radius=24, fill=(255, 255, 255))
    foto = carregar_foto(oferta)
    if foto is not None:
        foto.thumbnail((area[2] - area[0] - 32, area[3] - area[1] - 32))
        x = area[0] + (area[2] - area[0] - foto.width) // 2
        y = area[1] + (area[3] - area[1] - foto.height) // 2
        img.paste(foto, (x, y))
        d = ImageDraw.Draw(img)
    else:
        texto_loja = oferta.get("loja", "Oferta")
        f = fonte(72, bold=True)
        largura = d.textlength(texto_loja, font=f)
        d.text(((1080 - largura) / 2, 360), texto_loja, font=f, fill=AZUL_CARD)
        f2 = fonte(34)
        aviso = "foto ilustrativa"
        d.text(((1080 - d.textlength(aviso, font=f2)) / 2, 460), aviso, font=f2, fill=(90, 110, 140))

    # Selo de desconto (ofertas.json usa precoAntigo; aceita preco_antigo)
    preco = float(oferta["preco"])
    antigo = oferta.get("precoAntigo", oferta.get("preco_antigo"))
    if antigo and float(antigo) > preco:
        desconto = round((1 - preco / float(antigo)) * 100)
        selo = f"-{desconto}%"
        f = fonte(52, bold=True)
        largura = d.textlength(selo, font=f)
        d.rounded_rectangle([64, 196, 64 + largura + 44, 196 + 84], radius=42, fill=VERDE)
        d.text((86, 210), selo, font=f, fill=(6, 43, 22))

    # Titulo
    y = 676
    for linha in quebrar_texto(d, oferta["titulo"], fonte(46, bold=True), 952, max_linhas=2):
        d.text((64, y), linha, font=fonte(46, bold=True), fill=BRANCO)
        y += 58

    # Precos
    y = max(y + 10, 820)
    if antigo and float(antigo) > preco:
        texto_antigo = f"De {formatar_preco(float(antigo))} por"
        d.text((64, y), texto_antigo, font=fonte(40), fill=CINZA)
        largura = d.textlength(texto_antigo, font=fonte(40))
        d.line([64, y + 26, 64 + largura, y + 26], fill=CINZA, width=3)
        y += 56
    d.text((64, y), formatar_preco(preco), font=fonte(92, bold=True), fill=DOURADO)

    # Rodape: loja + chamada
    rodape = f"{oferta.get('loja', '')}  ·  link na bio"
    f = fonte(38, bold=True)
    d.text((1016 - d.textlength(rodape, font=f), 986), rodape, font=f, fill=BRANCO)

    SAIDA.mkdir(exist_ok=True)
    base = oferta.get("id") or oferta.get("titulo", "oferta")
    nome = re.sub(r"[^a-z0-9-]+", "-", base.lower()).strip("-")[:60].strip("-") or "oferta"
    caminho = SAIDA / f"{nome}.png"
    img.save(caminho, "PNG")
    return caminho


def main() -> None:
    dados = json.loads((RAIZ / "ofertas.json").read_text(encoding="utf-8"))
    ofertas = dados["ofertas"]
    argumento = sys.argv[1] if len(sys.argv) > 1 else None
    if argumento == "--todas":
        escolhidas = ofertas
    elif argumento == "--destaques":
        escolhidas = [o for o in ofertas if o.get("destaque")]
    elif argumento:
        escolhidas = [o for o in ofertas if o.get("id") == argumento]
        if not escolhidas:
            raise SystemExit(f"Oferta com id '{argumento}' nao encontrada no ofertas.json.")
    else:
        escolhidas = ofertas[:1]
    for oferta in escolhidas:
        print(f"Arte gerada: {gerar_arte(oferta)}")


if __name__ == "__main__":
    main()
