import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ClienteDetalle from './pages/clientes/ClienteDetalle'
import ClienteForm from './pages/clientes/ClienteForm'
import ClientesLista from './pages/clientes/ClientesLista'
import Dashboard from './pages/Dashboard'
import { ClientesConDeuda, InformesIndex, ProductosMasVendidos, VentasDelDia } from './pages/informes/Informes'
import NoEncontrado from './pages/NoEncontrado'
import PagoForm from './pages/pagos/PagoForm'
import PagosLista from './pages/pagos/PagosLista'
import ProductoForm from './pages/productos/ProductoForm'
import ProductosLista from './pages/productos/ProductosLista'
import VentaDetalle from './pages/ventas/VentaDetalle'
import VentaForm from './pages/ventas/VentaForm'
import VentasLista from './pages/ventas/VentasLista'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />

          <Route path="productos" element={<ProductosLista />} />
          <Route path="productos/crear" element={<ProductoForm />} />
          <Route path="productos/editar/:id" element={<ProductoForm key="editar" />} />

          <Route path="clientes" element={<ClientesLista />} />
          <Route path="clientes/crear" element={<ClienteForm />} />
          <Route path="clientes/editar/:id" element={<ClienteForm key="editar" />} />
          <Route path="clientes/:id" element={<ClienteDetalle />} />

          <Route path="ventas" element={<VentasLista />} />
          <Route path="ventas/crear" element={<VentaForm />} />
          <Route path="ventas/:id" element={<VentaDetalle />} />

          <Route path="pagos" element={<PagosLista />} />
          <Route path="pagos/crear" element={<PagoForm />} />

          <Route path="informes" element={<InformesIndex />} />
          <Route path="informes/ventas-del-dia" element={<VentasDelDia />} />
          <Route path="informes/productos-mas-vendidos" element={<ProductosMasVendidos />} />
          <Route path="informes/clientes-con-deuda" element={<ClientesConDeuda />} />

          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
