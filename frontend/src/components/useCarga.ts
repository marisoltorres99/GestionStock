import { useCallback, useEffect, useState } from 'react'

interface Carga<T> {
  datos: T | undefined
  error: string | undefined
  cargando: boolean
  recargar: () => void
}

/**
 * Ejecuta una llamada a la API al montar el componente (y cuando cambian las dependencias).
 * Ejemplo: const { datos, error, cargando } = useCarga(() => api.productos.listar(), [])
 */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: unknown[]): Carga<T> {
  const [datos, setDatos] = useState<T>()
  const [error, setError] = useState<string>()
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)

  // La función se recrea en cada render; solo se vuelve a cargar si cambian las dependencias.
  const cargarMemo = useCallback(cargar, dependencias)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(undefined)

    cargarMemo()
      .then(d => vigente && setDatos(d))
      .catch((e: Error) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false))

    return () => {
      vigente = false
    }
  }, [cargarMemo, version])

  return { datos, error, cargando, recargar: () => setVersion(v => v + 1) }
}
