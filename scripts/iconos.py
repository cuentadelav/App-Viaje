"""Genera los íconos de la PWA en public/ (una sola vez; requiere Pillow).
Diseño neutro: sol rojo sobre fondo azul noche con una montaña blanca."""
from pathlib import Path
from PIL import Image, ImageDraw

AZUL = (31, 42, 68)
ROJO = (200, 16, 46)
BLANCO = (247, 243, 236)
SALIDA = Path(__file__).resolve().parent.parent / "public"


def dibujar(tam: int, margen: float = 0.0) -> Image.Image:
    escala = 4  # dibujar grande y reducir = bordes suaves
    t = tam * escala
    img = Image.new("RGB", (t, t), AZUL)
    d = ImageDraw.Draw(img)
    m = t * margen
    util = t - 2 * m
    cx, cy, r = t / 2, m + util * 0.42, util * 0.24
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ROJO)
    base = m + util * 0.86
    d.polygon([(m + util * 0.12, base), (cx, m + util * 0.50), (m + util * 0.88, base)], fill=BLANCO)
    return img.resize((tam, tam), Image.LANCZOS)


def main() -> None:
    SALIDA.mkdir(exist_ok=True)
    dibujar(192).save(SALIDA / "icono-192.png", optimize=True)
    dibujar(512).save(SALIDA / "icono-512.png", optimize=True)
    dibujar(512, margen=0.12).save(SALIDA / "icono-maskable-512.png", optimize=True)
    dibujar(180).save(SALIDA / "apple-touch-icon.png", optimize=True)
    print("Íconos generados en", SALIDA)


if __name__ == "__main__":
    main()
