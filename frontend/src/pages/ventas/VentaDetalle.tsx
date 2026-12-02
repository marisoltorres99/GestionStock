import { Link, useParams } from 'react-router-dom'
import { api } from '../../api/api'
import { BadgeTipoPago, BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useCarga } from '../../components/useCarga'
import { formatoFecha, formatoMoneda } from '../../utils/formato'

export default function VentaDetalle() {
  const id = Number(useParams().id)
  const { datos: venta, error, cargando } = useCarga(() => api.ventas.obtener(id), [id])

  return (
    <>
      <h1>Detalle de Venta</h1>

      <EstadoCarga cargando={cargando} error={error}>
        {venta && (
          <>
            <p>
              <strong>ID:</strong> {venta.id}
            </p>
            <p>
              <strong>Fecha:</strong> {formatoFecha(venta.fecha)}
            </p>
            <p>
              <strong>Cliente:</strong>{' '}
              {venta.clienteId ? <Link to={`/clientes/${venta.clienteId}`}>{venta.clienteNombre}</Link> : 'Venta ocasional'}
            </p>
            <p>
              <strong>Tipo de pago:</strong> <BadgeTipoPago tipo={venta.tipoPago} />
            </p>

            <h3>Productos</h3>
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unitario</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {venta.detalles.map(d => (
                    <tr key={d.productoId}>
                      <td>{d.productoNombre}</td>
                      <td>{d.cantidad}</td>
                      <td>{formatoMoneda(d.precioUnitario)}</td>
                      <td>{formatoMoneda(d.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3>Total: {formatoMoneda(venta.total)}</h3>
          </>
        )}
      </EstadoCarga>

      <BotonVolver a="/ventas" />
    </>
  )
}
