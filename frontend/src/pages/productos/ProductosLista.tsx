import { Link } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonEliminar, BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'
import { useCarga } from '../../components/useCarga'
import { formatoMoneda } from '../../utils/formato'

export default function ProductosLista() {
  const { datos: productos, error, cargando, recargar } = useCarga(() => api.productos.listar(), [])
  const mostrar = useMensajes()

  const eliminar = async (id: number) => {
    try {
      await api.productos.eliminar(id)
      mostrar('Producto eliminado correctamente')
      recargar()
    } catch (e) {
      mostrar((e as Error).message, 'danger')
    }
  }

  return (
    <>
      <h1>Productos</h1>

      <Link className="btn btn-primary btn-responsive" to="/productos/crear">
        Nuevo producto
      </Link>

      <hr />

      <EstadoCarga cargando={cargando} error={error}>
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productos?.map(p => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.nombre}</td>
                  <td>{formatoMoneda(p.precio)}</td>
                  <td>{p.stock === 0 ? <span className="badge bg-danger">Sin stock</span> : p.stock}</td>
                  <td>
                    <div className="d-flex gap-2 flex-wrap">
                      <Link className="btn btn-warning btn-responsive btn-acciones" to={`/productos/editar/${p.id}`}>
                        Editar
                      </Link>
                      <BotonEliminar
                        descripcion={
                          <>
                            el producto <strong>{p.nombre}</strong>
                          </>
                        }
                        onConfirmar={() => eliminar(p.id)}
                      />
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
