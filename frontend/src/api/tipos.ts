// Tipos que devuelve y recibe la API (espejo de backend/GestionStock.Api/Dtos/Dtos.cs).
// Las fechas llegan como texto ISO en UTC.

export type TipoPago = 'efectivo' | 'fiado'

export interface Producto {
  id: number
  nombre: string
  precio: number
  stock: number
}

export interface ProductoGuardar {
  nombre: string
  precio: number
  stock: number
}

export interface Cliente {
  id: number
  nombre: string
  telefono: string | null
}

export interface ClienteGuardar {
  nombre: string
  telefono: string | null
}

export interface EstadoCuenta {
  montoVentasFiadas: number
  montoPagos: number
  deuda: number
}

export interface ClienteDetalle extends Cliente {
  estadoCuenta: EstadoCuenta
  ventas: VentaResumen[]
  pagos: Pago[]
}

export interface VentaResumen {
  id: number
  fecha: string
  tipoPago: TipoPago
  total: number
  clienteId: number | null
  clienteNombre: string | null
}

export interface DetalleVenta {
  productoId: number
  productoNombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

export interface VentaDetalle extends VentaResumen {
  detalles: DetalleVenta[]
}

export interface VentaCrear {
  clienteId: number | null
  tipoPago: TipoPago
  items: { productoId: number; cantidad: number }[]
}

export interface Pago {
  id: number
  clienteId: number
  clienteNombre: string
  monto: number
  fecha: string
}

export interface PagoCrear {
  clienteId: number
  monto: number
}

export interface Dashboard {
  totalClientes: number
  totalProductos: number
  totalVentas: number
  ventasHoy: number
  recaudacionMes: number
}

export interface VentasDelDia {
  totalRecaudado: number
  cantidadVentas: number
  ventas: VentaResumen[]
}

export interface ProductoVendido {
  productoId: number
  nombre: string
  cantidadVendida: number
}

export interface ClienteDeuda {
  clienteId: number
  nombre: string
  montoVentasFiadas: number
  montoPagos: number
  deuda: number
}
