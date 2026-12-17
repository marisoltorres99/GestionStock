# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

GestionStock is a Flask web app for small-business stock and sales management. The UI, code identifiers and comments are in Spanish. It manages Productos, Clientes, Ventas (cash or "fiado"/credit), Pagos, and Informes (reports) that can be exported to Excel and PDF. Pages are server-rendered with Jinja2 + Bootstrap 5. There is no frontend build step and no JS framework.

## Commands

Activate the venv first (Windows): `venv\Scripts\activate`. The VS Code workspace (`Gestion-Stock.code-workspace`) already points at `./venv`.

- Install dependencies: `pip install -r requirements.txt`
- Run the dev server: `python app.py` (Flask default port 5000, `debug=True`)
- Production (Render): `gunicorn app:app`. It is a public demo at https://gestionstock-l3qd.onrender.com/ and must run without `DATABASE_URL`. If `DATABASE_URL` is set, the app uses that database (PostgreSQL; `psycopg2-binary` is in requirements) and demo mode is off.
- Demo mode: on when there is no `DATABASE_URL` and either `RENDER` (set by Render) or `MODO_DEMO=1` is present. It uses `instance/demo.db`, loads the sample data in `datos/demo.json` at startup if the database is empty (`services/demo_service.py`), and shows a notice in `base.html`. To try it locally in PowerShell: `$env:MODO_DEMO="1"; python app.py`
- Reload the demo data: `$env:MODO_DEMO="1"; flask cargar-demo` empties the demo database and fills it again from `datos/demo.json`. It refuses to run outside demo mode. In `demo.json`, ventas and pagos refer to productos and clientes by `nombre`, and dates are given as `dias_atras`.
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
