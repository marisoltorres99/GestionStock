import { useState, type ReactNode } from 'react'
import { Alert, Button, Modal, Spinner } from 'react-bootstrap'
import { Link } from 'react-router-dom'

/** Muestra un spinner mientras carga, el error si falla, o el contenido. */
export function EstadoCarga({
  cargando,
  error,
  children,
}: {
  cargando: boolean
  error: string | undefined
  children: ReactNode
}) {
  if (cargando)
    return (
      <div className="text-center my-4">
        <Spinner animation="border" role="status" />
      </div>
    )
  if (error) return <Alert variant="danger">{error}</Alert>
  return <>{children}</>
}

export function BotonVolver({ a, texto = 'Volver' }: { a: string; texto?: string }) {
  return (
    <Link className="btn btn-secondary btn-responsive" to={a}>
      {texto}
    </Link>
  )
}

/** Botón "Eliminar" que pide confirmación en un modal antes de ejecutar la acción. */
export function BotonEliminar({ descripcion, onConfirmar }: { descripcion: ReactNode; onConfirmar: () => Promise<void> }) {
  const [abierto, setAbierto] = useState(false)
  const [procesando, setProcesando] = useState(false)

  const confirmar = async () => {
    setProcesando(true)
    try {
      await onConfirmar()
    } finally {
      setProcesando(false)
      setAbierto(false)
    }
  }

  return (
    <>
      <Button variant="danger" className="btn-responsive btn-acciones" onClick={() => setAbierto(true)}>
        Eliminar
      </Button>

      <Modal show={abierto} onHide={() => setAbierto(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que querés eliminar {descripcion}?</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setAbierto(false)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirmar} disabled={procesando}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export function BadgeTipoPago({ tipo }: { tipo: string }) {
  return tipo === 'efectivo' ? (
    <span className="badge bg-success">Efectivo</span>
  ) : (
    <span className="badge bg-warning text-dark">Fiado</span>
  )
}
