import { Link } from 'react-router-dom'
import { api, urlExportar } from '../../api/api'
import { EstadoCarga } from '../../components/Comunes'
import { useCarga } from '../../components/useCarga'
import { formatoFecha, formatoMoneda } from '../../utils/formato'

export function InformesIndex() {
  return (
    <>
      <h2>Emitir informe de:</h2>
      <hr />
      <div className="d-flex gap-2 flex-wrap">
        <Link className="btn btn-primary btn-responsive" to="/informes/ventas-del-dia">
          Ventas diarias
        </Link>
        <Link className="btn btn-primary btn-responsive" to="/informes/productos-mas-vendidos">
          Productos más vendidos
        </Link>
        <Link className="btn btn-primary btn-responsive" to="/informes/clientes-con-deuda">
          Clientes con deudas
        </Link>
      </div>
    </>
  )
}

/** Botones de exportación (PDF / Excel) y volver; `informe` es el segmento de la URL de la API. */
function Acciones({ informe }: { informe: string }) {
  return (
    <div className="d-flex gap-2 flex-wrap">
      <a className="btn btn-danger btn-responsive" href={urlExportar(informe, 'pdf')}>
        Exportar PDF
      </a>
      <a className="btn btn-success btn-responsive" href={urlExportar(informe, 'excel')}>
        Exportar Excel
      </a>
      <Link className="btn btn-secondary btn-responsive" to="/informes">
        Volver
      </Link>
    </div>
  )
}

export function VentasDelDia() {
  const { datos, error, cargando } = useCarga(() => api.informes.ventasDelDia(), [])

  return (
    <>
      <h1>Reporte Ventas del Día</h1>
      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        {datos && (
          <>
            <h3>Total vendido hoy: {formatoMoneda(datos.totalRecaudado)}</h3>
            <h3>Cantidad de ventas: {datos.cantidadVentas}</h3>
            <hr />
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead>
                  <tr>
                    <th>ID Venta</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Tipo Pago</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.ventas.map(v => (
                    <tr key={v.id}>
                      <td>
                        <Link to={`/ventas/${v.id}`}>{v.id}</Link>
                      </td>
                      <td>{formatoFecha(v.fecha)}</td>
                      <td>{v.clienteNombre ?? 'Consumidor Final'}</td>
                      <td>{v.tipoPago}</td>
                      <td>{formatoMoneda(v.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </EstadoCarga>

      <Acciones informe="ventas-del-dia" />
    </>
  )
}

export function ProductosMasVendidos() {
  const { datos, error, cargando } = useCarga(() => api.informes.productosMasVendidos(), [])

  return (
    <>
      <h1>Reporte Productos Más Vendidos</h1>
      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>#</th>
                <th>Producto</th>
                <th>Cantidad Vendida</th>
              </tr>
            </thead>
            <tbody>
              {datos?.map((p, i) => (
                <tr key={p.productoId}>
                  <td>{i + 1}</td>
                  <td>{p.nombre}</td>
                  <td>{p.cantidadVendida} unidades</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EstadoCarga>

      <Acciones informe="productos-mas-vendidos" />
    </>
  )
}

export function ClientesConDeuda() {
  const { datos, error, cargando } = useCarga(() => api.informes.clientesConDeuda(), [])

  return (
    <>
      <h1>Clientes con Deuda</h1>
      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Monto Ventas Fiadas</th>
                <th>Monto Pagos</th>
                <th>Deuda</th>
              </tr>
            </thead>
            <tbody>
              {datos?.map(c => (
                <tr key={c.clienteId}>
                  <td>
                    <Link to={`/clientes/${c.clienteId}`}>{c.nombre}</Link>
                  </td>
                  <td>{formatoMoneda(c.montoVentasFiadas)}</td>
                  <td>{formatoMoneda(c.montoPagos)}</td>
                  <td>{formatoMoneda(c.deuda)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EstadoCarga>

      <Acciones informe="clientes-con-deuda" />
    </>
  )
}
