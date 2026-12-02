import type {
  Cliente,
  ClienteDetalle,
  ClienteDeuda,
  ClienteGuardar,
  Dashboard,
  Pago,
  PagoCrear,
  Producto,
  ProductoGuardar,
  ProductoVendido,
  VentaCrear,
  VentaDetalle,
  VentaResumen,
  VentasDelDia,
} from './tipos'

/** Error de la API con el mensaje listo para mostrar al usuario. */
export class ApiError extends Error {
  status: number

  constructor(status: number, mensaje: string) {
    super(mensaje)
    this.status = status
  }
}

interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

/** Arma el mensaje a partir del ProblemDetails que devuelve el backend. */
async function mensajeDeError(respuesta: Response): Promise<string> {
  try {
    const problema = (await respuesta.json()) as ProblemDetails
    // Errores de validación de los DTO: se muestran todos.
    if (problema.errors) return Object.values(problema.errors).flat().join('. ')
    return problema.detail ?? problema.title ?? `Error ${respuesta.status}`
  } catch {
    return `Error ${respuesta.status}`
  }
}

async function pedir<T>(metodo: string, url: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`/api${url}`, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor')
  }

  if (!respuesta.ok) throw new ApiError(respuesta.status, await mensajeDeError(respuesta))
  if (respuesta.status === 204) return undefined as T
  return (await respuesta.json()) as T
}

const obtener = <T>(url: string) => pedir<T>('GET', url)

export const api = {
  dashboard: () => obtener<Dashboard>('/dashboard'),

  productos: {
    listar: () => obtener<Producto[]>('/productos'),
    obtener: (id: number) => obtener<Producto>(`/productos/${id}`),
    crear: (datos: ProductoGuardar) => pedir<Producto>('POST', '/productos', datos),
    modificar: (id: number, datos: ProductoGuardar) => pedir<Producto>('PUT', `/productos/${id}`, datos),
    eliminar: (id: number) => pedir<void>('DELETE', `/productos/${id}`),
  },

  clientes: {
    listar: () => obtener<Cliente[]>('/clientes'),
    obtener: (id: number) => obtener<ClienteDetalle>(`/clientes/${id}`),
    crear: (datos: ClienteGuardar) => pedir<Cliente>('POST', '/clientes', datos),
    modificar: (id: number, datos: ClienteGuardar) => pedir<Cliente>('PUT', `/clientes/${id}`, datos),
    eliminar: (id: number) => pedir<void>('DELETE', `/clientes/${id}`),
  },

  ventas: {
    listar: () => obtener<VentaResumen[]>('/ventas'),
    obtener: (id: number) => obtener<VentaDetalle>(`/ventas/${id}`),
    crear: (datos: VentaCrear) => pedir<VentaDetalle>('POST', '/ventas', datos),
  },

  pagos: {
    listar: () => obtener<Pago[]>('/pagos'),
    crear: (datos: PagoCrear) => pedir<Pago>('POST', '/pagos', datos),
  },

  informes: {
    ventasDelDia: () => obtener<VentasDelDia>('/informes/ventas-del-dia'),
    productosMasVendidos: () => obtener<ProductoVendido[]>('/informes/productos-mas-vendidos'),
    clientesConDeuda: () => obtener<ClienteDeuda[]>('/informes/clientes-con-deuda'),
  },
}

/** URL de descarga de un informe exportado; el navegador la abre directamente. */
export const urlExportar = (informe: string, formato: 'excel' | 'pdf') => `/api/informes/${informe}/${formato}`
