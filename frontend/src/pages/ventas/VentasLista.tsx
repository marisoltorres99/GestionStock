import { Link } from 'react-router-dom'
import { api } from '../../api/api'
import { BadgeTipoPago, BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useCarga } from '../../components/useCarga'
import { formatoFecha, formatoMoneda } from '../../utils/formato'

export default function VentasLista() {
  const { datos: ventas, error, cargando } = useCarga(() => api.ventas.listar(), [])

  return (
    <>
      <h1>Ventas</h1>

      <Link className="btn btn-primary btn-responsive" to="/ventas/crear">
        Nueva venta
      </Link>

      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Tipo de Pago</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ventas?.map(v => (
                <tr key={v.id}>
                  <td>{v.id}</td>
                  <td>{formatoFecha(v.fecha)}</td>
                  <td>
                    <BadgeTipoPago tipo={v.tipoPago} />
                  </td>
                  <td>{v.clienteNombre ?? 'Venta ocasional'}</td>
                  <td>{formatoMoneda(v.total)}</td>
                  <td>
                    <Link className="btn btn-primary btn-responsive" to={`/ventas/${v.id}`}>
                      Ver detalle
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EstadoCarga>

      <BotonVolver a="/" />
    </>
  )
}
