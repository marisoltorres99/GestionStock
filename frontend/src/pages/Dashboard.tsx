import { api } from '../api/api'
import { EstadoCarga } from '../components/Comunes'
import { useCarga } from '../components/useCarga'
import { formatoMoneda } from '../utils/formato'

function Tarjeta({ clase, icono, titulo, valor }: { clase: string; icono: string; titulo: string; valor: string | number }) {
  return (
    <div className={`card ${clase} shadow-sm h-100`}>
      <div className="card-body">
        <h5 className="card-title">
          <i className={`bi ${icono}`}></i>
          {titulo}
        </h5>
        <h2>{valor}</h2>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { datos, error, cargando } = useCarga(() => api.dashboard(), [])

  return (
    <>
      <h1 className="mb-4">Dashboard</h1>

      <EstadoCarga cargando={cargando} error={error}>
        {datos && (
          <div className="row g-4">
            <div className="col-md-6 col-lg-3">
              <Tarjeta clase="bg-primary text-white" icono="bi-people-fill" titulo="Clientes" valor={datos.totalClientes} />
            </div>
            <div className="col-md-6 col-lg-3">
              <Tarjeta clase="bg-success text-white" icono="bi-box-seam" titulo="Productos" valor={datos.totalProductos} />
            </div>
            <div className="col-md-6 col-lg-3">
              <Tarjeta clase="bg-warning text-dark" icono="bi-cart-fill" titulo="Ventas" valor={datos.totalVentas} />
            </div>
            <div className="col-md-6 col-lg-3">
              <Tarjeta clase="bg-info text-dark" icono="bi-graph-up-arrow" titulo="Ventas Hoy" valor={datos.ventasHoy} />
            </div>
            <div className="col-12">
              <Tarjeta
                clase="bg-dark text-white"
                icono="bi-cash-stack"
                titulo="Recaudación del Mes"
                valor={formatoMoneda(datos.recaudacionMes)}
              />
            </div>
          </div>
        )}
      </EstadoCarga>
    </>
  )
}
