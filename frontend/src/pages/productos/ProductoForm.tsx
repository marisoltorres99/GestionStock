import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from 'react-bootstrap'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonVolver } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'

/** Alta y edición de productos (/productos/crear y /productos/editar/:id). */
export default function ProductoForm() {
  const { id } = useParams()
  const editando = id !== undefined
  const navegar = useNavigate()
  const mostrar = useMensajes()

  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [stock, setStock] = useState('')
  const [error, setError] = useState<string>()
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!editando) return
    api.productos
      .obtener(Number(id))
      .then(p => {
        setNombre(p.nombre)
        setPrecio(String(p.precio))
        setStock(String(p.stock))
      })
      .catch((e: Error) => setError(e.message))
  }, [editando, id])

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    setError(undefined)

    const datos = { nombre, precio: Number(precio), stock: Number(stock) }
    try {
      if (editando) await api.productos.modificar(Number(id), datos)
      else await api.productos.crear(datos)

      mostrar(editando ? 'Producto modificado correctamente' : 'Producto registrado correctamente')
      navegar('/productos')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <h1>{editando ? 'Editar producto' : 'Crear producto'}</h1>

      {error && <Alert variant="danger">{error}</Alert>}

      <form onSubmit={guardar}>
        <input
          type="text"
          className="form-control"
          placeholder="Nombre"
          value={nombre}
          onChange={e => setNombre(e.target.value)}
          maxLength={100}
          required
        />
        <br />
        <input
          type="number"
          step="0.01"
          min="0"
          className="form-control"
          placeholder="Precio"
          value={precio}
          onChange={e => setPrecio(e.target.value)}
          required
        />
        <br />
        <input
          type="number"
          step="1"
          min="0"
          className="form-control"
          placeholder="Stock"
          value={stock}
          onChange={e => setStock(e.target.value)}
          required
        />
        <br />
        <button className="btn btn-primary btn-responsive" type="submit" disabled={guardando}>
          {editando ? 'Actualizar' : 'Guardar'}
        </button>
      </form>

      <br />

      <BotonVolver a="/productos" />
    </>
  )
}
