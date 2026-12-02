import { useState } from 'react'
import { Container, Nav, Navbar } from 'react-bootstrap'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { MensajesProvider } from './Mensajes'

const secciones = [
  { a: '/clientes', texto: 'Clientes' },
  { a: '/productos', texto: 'Productos' },
  { a: '/ventas', texto: 'Ventas' },
  { a: '/pagos', texto: 'Pagos' },
  { a: '/informes', texto: 'Informes' },
]

export default function Layout() {
  const [expandido, setExpandido] = useState(false)

  return (
    <>
      <Navbar bg="dark" data-bs-theme="dark" expand="lg" expanded={expandido} onToggle={setExpandido}>
        <Container fluid>
          <Navbar.Brand as={Link} to="/" onClick={() => setExpandido(false)}>
            Gestión de Stock
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="navegacion" />
          <Navbar.Collapse id="navegacion">
            <Nav className="ms-auto">
              {secciones.map(s => (
                <Nav.Link key={s.a} as={NavLink} to={s.a} onClick={() => setExpandido(false)}>
                  {s.texto}
                </Nav.Link>
              ))}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <MensajesProvider>
        <div className="container mt-4 contenido-principal">
          <Outlet />
        </div>
      </MensajesProvider>
    </>
  )
}
