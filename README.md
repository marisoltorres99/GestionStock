# Gestión de Stock

Sistema web de gestión de stock y ventas desarrollado con Python y Flask.
Permite administrar productos, clientes, ventas, pagos y reportes comerciales mediante una interfaz responsive.

> **Migración en curso:** hay una nueva versión con backend en **.NET 8** (ASP.NET Core Web API + EF Core + SQL Server) y frontend en **React** (Vite + TypeScript + Bootstrap) en las carpetas `backend/` y `frontend/`.

## ▶️ Ejecutar la versión .NET + React

Requisitos:

* .NET 8 SDK
* Node.js
* SQL Server. Por defecto usa SQL Server Express local (`.\SQLEXPRESS`) con autenticación de Windows. Para otra instancia, configura la conexión una sola vez, sin subirla al repositorio:

```bash
cd backend/GestionStock.Api
dotnet user-secrets set "ConnectionStrings:GestionStock" "Server=...;Database=GestionStock;User Id=...;Password=...;TrustServerCertificate=True"
```

```bash
# Backend: crea la base de datos al arrancar y queda en http://localhost:5080 (Swagger en /swagger)
cd backend
dotnet run --project GestionStock.Api --launch-profile http

# Frontend: en otra terminal, abre http://localhost:5173
cd frontend
npm install
npm run dev
```

Para producción, `npm run build` compila el frontend dentro de `backend/GestionStock.Api/wwwroot` y la API lo sirve en la misma URL.

El despliegue gratuito en Azure (App Service F1 + Azure SQL) se explica en [docs/DESPLIEGUE-AZURE.md](docs/DESPLIEGUE-AZURE.md).

---

# 🚀 Funcionalidades

## 📦 Gestión de Productos

* CRUD de productos
* Control de stock
* Validación de stock insuficiente

## 👥 Gestión de Clientes

* CRUD de clientes
* Historial de ventas
* Historial de pagos
* Cálculo automático de deuda

## 🛒 Gestión de Ventas

* Registro de ventas con múltiples productos
* Ventas en efectivo o fiadas
* Actualización automática de stock
* Validaciones de negocio

## 💳 Gestión de Pagos

* Registro de pagos de clientes
* Actualización automática de deuda

## 📊 Reportes

* Ventas del día
* Productos más vendidos
* Clientes con deuda
* Exportación de reportes a Excel y PDF

## 🎨 Interfaz

* Diseño responsive
* Navbar adaptable a dispositivos móviles
* Dashboard principal
* Alertas visuales y mensajes flash
* Modales de confirmación

---

# 🧱 Backend

* Python
* Flask
* Flask-SQLAlchemy
* Flask-Migrate
* SQLAlchemy ORM

---

# 🗄️ Base de Datos

* SQLite (desarrollo)
* PostgreSQL (deploy)

---

# 🎨 Frontend

* HTML
* CSS
* Bootstrap 5
* Jinja2

---

# 📄 Exportación de Reportes

* OpenPyXL (Excel)
* ReportLab (PDF)

---

# ☁️ Deploy

* Render

---

# 🔧 Herramientas

* Git & GitHub
* Visual Studio Code
* Entorno virtual (venv)

---

# 📱 Características

* Responsive Design
* Arquitectura modular con Blueprints
* Templates reutilizables con base.html
* Manejo de relaciones entre entidades
* Validaciones backend/frontend

---
