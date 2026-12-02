import { Link } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useCarga } from '../../components/useCarga'
import { formatoFecha, formatoMoneda } from '../../utils/formato'

export default function PagosLista() {
  const { datos: pagos, error, cargando } = useCarga(() => api.pagos.listar(), [])

  return (
    <>
      <h1>Pagos</h1>

      <Link className="btn btn-primary btn-responsive" to="/pagos/crear">
        Registrar pago
      </Link>

      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>ID</th>
                <th>Cliente</th>
                <th>Monto</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {pagos?.map(p => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>
                    <Link to={`/clientes/${p.clienteId}`}>{p.clienteNombre}</Link>
                  </td>
                  <td>{formatoMoneda(p.monto)}</td>
                  <td>{formatoFecha(p.fecha)}</td>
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
