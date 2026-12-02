import { useState, type FormEvent } from 'react'
import { Alert } from 'react-bootstrap'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../api/api'
import { BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'
import { useCarga } from '../../components/useCarga'

/** Registro de pagos. Acepta ?clienteId= para llegar con el cliente ya elegido. */
export default function PagoForm() {
  const navegar = useNavigate()
  const mostrar = useMensajes()
  const [parametros] = useSearchParams()

  const { datos: clientes, error: errorCarga, cargando } = useCarga(() => api.clientes.listar(), [])

  const [clienteId, setClienteId] = useState(parametros.get('clienteId') ?? '')
  const [monto, setMonto] = useState('')
  const [error, setError] = useState<string>()
  const [guardando, setGuardando] = useState(false)

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    setError(undefined)

    try {
      await api.pagos.crear({ clienteId: Number(clienteId), monto: Number(monto) })
      mostrar('Pago registrado correctamente')
      navegar('/pagos')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <h1>Registrar Pago</h1>

      {error && <Alert variant="danger">{error}</Alert>}

      <EstadoCarga cargando={cargando} error={errorCarga}>
        <form onSubmit={guardar}>
          <label className="form-label">Cliente:</label>
          <select className="form-select" value={clienteId} onChange={e => setClienteId(e.target.value)} required>
            <option value="">Seleccionar cliente</option>
            {clientes?.map(c => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <br />
          <label className="form-label">Monto:</label>
          <input
            type="number"
            className="form-control"
            step="0.01"
            min="0.01"
            value={monto}
            onChange={e => setMonto(e.target.value)}
            required
          />
          <br />
          <button className="btn btn-primary btn-responsive" type="submit" disabled={guardando}>
            Guardar Pago
          </button>
        </form>
      </EstadoCarga>

      <br />
      <BotonVolver a="/pagos" texto="Ver pagos" />
    </>
  )
}
