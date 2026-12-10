"""
Copia los datos de la versión Flask a la base de la versión .NET + React.

Origen:  la base de Flask, que puede ser
         - PostgreSQL (URL postgres://...), por ejemplo la de Render, o
         - SQLite (ruta a un archivo .db), por ejemplo instance/tienda.db.
Destino: la base SQL Server de la versión .NET (Azure SQL o local), como cadena de
         conexión ODBC. En Azure: SQL Database > Cadenas de conexión > pestaña ODBC.
         Tiene que tener las tablas creadas (la API las crea al arrancar) y estar vacía.

Por defecto el script es una PRUEBA: lee, valida, copia y verifica, pero al final
deshace todo (rollback). Para guardar los datos de verdad, agregar --aplicar.

Requisitos: el venv de la versión Flask (ya tiene psycopg2), más pyodbc
(pip install pyodbc) y el "ODBC Driver 18 for SQL Server" instalado en Windows.

Uso:
    python scripts/migrar_datos_flask.py --origen instance/tienda.db --destino "Driver={ODBC Driver 18 for SQL Server};Server=tcp:...;Database=GestionStock;Uid=...;Pwd=...;Encrypt=yes;"
    (agregar --aplicar para guardar)

Qué hace:
- Conserva los ID originales (IDENTITY_INSERT); SQL Server ajusta solo el contador de ID.
- Las fechas de Flask estaban en UTC sin zona horaria: se guardan como UTC.
- Los importes (float en Flask) se redondean a 2 decimales.
- Aborta sin tocar nada si el destino no está vacío o si hay datos inconsistentes
  (referencias a registros inexistentes, tipos de pago desconocidos, etc.).
"""

import argparse
import sqlite3
import sys
from collections import defaultdict
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal

import psycopg2
import pyodbc

TIPOS_PAGO = {"efectivo", "fiado"}

# Orden de inserción (respeta las claves foráneas) y columnas del destino.
TABLAS_DESTINO = {
    "Clientes": ["Id", "Nombre", "Telefono"],
    "Productos": ["Id", "Nombre", "Precio", "Stock"],
    "Ventas": ["Id", "Fecha", "Total", "TipoPago", "ClienteId"],
    "DetallesVenta": ["Id", "VentaId", "ProductoId", "Cantidad", "PrecioUnitario"],
    "Pagos": ["Id", "Monto", "Fecha", "ClienteId"],
}


class ErrorMigracion(Exception):
    pass


# ---------------------------------------------------------------- lectura del origen

def es_url_postgres(valor):
    return valor.startswith(("postgres://", "postgresql://"))


def conectar_origen(origen):
    if es_url_postgres(origen):
        return psycopg2.connect(origen)
    conexion = sqlite3.connect(f"file:{origen}?mode=ro", uri=True)  # solo lectura
    return conexion


def leer_tabla(conexion, tabla):
    cursor = conexion.cursor()
    cursor.execute(f"SELECT * FROM {tabla} ORDER BY id")
    columnas = [c[0] for c in cursor.description]
    return [dict(zip(columnas, fila)) for fila in cursor.fetchall()]


def leer_origen(origen):
    conexion = conectar_origen(origen)
    try:
        return {t: leer_tabla(conexion, t) for t in ["cliente", "producto", "venta", "detalle_venta", "pago"]}
    finally:
        conexion.close()


# ---------------------------------------------------------------- conversión

def dinero(valor):
    return Decimal(str(valor)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def fecha_utc(valor, descripcion, errores):
    """Flask guardaba datetime.utcnow() sin zona horaria: se interpreta como UTC."""
    if valor is None:
        errores.append(f"{descripcion}: no tiene fecha")
        return None
    if isinstance(valor, str):  # SQLite devuelve texto
        valor = datetime.fromisoformat(valor)
    if valor.tzinfo is not None:
        valor = valor.astimezone(timezone.utc).replace(tzinfo=None)
    return valor  # datetime2 sin zona; la API lo lee como UTC


def texto(valor, maximo, descripcion, errores, obligatorio=True):
    if valor is None or str(valor).strip() == "":
        if obligatorio:
            errores.append(f"{descripcion}: está vacío")
        return None
    valor = str(valor).strip()
    if len(valor) > maximo:
        errores.append(f"{descripcion}: supera {maximo} caracteres")
    return valor


def convertir(datos):
    """Devuelve (filas por tabla destino, errores, advertencias)."""
    errores, advertencias = [], []

    clientes = {c["id"] for c in datos["cliente"]}
    productos = {p["id"] for p in datos["producto"]}
    ventas = {v["id"] for v in datos["venta"]}

    filas = {
        "Clientes": [
            (c["id"],
             texto(c["nombre"], 100, f"Cliente {c['id']}, nombre", errores),
             texto(c.get("telefono"), 50, f"Cliente {c['id']}, teléfono", errores, obligatorio=False))
            for c in datos["cliente"]
        ],
        "Productos": [],
        "Ventas": [],
        "DetallesVenta": [],
        "Pagos": [],
    }

    for p in datos["producto"]:
        if p["stock"] < 0:
            advertencias.append(f"Producto {p['id']} ({p['nombre']}): stock negativo ({p['stock']})")
        filas["Productos"].append(
            (p["id"], texto(p["nombre"], 100, f"Producto {p['id']}, nombre", errores), dinero(p["precio"]), p["stock"]))

    subtotales = defaultdict(Decimal)
    for d in datos["detalle_venta"]:
        if d["venta_id"] not in ventas:
            errores.append(f"Detalle {d['id']}: la venta {d['venta_id']} no existe")
        if d["producto_id"] not in productos:
            errores.append(f"Detalle {d['id']}: el producto {d['producto_id']} no existe")
        precio = dinero(d["precio_unitario"])
        subtotales[d["venta_id"]] += precio * d["cantidad"]
        filas["DetallesVenta"].append((d["id"], d["venta_id"], d["producto_id"], d["cantidad"], precio))

    for v in datos["venta"]:
        tipo = v.get("tipo_pago") or "efectivo"  # antes de la migración tipo_pago no existía
        if tipo not in TIPOS_PAGO:
            errores.append(f"Venta {v['id']}: tipo de pago desconocido '{tipo}'")
        if v["cliente_id"] is not None and v["cliente_id"] not in clientes:
            errores.append(f"Venta {v['id']}: el cliente {v['cliente_id']} no existe")
        if tipo == "fiado" and v["cliente_id"] is None:
            advertencias.append(f"Venta {v['id']}: es fiada pero no tiene cliente (no suma a ninguna deuda)")

        total = dinero(v["total"])
        if v["id"] not in subtotales:
            advertencias.append(f"Venta {v['id']}: no tiene productos (total {total})")
        elif subtotales[v["id"]] != total:
            advertencias.append(f"Venta {v['id']}: el total ({total}) no coincide con la suma de sus productos "
                                f"({subtotales[v['id']]}); se conserva el total original")

        filas["Ventas"].append(
            (v["id"], fecha_utc(v["fecha"], f"Venta {v['id']}", errores), total, tipo, v["cliente_id"]))

    for p in datos["pago"]:
        if p["cliente_id"] not in clientes:
            errores.append(f"Pago {p['id']}: el cliente {p['cliente_id']} no existe")
        filas["Pagos"].append(
            (p["id"], dinero(p["monto"]), fecha_utc(p["fecha"], f"Pago {p['id']}", errores), p["cliente_id"]))

    return filas, errores, advertencias


# ---------------------------------------------------------------- escritura en el destino

def comprobar_destino_vacio(cursor):
    for tabla in TABLAS_DESTINO:
        cursor.execute("SELECT OBJECT_ID(?, 'U')", f"dbo.{tabla}")
        if cursor.fetchone()[0] is None:
            raise ErrorMigracion(
                f'El destino no tiene la tabla "{tabla}". Arranca una vez la API .NET contra esa base '
                "para que cree las tablas, y vuelve a ejecutar el script.")
        cursor.execute(f"SELECT COUNT(*) FROM [{tabla}]")
        if cursor.fetchone()[0] > 0:
            raise ErrorMigracion(f'La tabla "{tabla}" del destino ya tiene datos. El destino tiene que estar vacío.')


def insertar(cursor, filas):
    for tabla, columnas in TABLAS_DESTINO.items():
        if not filas[tabla]:
            continue
        lista = ", ".join(f"[{c}]" for c in columnas)
        marcas = ", ".join("?" for _ in columnas)
        # IDENTITY_INSERT permite conservar los ID; al insertarlos, SQL Server mueve el
        # contador de identidad para que el próximo ID generado siga al mayor copiado.
        cursor.execute(f"SET IDENTITY_INSERT [{tabla}] ON")
        cursor.executemany(f"INSERT INTO [{tabla}] ({lista}) VALUES ({marcas})", filas[tabla])
        cursor.execute(f"SET IDENTITY_INSERT [{tabla}] OFF")


def verificar(cursor, filas):
    """Compara cantidades y sumas de control entre lo convertido y lo que quedó en el destino."""
    controles = {
        "Clientes": None,
        "Productos": ('SUM([Stock])', sum(f[3] for f in filas["Productos"])),
        "Ventas": ('SUM([Total])', sum((f[2] for f in filas["Ventas"]), Decimal(0))),
        "DetallesVenta": ('SUM([Cantidad])', sum(f[3] for f in filas["DetallesVenta"])),
        "Pagos": ('SUM([Monto])', sum((f[1] for f in filas["Pagos"]), Decimal(0))),
    }
    for tabla, control in controles.items():
        cursor.execute(f"SELECT COUNT(*) FROM [{tabla}]")
        if cursor.fetchone()[0] != len(filas[tabla]):
            raise ErrorMigracion(f'Verificación fallida: cantidad de filas distinta en "{tabla}"')
        if control:
            expresion, esperado = control
            cursor.execute(f"SELECT COALESCE({expresion}, 0) FROM [{tabla}]")
            if cursor.fetchone()[0] != esperado:
                raise ErrorMigracion(f'Verificación fallida: {expresion} distinto en "{tabla}"')


# ---------------------------------------------------------------- principal

def main():
    parser = argparse.ArgumentParser(description="Copia los datos de la versión Flask a la versión .NET.")
    parser.add_argument("--origen", required=True, help="URL postgres:// de la base Flask o ruta a su archivo SQLite")
    parser.add_argument("--destino", required=True, help="cadena de conexión ODBC de la base SQL Server de la versión .NET")
    parser.add_argument("--aplicar", action="store_true", help="guardar los cambios (sin esto, solo es una prueba)")
    args = parser.parse_args()

    if "driver=" not in args.destino.lower():
        sys.exit("El destino tiene que ser una cadena ODBC, por ejemplo: "
                 '"Driver={ODBC Driver 18 for SQL Server};Server=...;Database=...;Uid=...;Pwd=...;Encrypt=yes;"')

    print("Leyendo el origen...")
    datos = leer_origen(args.origen)
    for tabla, registros in datos.items():
        print(f"  {tabla}: {len(registros)}")

    filas, errores, advertencias = convertir(datos)

    for a in advertencias:
        print(f"  ADVERTENCIA: {a}")
    if errores:
        print("\nHay datos inconsistentes; no se copió nada:")
        for e in errores:
            print(f"  ERROR: {e}")
        sys.exit(1)

    conexion = pyodbc.connect(args.destino, autocommit=False)
    try:
        cursor = conexion.cursor()
        cursor.fast_executemany = True
        comprobar_destino_vacio(cursor)
        print("Copiando al destino...")
        insertar(cursor, filas)
        verificar(cursor, filas)

        if args.aplicar:
            conexion.commit()
            print("\nListo: datos copiados y verificados.")
        else:
            conexion.rollback()
            print("\nPrueba correcta: los datos se pueden copiar sin errores. No se guardó nada.")
            print("Para copiarlos de verdad, repite el comando agregando --aplicar.")
    except ErrorMigracion as e:
        conexion.rollback()
        sys.exit(f"\n{e}")
    except Exception:
        conexion.rollback()
        raise
    finally:
        conexion.close()


if __name__ == "__main__":
    main()
