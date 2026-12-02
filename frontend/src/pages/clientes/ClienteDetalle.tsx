import { Link, useParams } from 'react-router-dom'
import { api } from '../../api/api'
import { BadgeTipoPago, BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useCarga } from '../../components/useCarga'
import { formatoFecha, formatoMoneda } from '../../utils/formato'

function Deuda({ deuda }: { deuda: number }) {
  if (deuda > 0) return <span className="text-danger fw-bold">{formatoMoneda(deuda)}</span>
  if (deuda < 0) return <span className="text-primary fw-bold">Saldo a favor: {formatoMoneda(-deuda)}</span>
  return <span className="text-success fw-bold">Sin deuda</span>
}

export default function ClienteDetalle() {
  const id = Number(useParams().id)
  const { datos: cliente, error, cargando } = useCarga(() => api.clientes.obtener(id), [id])

  return (
    <>
      <h1>Detalle Cliente</h1>
      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        {cliente && (
          <>
            <h2>{cliente.nombre}</h2>
            <p>
              <strong>Teléfono:</strong> {cliente.telefono}
            </p>

            <hr />

            <h3>Estado de Cuenta</h3>
            <p>
              <strong>Total ventas fiadas:</strong> {formatoMoneda(cliente.estadoCuenta.montoVentasFiadas)}
            </p>
            <p>
              <strong>Total pagos realizados:</strong> {formatoMoneda(cliente.estadoCuenta.montoPagos)}
            </p>
            <p>
              <strong>Deuda actual:</strong> <Deuda deuda={cliente.estadoCuenta.deuda} />
            </p>

            <h3>Ventas realizadas</h3>
            <div className="table-responsive">
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo Pago</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cliente.ventas.map(v => (
                    <tr key={v.id}>
                      <td>{formatoFecha(v.fecha)}</td>
                      <td>
                        <BadgeTipoPago tipo={v.tipoPago} />
                      </td>
                      <td>{formatoMoneda(v.total)}</td>
                      <td>
                        <Link to={`/ventas/${v.id}`}>Ver detalle</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mt-4">Pagos realizados</h3>
            <div className="table-responsive">
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {cliente.pagos.map(p => (
                    <tr key={p.id}>
                      <td>{formatoFecha(p.fecha)}</td>
                      <td>{formatoMoneda(p.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <hr />

            <Link className="btn btn-primary btn-responsive" to={`/pagos/crear?clienteId=${cliente.id}`}>
              Registrar pago
            </Link>
            <br />
            <br />
          </>
        )}
      </EstadoCarga>

      <BotonVolver a="/clientes" />
    </>
  )
}
