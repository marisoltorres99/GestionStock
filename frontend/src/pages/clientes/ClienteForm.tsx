import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from 'react-bootstrap'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonVolver } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'

/** Alta y edición de clientes (/clientes/crear y /clientes/editar/:id). */
export default function ClienteForm() {
  const { id } = useParams()
  const editando = id !== undefined
  const navegar = useNavigate()
  const mostrar = useMensajes()

  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [error, setError] = useState<string>()
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!editando) return
    api.clientes
      .obtener(Number(id))
      .then(c => {
        setNombre(c.nombre)
        setTelefono(c.telefono ?? '')
      })
      .catch((e: Error) => setError(e.message))
  }, [editando, id])

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    setError(undefined)

    const datos = { nombre, telefono: telefono || null }
    try {
      if (editando) await api.clientes.modificar(Number(id), datos)
      else await api.clientes.crear(datos)

      mostrar(editando ? 'Cliente modificado correctamente' : 'Cliente registrado correctamente')
      navegar('/clientes')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <h1>{editando ? 'Editar cliente' : 'Crear cliente'}</h1>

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
          type="text"
          className="form-control"
          placeholder="Teléfono"
          value={telefono}
          onChange={e => setTelefono(e.target.value)}
          maxLength={50}
        />
        <hr />
        <button type="submit" className="btn btn-primary btn-responsive" disabled={guardando}>
          {editando ? 'Actualizar' : 'Guardar'}
        </button>
      </form>

      <br />

      <BotonVolver a="/clientes" />
    </>
  )
}
