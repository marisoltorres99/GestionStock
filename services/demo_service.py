import json
from datetime import datetime, timedelta
from pathlib import Path

from sqlalchemy.exc import IntegrityError

from models.db import db
from models.cliente import Cliente
from models.detalle_venta import DetalleVenta
from models.pago import Pago
from models.producto import Producto
from models.venta import Venta

ARCHIVO_DEMO = Path(__file__).resolve().parent.parent / "datos" / "demo.json"


class DatosDemoInvalidos(Exception):
    pass


def leer_datos_demo(ruta=ARCHIVO_DEMO):
    """Lee el JSON de la demo y valida que las referencias por nombre existan."""

    with open(ruta, encoding="utf-8") as archivo:
        datos = json.load(archivo)

    for clave in ("productos", "clientes", "ventas", "pagos"):
        if not isinstance(datos.get(clave), list):
            raise DatosDemoInvalidos(f'Falta la lista "{clave}"')

    productos = [p["nombre"] for p in datos["productos"]]
    clientes = [c["nombre"] for c in datos["clientes"]]

    for tipo, nombres in (("producto", productos), ("cliente", clientes)):
        repetidos = {n for n in nombres if nombres.count(n) > 1}
        if repetidos:
            raise DatosDemoInvalidos(f"Nombre de {tipo} repetido: {', '.join(sorted(repetidos))}")

    def revisar_cliente(nombre, donde, obligatorio):
        if nombre is None:
            if obligatorio:
                raise DatosDemoInvalidos(f"{donde}: falta el cliente")
        elif nombre not in clientes:
            raise DatosDemoInvalidos(f'{donde}: cliente desconocido "{nombre}"')

    for n, venta in enumerate(datos["ventas"], start=1):
        donde = f"Venta {n}"
        if venta["tipo_pago"] not in ("efectivo", "fiado"):
            raise DatosDemoInvalidos(f'{donde}: tipo de pago inválido "{venta["tipo_pago"]}"')
        revisar_cliente(venta.get("cliente"), donde, venta["tipo_pago"] == "fiado")
        if not venta["items"]:
            raise DatosDemoInvalidos(f"{donde}: no tiene productos")
        for item in venta["items"]:
            if item["producto"] not in productos:
                raise DatosDemoInvalidos(f'{donde}: producto desconocido "{item["producto"]}"')
            if item["cantidad"] <= 0:
                raise DatosDemoInvalidos(f"{donde}: la cantidad debe ser mayor que 0")

    for n, pago in enumerate(datos["pagos"], start=1):
        revisar_cliente(pago.get("cliente"), f"Pago {n}", True)

    return datos


def vaciar_base():
    for modelo in (DetalleVenta, Venta, Pago, Producto, Cliente):
        db.session.query(modelo).delete()
    db.session.commit()


def cargar_datos_demo(reiniciar=False):
    """Carga los datos de datos/demo.json.

    Sin reiniciar, solo carga si la base está vacía (arranque de la app).
    Con reiniciar=True, primero borra todo (comando flask cargar-demo).
    Devuelve True si cargó los datos.
    """

    datos = leer_datos_demo()

    if reiniciar:
        vaciar_base()
    elif Producto.query.first() or Cliente.query.first():
        return False

    ahora = datetime.today()
    inicio_hoy = ahora.replace(hour=0, minute=0, second=0, microsecond=0)

    def fecha(dias_atras):
        if dias_atras == 0:
            # que siga siendo "hoy" aunque recién haya pasado la medianoche
            return max(inicio_hoy, ahora - timedelta(hours=1))
        return ahora - timedelta(days=dias_atras)

    # Los ids son fijos: si dos procesos arrancan a la vez, el segundo
    # falla por id repetido en lugar de duplicar los datos.
    productos = {}
    for id, p in enumerate(datos["productos"], start=1):
        productos[p["nombre"]] = Producto(id=id, nombre=p["nombre"], precio=p["precio"], stock=p["stock"])

    clientes = {}
    for id, c in enumerate(datos["clientes"], start=1):
        clientes[c["nombre"]] = Cliente(id=id, nombre=c["nombre"], telefono=c.get("telefono"))

    db.session.add_all(list(productos.values()) + list(clientes.values()))

    for id, v in enumerate(datos["ventas"], start=1):
        detalles = [
            DetalleVenta(
                producto=productos[item["producto"]],
                cantidad=item["cantidad"],
                precio_unitario=productos[item["producto"]].precio,
            )
            for item in v["items"]
        ]
        db.session.add(Venta(
            id=id,
            fecha=fecha(v["dias_atras"]),
            cliente=clientes.get(v.get("cliente")),
            tipo_pago=v["tipo_pago"],
            total=sum(d.cantidad * d.precio_unitario for d in detalles),
            detalles=detalles,
        ))

    for id, p in enumerate(datos["pagos"], start=1):
        db.session.add(Pago(id=id, fecha=fecha(p["dias_atras"]), cliente=clientes[p["cliente"]], monto=p["monto"]))

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return False

    return True
