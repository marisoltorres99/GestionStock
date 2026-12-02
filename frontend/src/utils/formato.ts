const moneda = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const fecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** 1234.5 → "$ 1.234,50" */
export const formatoMoneda = (valor: number) => `$ ${moneda.format(valor)}`

/** Fecha ISO en UTC → "dd/mm/aaaa hh:mm" en la hora local del navegador. */
export const formatoFecha = (iso: string) => fecha.format(new Date(iso))
