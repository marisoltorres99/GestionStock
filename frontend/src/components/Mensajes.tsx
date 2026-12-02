import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Alert } from 'react-bootstrap'

// Mensajes de aviso (equivalentes a los flash de Flask). Se pueden mostrar
// justo antes de navegar: el contenedor vive en el Layout y no se desmonta.

type Variante = 'success' | 'danger' | 'warning' | 'info'

interface Mensaje {
  id: number
  texto: string
  variante: Variante
}

type Mostrar = (texto: string, variante?: Variante) => void

const MensajesContext = createContext<Mostrar>(() => {})

let siguienteId = 1

export function MensajesProvider({ children }: { children: ReactNode }) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([])

  const cerrar = useCallback((id: number) => setMensajes(m => m.filter(x => x.id !== id)), [])

  const mostrar = useCallback<Mostrar>(
    (texto, variante = 'success') => {
      const id = siguienteId++
      setMensajes(m => [...m, { id, texto, variante }])
      // Los avisos de éxito se cierran solos; los errores quedan hasta que se cierran.
      if (variante === 'success') setTimeout(() => cerrar(id), 4000)
    },
    [cerrar],
  )

  return (
    <MensajesContext.Provider value={mostrar}>
      <div className="container mt-3">
        {mensajes.map(m => (
          <Alert key={m.id} variant={m.variante} dismissible onClose={() => cerrar(m.id)}>
            {m.texto}
          </Alert>
        ))}
      </div>
      {children}
    </MensajesContext.Provider>
  )
}

export const useMensajes = () => useContext(MensajesContext)
