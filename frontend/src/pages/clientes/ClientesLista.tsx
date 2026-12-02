import { Link } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonEliminar, BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'
import { useCarga } from '../../components/useCarga'

export default function ClientesLista() {
  const { datos: clientes, error, cargando, recargar } = useCarga(() => api.clientes.listar(), [])
  const mostrar = useMensajes()

  const eliminar = async (id: number) => {
    try {
      await api.clientes.eliminar(id)
      mostrar('Cliente eliminado correctamente')
      recargar()
    } catch (e) {
      mostrar((e as Error).message, 'danger')
    }
  }

  return (
    <>
      <h1>Clientes</h1>

      <Link className="btn btn-primary btn-responsive" to="/clientes/crear">
        Nuevo cliente
      </Link>

      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientes?.map(c => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td>{c.nombre}</td>
                  <td>{c.telefono}</td>
                  <td>
                    <div className="d-flex gap-2 flex-wrap">
                      <Link className="btn btn-warning btn-responsive btn-acciones" to={`/clientes/editar/${c.id}`}>
                        Editar
                      </Link>
                      <BotonEliminar
                        descripcion={
                          <>
                            al cliente <strong>{c.nombre}</strong>
                          </>
                        }
                        onConfirmar={() => eliminar(c.id)}
                      />
                      <Link className="btn btn-primary btn-responsive btn-acciones" to={`/clientes/${c.id}`}>
                        Ver detalle
                      </Link>
                    </div>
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
