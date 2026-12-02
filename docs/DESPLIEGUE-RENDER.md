# Despliegue en Render con PostgreSQL

La app se publica en Render como **un solo servicio web Docker**. La imagen (`Dockerfile` en la raíz) compila el frontend React y la API .NET, y la API sirve el frontend. La base de datos es PostgreSQL. La API la lee de la variable de entorno `DATABASE_URL`.

> ⚠️ **Antes de cargar datos reales:** la app **no tiene inicio de sesión**. Quien tenga la URL puede ver y modificar clientes, ventas y deudas.

## Qué base de datos usar

| Opción | Costo | Ojo con |
|---|---|---|
| **Neon** (neon.tech), plan Free | Gratis y **no caduca** | 0,5 GB de almacenamiento. Se suspende cuando no se usa y tarda poco en reactivarse (la API reintenta). |
| **Render Postgres**, plan Free | Gratis | **Caduca a los 30 días.** Después queda inaccesible y, a los 14 días, Render la borra con todos los datos. Sirve solo para probar. |
| **Render Postgres**, plan de pago | Desde unos pocos USD al mes | Es permanente y está en la misma red que el servicio web. |

**Recomendación:** Neon gratis mientras sea un proyecto chico, o Render Postgres de pago si se usa para el negocio real.

## Límites del servicio web gratuito de Render

* Se **duerme tras 15 minutos sin tráfico**. La siguiente visita tarda alrededor de un minuto en despertarlo.
* Tiene **750 horas gratis al mes** por workspace. Si se agotan, los servicios gratuitos se suspenden hasta el mes siguiente.
* Render puede reiniciarlo en cualquier momento. No importa, porque los datos están en PostgreSQL.

## 1. Crear la base de datos

**Opción A, Neon:**

1. Crea una cuenta en https://neon.tech y un proyecto, en una región cercana a la del servicio de Render (por ejemplo, `US East (Ohio)` o `AWS São Paulo`).
2. En **Connection Details**, copia la cadena de conexión. Tiene la forma `postgresql://usuario:clave@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`.

**Opción B, Render Postgres:**

1. En https://dashboard.render.com, elige **New > Postgres**, ponle un nombre y elige el plan.
2. Cuando esté creada, copia la **Internal Database URL**. Úsala si el servicio web está en la misma región; si no, usa la External.

No hace falta crear tablas: la API aplica las migraciones al arrancar.

## 2. Crear el servicio web

1. En Render, elige **New > Blueprint** y conecta el repositorio de GitHub `GestionStock`.
2. Render lee `render.yaml`. Allí está definido un servicio web Docker, `gestionstock`, en el plan Free y en la rama `migracion-dotnet-react`.
3. Cuando te pida `DATABASE_URL`, pega la cadena del paso 1.
4. Pulsa **Apply**. La primera compilación tarda varios minutos.
5. Abre `https://gestionstock.onrender.com`, o la URL que te asigne Render.

Cada push a la rama vuelve a desplegar automáticamente. Cuando se una la migración a `main`, cambia `branch` en `render.yaml`.

## Problemas frecuentes

* **La compilación falla:** revisa el log de compilación del servicio en Render. Es el mismo proceso que `docker build .` en tu PC.
* **Error al arrancar o "Falta la conexión a la base":** `DATABASE_URL` no está definida o tiene un formato incorrecto. Tiene que empezar con `postgres://` o `postgresql://`.
* **Errores de conexión con Neon:** verifica que la URL incluya `?sslmode=require`.
* **La base de Render dejó de funcionar al mes:** es la caducidad del plan Free. Pasa a un plan de pago o a Neon antes de los 30 días.
