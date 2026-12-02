import { useState, type FormEvent } from 'react'
import { Alert } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api/api'
import type { TipoPago } from '../../api/tipos'
import { BotonVolver, EstadoCarga } from '../../components/Comunes'
import { useMensajes } from '../../components/Mensajes'
import { useCarga } from '../../components/useCarga'
import { formatoMoneda } from '../../utils/formato'

export default function VentaForm() {
  const navegar = useNavigate()
  const mostrar = useMensajes()

  const carga = useCarga(() => Promise.all([api.clientes.listar(), api.productos.listar()]), [])
  const [clientes, productos] = carga.datos ?? [[], []]

  const [clienteId, setClienteId] = useState('')
  const [tipoPago, setTipoPago] = useState<TipoPago>('efectivo')
  const [cantidades, setCantidades] = useState<Record<number, number>>({})
  const [error, setError] = useState<string>()
  const [guardando, setGuardando] = useState(false)

  const total = productos.reduce((suma, p) => suma + p.precio * (cantidades[p.id] ?? 0), 0)

  const cambiarCantidad = (productoId: number, valor: string) =>
    setCantidades(c => ({ ...c, [productoId]: Math.max(0, Math.trunc(Number(valor) || 0)) }))

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setError(undefined)

    const items = Object.entries(cantidades)
      .filter(([, cantidad]) => cantidad > 0)
      .map(([productoId, cantidad]) => ({ productoId: Number(productoId), cantidad }))

    if (items.length === 0) return setError('No seleccionaste productos')
    if (tipoPago === 'fiado' && !clienteId) return setError('Las ventas fiadas requieren un cliente')

    setGuardando(true)
    try {
      await api.ventas.crear({ clienteId: clienteId ? Number(clienteId) : null, tipoPago, items })
      mostrar('Venta registrada correctamente')
      navegar('/ventas')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <h1>Crear Venta</h1>

      {error && <Alert variant="danger">{error}</Alert>}

      <EstadoCarga cargando={carga.cargando} error={carga.error}>
        <form onSubmit={guardar}>
          <label className="form-label">Cliente:</label>
          <select className="form-select" value={clienteId} onChange={e => setClienteId(e.target.value)}>
            <option value="">-- Venta sin cliente --</option>
            {clientes.map(c => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>

          <h3 className="mt-3">Productos</h3>
          <div className="table-responsive">
            <table className="table table-striped table-hover">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {productos.map(p => (
                  <tr key={p.id}>
                    <td>{p.nombre}</td>
                    <td>{formatoMoneda(p.precio)}</td>
                    <td>{p.stock}</td>
                    <td>
                      {p.stock > 0 ? (
                        <input
                          className="form-control"
                          type="number"
                          min="0"
                          max={p.stock}
                          value={cantidades[p.id] ?? 0}
                          onChange={e => cambiarCantidad(p.id, e.target.value)}
                        />
                      ) : (
                        <span>Sin stock</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4>Total: {formatoMoneda(total)}</h4>

          <label className="form-label">Tipo de pago:</label>
          <select className="form-select" value={tipoPago} onChange={e => setTipoPago(e.target.value as TipoPago)} required>
            <option value="efectivo">Efectivo</option>
            <option value="fiado">Fiado</option>
          </select>
          <br />
          <button className="btn btn-primary btn-responsive" type="submit" disabled={guardando}>
            Guardar venta
          </button>
        </form>
      </EstadoCarga>

      <br />
      <BotonVolver a="/ventas" />
    </>
  )
}
