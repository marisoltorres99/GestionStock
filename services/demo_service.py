from datetime import datetime, timedelta

from sqlalchemy.exc import IntegrityError

from models.db import db
from models.cliente import Cliente
from models.detalle_venta import DetalleVenta
from models.pago import Pago
from models.producto import Producto
from models.venta import Venta

# (nombre, precio, stock)
PRODUCTOS = [
    ("Yerba mate 1 kg", 4500, 24),
    ("Azúcar 1 kg", 1300, 40),
    ("Leche entera 1 L", 1600, 30),
    ("Fideos 500 g", 1200, 35),
    ("Aceite de girasol 900 ml", 3200, 12),
    ("Galletitas surtidas", 1800, 18),
    ("Gaseosa cola 2,25 L", 3500, 15),
    ("Detergente 750 ml", 2400, 3),
]

# (nombre, telefono)
CLIENTES = [
    ("Ana Ejemplo", "11 5555-0101"),
    ("Bruno Ejemplo", "11 5555-0102"),
    ("Carla Ejemplo", "11 5555-0103"),
    ("Diego Ejemplo", "11 5555-0104"),
]

# (días atrás, cliente o None, tipo de pago, [(producto, cantidad), ...])
# Clientes y productos se indican por su posición en las listas, desde 1.
VENTAS = [
    (12, 1, "fiado", [(1, 2), (2, 2), (3, 4)]),
    (9, None, "efectivo", [(7, 2), (6, 3)]),
    (7, 2, "fiado", [(5, 2), (4, 4)]),
    (5, 3, "efectivo", [(1, 1), (6, 2)]),
    (3, 4, "fiado", [(3, 6), (2, 1)]),
    (1, None, "efectivo", [(8, 1), (4, 3)]),
    (0, None, "efectivo", [(7, 1), (6, 1)]),
    (0, 1, "fiado", [(1, 1), (3, 2)]),
    (0, 3, "efectivo", [(5, 1), (2, 2), (4, 2)]),
]

# (días atrás, cliente, monto)
PAGOS = [
    (6, 1, 10000),
    (2, 4, 10900),
    (0, 2, 5000),
]


def cargar_datos_demo():
    """Carga datos de ejemplo si la base de la demo está vacía."""

    if Producto.query.first() or Cliente.query.first():
        return

    ahora = datetime.today()
    inicio_hoy = ahora.replace(hour=0, minute=0, second=0, microsecond=0)

    def fecha(dias):
        if dias == 0:
            # que siga siendo "hoy" aunque recién haya pasado la medianoche
            return max(inicio_hoy, ahora - timedelta(hours=1))
        return ahora - timedelta(days=dias)

    # Los ids son fijos: si dos procesos arrancan a la vez, el segundo
    # falla por id repetido en lugar de duplicar los datos.
    for id, (nombre, precio, stock) in enumerate(PRODUCTOS, start=1):
        db.session.add(Producto(id=id, nombre=nombre, precio=precio, stock=stock))

    for id, (nombre, telefono) in enumerate(CLIENTES, start=1):
        db.session.add(Cliente(id=id, nombre=nombre, telefono=telefono))

    for id, (dias, cliente_id, tipo_pago, items) in enumerate(VENTAS, start=1):
        detalles = [
            DetalleVenta(
                producto_id=producto_id,
                cantidad=cantidad,
                precio_unitario=PRODUCTOS[producto_id - 1][1],
            )
            for producto_id, cantidad in items
        ]
        db.session.add(Venta(
            id=id,
            fecha=fecha(dias),
            cliente_id=cliente_id,
            tipo_pago=tipo_pago,
            total=sum(d.cantidad * d.precio_unitario for d in detalles),
            detalles=detalles,
        ))

    for id, (dias, cliente_id, monto) in enumerate(PAGOS, start=1):
        db.session.add(Pago(id=id, fecha=fecha(dias), cliente_id=cliente_id, monto=monto))

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
