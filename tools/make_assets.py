#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (900x520): caixa de ferramentas
aberta sobre bancada de madeira, compartimentos com moldes de papelão
etiquetados; no GIF os moldes sobem dos compartimentos um a um."""
from PIL import Image, ImageDraw, ImageFont
import os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 900, 520


def fonte(tam, negrito=False):
    nomes = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if negrito
             else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for n in nomes:
        if os.path.exists(n):
            return ImageFont.truetype(n, tam)
    return ImageFont.load_default()


MOLDES = [("post-pedidos-201", "3x", (201, 111, 46)),
          ("get-pedidos-id", "2x", (46, 125, 91)),
          ("post-login-401", "1x", (179, 38, 30)),
          ("get-clientes-200", "2x", (37, 99, 235))]
VERDE = (36, 80, 74)
VERDE_ESC = (23, 51, 47)
PAPELAO = (217, 179, 128)
FITA = (243, 233, 200)


def cena(quadro=11):
    img = Image.new("RGB", (W, H), (107, 74, 44))
    d = ImageDraw.Draw(img)
    # tábuas da bancada
    for x in range(0, W, 128):
        d.line([x, 0, x, H], fill=(95, 64, 37), width=4)
    # alça
    d.arc([300, 6, 600, 130], 180, 360, fill=VERDE_ESC, width=16)
    # tampa aberta (trapézio inclinado)
    d.polygon([(110, 168), (790, 168), (740, 66), (160, 66)], fill=VERDE, outline=VERDE_ESC, width=5)
    d.text((450, 104), "ARA 753 · FIXTURES INTELIGENTES", font=fonte(27, True),
           fill=FITA, anchor="mm")
    d.text((450, 140), "cenários do uso real, mascarados e etiquetados",
           font=fonte(15), fill=(188, 214, 207), anchor="mm")
    # dobradiças
    for hx in (210, 640):
        for i in range(4):
            d.rectangle([hx + i * 16, 166, hx + i * 16 + 12, 184],
                        fill=(154, 165, 161), outline=(69, 79, 76), width=2)
    # corpo da caixa
    d.rounded_rectangle([90, 184, 810, 462], radius=14, fill=VERDE, outline=VERDE_ESC, width=5)
    # fechos de metal
    for fx in (150, 716):
        d.rectangle([fx, 180, fx + 34, 224], fill=(200, 205, 208), outline=(110, 122, 118), width=3)
        d.ellipse([fx + 11, 198, fx + 23, 210], fill=(110, 122, 118))
    d.text((450, 212), "13 eventos -> 8 moldes · 11 cenários · 17 sensíveis mascarados",
           font=fonte(15, True), fill=(255, 212, 121), anchor="mm")
    # compartimentos com moldes subindo conforme o quadro
    for i, (nome, vezes, cor) in enumerate(MOLDES):
        x = 122 + i * 172
        d.rectangle([x, 238, x + 152, 436], fill=(27, 61, 56), outline=(15, 39, 35), width=3)
        sobe = max(0, min(1.0, (quadro - i * 2 + 1) / 5))
        altura = int(70 + 96 * sobe)
        topo = 428 - altura
        # molde de papelão com linha de corte tracejada
        d.rectangle([x + 12, topo, x + 140, 428], fill=PAPELAO, outline=(138, 109, 59), width=3)
        for t in range(x + 20, x + 132, 14):
            d.line([t, topo + 10, t + 7, topo + 10], fill=cor, width=3)
            d.line([t, 418, t + 7, 418], fill=cor, width=3)
        for t in range(topo + 18, 412, 14):
            d.line([x + 20, t, x + 20, t + 7], fill=cor, width=3)
            d.line([x + 132, t, x + 132, t + 7], fill=cor, width=3)
        d.text((x + 76, topo + 44), vezes, font=fonte(26, True), fill=(43, 33, 24), anchor="mm")
        # etiqueta de fita
        d.rectangle([x + 6, 440, x + 146, 464], fill=FITA)
        d.text((x + 76, 452), nome, font=fonte(12, True), fill=(51, 51, 51), anchor="mm")
    d.text((450, 492), "caixa de moldes · só 127.0.0.1:7530 · nada sai da máquina",
           font=fonte(15), fill=FITA, anchor="mm")
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena().save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(q) for q in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=200, loop=0)
    print("print.png e demo.gif gerados")


if __name__ == "__main__":
    main()
