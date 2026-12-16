"""Escribe en el Excel los IDs que faltan (columna "ID"), usando datos/generado/ids-sugeridos.json.
Uso: npm run datos  →  python scripts/agregar-ids.py
Hace antes una copia de respaldo con fecha. Requiere que el Excel esté cerrado."""
import json
import shutil
import sys
from copy import copy
from datetime import date
from pathlib import Path

import openpyxl
from openpyxl.utils import get_column_letter

RAIZ = Path(__file__).resolve().parent.parent
SUGERIDOS = RAIZ / "datos" / "generado" / "ids-sugeridos.json"


def buscar_excel() -> Path:
    candidatos = [p for p in RAIZ.glob("*.xlsx") if not p.name.startswith("~$") and "respaldo" not in p.name.lower()]
    if len(candidatos) != 1:
        sys.exit(f"Hay {len(candidatos)} archivos .xlsx; deja solo uno (además de los respaldos).")
    return candidatos[0]


def fila_encabezado(ws) -> int:
    for r in range(1, ws.max_row + 1):
        v = ws.cell(r, 1).value
        if isinstance(v, str) and v.strip().lower() in ("fecha", "fecha de uso"):
            return r
    sys.exit(f'La hoja "{ws.title}" no tiene encabezado.')


def columna_id(ws, enc: int) -> int:
    ultima = 0
    for c in range(1, ws.max_column + 1):
        v = ws.cell(enc, c).value
        if isinstance(v, str) and v.strip().lower() == "id":
            return c
        if v not in (None, ""):
            ultima = c
    # Crear la columna "ID" a la derecha, copiando el estilo del encabezado vecino.
    col = ultima + 1
    nueva, vecina = ws.cell(enc, col), ws.cell(enc, ultima)
    nueva.value = "ID"
    for atributo in ("font", "fill", "border", "alignment"):
        setattr(nueva, atributo, copy(getattr(vecina, atributo)))
    ws.column_dimensions[get_column_letter(col)].width = 10
    if ws.auto_filter.ref:
        inicio, fin = ws.auto_filter.ref.split(":")
        fila_fin = "".join(ch for ch in fin if ch.isdigit())
        ws.auto_filter.ref = f"{inicio}:{get_column_letter(col)}{fila_fin}"
    return col


def main() -> None:
    excel = buscar_excel()
    try:
        open(excel, "r+b").close()
    except PermissionError:
        sys.exit("El Excel está abierto. Ciérralo y vuelve a intentar.")
    ids = json.loads(SUGERIDOS.read_text(encoding="utf-8"))
    if not ids:
        print("No faltan IDs.")
        return

    respaldo = excel.with_name(f"{excel.stem}_respaldo_{date.today():%Y%m%d}{excel.suffix}")
    if not respaldo.exists():
        shutil.copy2(excel, respaldo)
        print("Respaldo:", respaldo.name)

    libro = openpyxl.load_workbook(excel)
    por_hoja: dict[str, list[dict]] = {}
    for x in ids:
        por_hoja.setdefault(x["hoja"], []).append(x)
    for nombre, filas in por_hoja.items():
        ws = libro[nombre]
        enc = fila_encabezado(ws)
        col = columna_id(ws, enc)
        for x in filas:
            celda = ws.cell(x["fila"], col)
            if celda.value not in (None, ""):
                sys.exit(f'{nombre} fila {x["fila"]} ya tiene ID "{celda.value}". Vuelve a correr npm run datos.')
            celda.value = x["id"]
            vecina = ws.cell(x["fila"], col - 1)
            for atributo in ("font", "fill", "border", "alignment"):
                setattr(celda, atributo, copy(getattr(vecina, atributo)))
        print(f"{nombre}: {len(filas)} IDs en la columna {get_column_letter(col)}")
    libro.calculation.fullCalcOnLoad = True  # Excel recalcula las fórmulas al abrir
    libro.save(excel)
    print("Listo:", excel.name)


if __name__ == "__main__":
    main()
