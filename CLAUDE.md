# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

GestionStock is a small-business stock and sales management app. The UI, code identifiers and comments are in Spanish. It manages Productos, Clientes, Ventas (cash or "fiado"/credit), Pagos, and Informes (reports) that can be exported to Excel and PDF.

The app is being migrated from Flask to **.NET 8 + React**. Both versions currently coexist in the repo:
- `backend/` + `frontend/`: the new version. New work goes here.
- `app.py`, `models/`, `routes/`, `services/`, `templates/`, `static/`: the original Flask version, kept as the reference for behaviour until the migration is finished.

# New version (.NET 8 + React)

## Commands

Backend (from `backend/`):
- `dotnet build`
- `dotnet run --project GestionStock.Api --launch-profile http`: API on http://localhost:5080, Swagger at `/swagger`.
- `dotnet tool restore`: installs the local `dotnet-ef` tool (`.config/dotnet-tools.json`).
- `dotnet ef migrations add <Nombre> --project GestionStock.Api -o Data/Migrations`: run after changing a model or `AppDbContext`.

Pending migrations are applied automatically at startup (`Database.Migrate()` in `Program.cs`), which also creates the database if it doesn't exist.

Frontend (from `frontend/`):
- `npm install`
- `npm run dev`: Vite dev server. It proxies `/api` to http://localhost:5080, so the backend must be running.
- `npm run build`: type-checks with `tsc`, then builds into `backend/GestionStock.Api/wwwroot` (gitignored). In production, the API serves the frontend from there, with a fallback to `index.html` for client-side routes.
- `npm run lint`: runs oxlint.

There are no tests yet.

## Configuration

- **Database:** SQL Server (`Microsoft.EntityFrameworkCore.SqlServer`), connection string `ConnectionStrings:GestionStock`.
  - `appsettings.json` points to local SQL Server Express (`.\SQLEXPRESS`, Windows auth).
  - To use another instance locally, run `dotnet user-secrets set "ConnectionStrings:GestionStock" "..."` from `backend/GestionStock.Api`. Never commit passwords.
  - In Azure it comes from the Web App's connection strings (name `GestionStock`, type `SQLAzure`).
- **Time zone:** the `ZonaHoraria` setting (IANA id, default `America/Argentina/Buenos_Aires`) defines what "today" and "this month" mean in the dashboard and reports.
- **QuestPDF:** used under the Community license, set in `Program.cs`.

## Deployment (Azure, free tier)

The app deploys to Azure App Service (Free F1) as a single web app: the API serves the built frontend. The database is Azure SQL Database (free offer, auto-pause when the monthly limit runs out). Step-by-step setup is in `docs/DESPLIEGUE-AZURE.md`.

`.github/workflows/desplegar-azure.yml` builds the frontend, runs `dotnet publish` and deploys on every push to `main` or `migracion-dotnet-react`. It is skipped until the `AZURE_WEBAPP_NAME` repo variable exists; it also needs the `AZURE_WEBAPP_PUBLISH_PROFILE` secret.

`scripts/migrar_datos_flask.py` copies the Flask data (SQLite or PostgreSQL) into the new SQL Server database, keeping ids. It uses `pyodbc` and an ODBC connection string, runs as a dry run (rollback) unless `--aplicar` is passed, and requires an empty destination.

`EnableRetryOnFailure` is on, because the serverless Azure SQL database pauses when idle. Any manual transaction must therefore run inside `Database.CreateExecutionStrategy().ExecuteAsync(...)`, as `VentaService` does; otherwise EF throws.

## Backend architecture (`backend/GestionStock.Api`)

- **Controllers/**
  - Thin `[ApiController]`s under `/api/<entidad>` (`productos`, `clientes`, `ventas`, `pagos`). They query `AppDbContext` directly and project to DTO records.
  - `InformesController` serves `/api/dashboard` and `/api/informes/*`. Each report has three routes: JSON, `/excel` and `/pdf`. All three use the same `InformeService` query, and both exports share one `TablaExportable` builder.
- **Services/**
  - `VentaService.CrearAsync`: the sale flow. It runs in one transaction: validates the input, merges repeated productos, checks and decrements stock, stores `PrecioUnitario` and computes `Total`.
  - `DeudaService`: the single source of truth for debt (fiado ventas − pagos). A negative result means the cliente has a credit balance.
  - `InformeService`: dashboard and report queries.
  - `ExportService`: generic Excel (ClosedXML) and PDF (QuestPDF) generation from a `TablaExportable`.
  - `RelojService`: computes UTC ranges for "today" and "this month" in the business time zone.
- **Errores/**
  - Business code throws `ReglaNegocioException` (→ 400), `NoEncontradoException` (→ 404) or `ConflictoException` (→ 409).
  - `ManejadorErrores` turns these into ProblemDetails, with the message in `title`.
  - DTO validation errors come from `[ApiController]` as ValidationProblemDetails (`errors`).
- **Data/**
  - `AppDbContext`: all `decimal` columns are `decimal(18,2)`. All `DateTime` values are stored in UTC and read back as `DateTimeKind.Utc`, so JSON dates end in `Z`. Foreign keys use `Restrict` (except Venta → DetalleVenta, which cascades). Deleting a producto or cliente that already has movements returns 409.
  - Migrations live in `Data/Migrations`.
- **Dtos/Dtos.cs:** all request/response records. `frontend/src/api/tipos.ts` mirrors them, so keep both in sync.

## Frontend architecture (`frontend/src`)

- `api/api.ts`: the only place that calls `fetch`. It converts ProblemDetails into `ApiError` with a user-facing message.
- `api/tipos.ts`: API types.
- `components/`:
  - `Layout`: navbar and the `Outlet` for the current page.
  - `Mensajes`: `useMensajes()` shows Bootstrap alerts, the replacement for Flask's `flash`. Its messages survive navigation.
  - `useCarga`: a hook for loading data, returning `datos`, `error`, `cargando` and `recargar`.
  - `Comunes`: `EstadoCarga`, `BotonEliminar` (with a confirmation modal), `BotonVolver` and `BadgeTipoPago`.
- `pages/<entidad>/`: one component per screen. Routes are defined in `App.tsx` and mirror the old Flask URLs.
- `utils/formato.ts`: `formatoMoneda` and `formatoFecha`, both using the es-AR locale. Dates are shown in the browser's local time.
- Styling: Bootstrap 5 through `react-bootstrap` (no Bootstrap JS), Bootstrap Icons, and `index.css`, ported from `static/styles.css`.

# Legacy Flask version

## Commands

Activate the venv first (Windows): `venv\Scripts\activate`. The VS Code workspace (`Gestion-Stock.code-workspace`) already points at `./venv`.

- Install dependencies: `pip install -r requirements.txt`
- Run the dev server: `python app.py` (Flask default port 5000, `debug=True`)
- Production (Render): `gunicorn app:app`, with `DATABASE_URL` pointing at PostgreSQL (`psycopg2-binary` is in requirements)
- Create a migration after changing a model: `flask db migrate -m "description"`
- Apply migrations: `flask db upgrade`

There is no test suite, linter, or build step configured in this repo.

`requirements.txt` is encoded as **UTF-16** (generated with `pip freeze >` in PowerShell). pip reads it fine. When editing it, keep that encoding or convert the whole file to UTF-8 on purpose. Don't mix encodings.

## Architecture

**Entry point**: `app.py`
- Creates the Flask app and configures the DB: `DATABASE_URL` env var if set, otherwise `sqlite:///tienda.db`, which Flask-SQLAlchemy 3 places at `instance/tienda.db` (gitignored).
- Calls `db.create_all()` on startup.
- Initializes `Migrate` and registers one Blueprint per module.
- Owns the `/` dashboard route: counts of clientes, productos and ventas, ventas today, and revenue this month.
- The flash `secret_key` is hardcoded.

**Layering**: `routes/` → `models/` → `templates/<entity>/`.
- `routes/`: Blueprints, one per entity (`producto`, `cliente`, `venta`, `pago`, `informe`). Endpoints are named `"<blueprint>.<function>"`, e.g. `url_for("venta.listar")`.
- `models/`: SQLAlchemy models. They all use the shared `db` instance from `models/db.py`.
- `templates/<entity>/`: Jinja2 views, all extending `templates/base.html`.
- `services/`: business logic shared across routes.

**Debt calculation**: `services/deuda_service.calcular_deuda_cliente(id)` returns `(monto_ventas_fiadas, monto_pagos, deuda)`. Debt is the sum of "fiado" ventas minus the sum of pagos.
- Used by the `clientesConDeudas` report and its Excel/PDF exports.
- `routes/clientes_routes.py: calcularDeuda` (the cliente detail page, `/clientes/<id>`) still duplicates this logic inline. Prefer the service for new code.

**Data model** (`models/`):
- `Cliente` 1—N `Venta` and 1—N `Pago`.
- `Venta` has `tipo_pago` ("efectivo" or "fiado") and 1—N `DetalleVenta`. `cliente_id` is nullable: walk-in sales have no cliente and show as "Consumidor Final".
- `DetalleVenta` is the Venta↔Producto line item. It stores `cantidad` and `precio_unitario`, the price at the time of sale.
- `Producto` holds `stock`, which is decremented directly when a `Venta` is created.
- Money columns are `Float`, not `Numeric`.
- Productos and clientes that already have ventas or pagos cannot be deleted. The `eliminar` routes check this and flash an error.

**Venta creation flow** (`routes/ventas_routes.py: crear`) is the most involved route:
1. Creates the `Venta` row and calls `db.session.flush()` to get its id.
2. Loops over the submitted `producto_id`/`cantidad` lists (parallel `getlist` arrays). For each item it validates stock, decrements `Producto.stock`, creates a `DetalleVenta`, and accumulates `total`.
3. Commits once at the end. Insufficient stock triggers a rollback and a flash message.

"fiado" ventas require a `cliente_id`.

**Informes** (`routes/informes_routes.py`) follow a repeated pattern. Each report has:
- an HTML view route, e.g. `/informes/ventasDelDia`;
- separate `/excel` and `/pdf` export routes. These rebuild the same query and stream a file with `send_file` + `BytesIO`: openpyxl `Workbook` for Excel, reportlab `SimpleDocTemplate`/`Table` for PDF.

When adding a new report, follow this three-route pattern (view + excel + pdf) to match the existing style rather than unifying the routes. Link the new report from `templates/informes/index.html`.

**Migrations**: Flask-Migrate/Alembic lives in `migrations/`. The base tables come from `db.create_all()`, not from a migration; the only migration (`66f5ac3e45f1`) just adds `venta.tipo_pago`. On a fresh database, `create_all()` already creates the full schema. Generate a migration with `flask db migrate` for every model change so that existing databases (e.g. the deployed PostgreSQL) get updated.

## Gotchas

- `fecha` defaults use `datetime.utcnow` (UTC). The "today" and "this month" filters on the dashboard and in `ventasDelDia` use `datetime.today()` (local time). Near midnight, sales can land on the wrong day.
- Several error paths return plain strings, e.g. `"Venta no encontrada"` or `"Datos inválidos"`, instead of a flash + redirect. The newer code uses `flash(msg, "success"|"danger")` + `redirect`, and `base.html` renders those as Bootstrap alerts.
- `models/pago.py` declares the `cliente` relationship twice. The second declaration, which has `back_populates`, is the effective one.
