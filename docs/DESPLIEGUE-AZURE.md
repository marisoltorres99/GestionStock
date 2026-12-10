# Despliegue gratuito en Azure

Esta guía publica la app en una sola URL:

* **Azure App Service (plan Free F1, Linux):** ejecuta la API .NET, que además sirve el frontend React compilado.
* **Azure SQL Database (oferta gratuita):** es la base de datos.

GitHub Actions despliega la app automáticamente con cada push. La configuración está en `.github/workflows/desplegar-azure.yml`.

> ⚠️ **Antes de cargar datos reales:** la app **no tiene inicio de sesión**. Quien tenga la URL puede ver y modificar clientes, ventas y deudas. Úsala solo para pruebas hasta agregar autenticación.

## Límites del plan gratuito

| Recurso | Límite | Qué pasa al superarlo |
|---|---|---|
| App Service F1 | 60 min de CPU por día, 1 GB de RAM, 165 MB de tráfico saliente por día | La app se detiene hasta el día siguiente (00:00 UTC) |
| Azure SQL gratuita | 100.000 vCore-segundos y 32 GB por mes | Con "Auto-pause" la base se pausa hasta el mes siguiente y **no cobra nada** |

Otras dos cosas a tener en cuenta:

* La base serverless se pausa cuando no se usa. La primera petición después de una pausa puede tardar unos segundos; la API reintenta automáticamente.
* El plan F1 también "duerme" la app tras un rato sin uso, así que la primera carga después de eso es lenta.

## 1. Cuenta de Azure

Crea una cuenta gratuita en https://azure.microsoft.com/free. Pide una tarjeta para verificar la identidad, pero los recursos de esta guía no generan cargos.

Si eres estudiante, la cuenta **Azure for Students** no pide tarjeta.

## 2. Base de datos (Azure SQL, oferta gratuita)

1. En el portal, busca **Azure SQL** y elige **Crear > SQL Database**.
2. En el aviso **"Want to try Azure SQL Database for free?"**, pulsa **Apply offer**.
3. Completa:
   * **Grupo de recursos:** nuevo, por ejemplo `gestionstock-rg`.
   * **Nombre de la base:** `GestionStock`.
   * **Servidor:** nuevo, con un nombre único, por ejemplo `gestionstock-sql-<tus-iniciales>`, en una región cercana.
   * **Autenticación:** *Use SQL authentication*. Crea un usuario administrador y una contraseña, y guárdalos.
   * **Comportamiento al agotar el límite gratuito:** **Auto-pause the database until next month**. Esto garantiza costo cero.
4. En **Redes**:
   * **Método de conectividad:** *Public endpoint*.
   * **Allow Azure services and resources to access this server:** **Sí**.
   * Para conectarte desde tu PC (con SQL Server Management Studio o con el script de copia de datos del paso 6), activa también **Add current client IP address**.
5. Crea la base. Luego ve a **Cadenas de conexión** y copia la de **ADO.NET**. Ahí reemplaza `{your_password}` por tu contraseña.

No hace falta crear las tablas: la API aplica las migraciones al arrancar.

## 3. Web App (App Service Free F1)

1. En el portal, elige **Crear un recurso > Aplicación web**.
2. Completa:
   * **Grupo de recursos:** el mismo, `gestionstock-rg`.
   * **Nombre:** único, por ejemplo `gestionstock-<tus-iniciales>`. La URL será `https://<nombre>.azurewebsites.net`.
   * **Publicar:** Código.
   * **Pila del entorno de ejecución:** **.NET 8 (LTS)**.
   * **Sistema operativo:** **Linux**.
   * **Región:** la misma que la base de datos.
   * **Plan de precios:** crea un plan nuevo y elige **Free F1**.
3. Crea la Web App.

## 4. Configurar la Web App

En la Web App, ve a **Configuración > Variables de entorno**:

* **Pestaña "Cadenas de conexión"**, agrega una:
  * **Nombre:** `GestionStock`.
  * **Valor:** la cadena ADO.NET del paso 2, con tu contraseña.
  * **Tipo:** `SQLAzure`.
* **Pestaña "Configuración de la aplicación"** (opcional): `ZonaHoraria` = `America/Argentina/Buenos_Aires`. Ese es el valor por defecto; cámbialo solo si el negocio está en otra zona horaria.

Guarda los cambios.

## 5. Conectar GitHub Actions

1. En la Web App, ve a **Configuración > Configuración general** y activa **SCM Basic Auth Publishing Credentials**. Guarda.
2. En **Información general**, pulsa **Descargar perfil de publicación**.
3. En GitHub, en el repo, ve a **Settings > Secrets and variables > Actions**:
   * Pestaña **Secrets**, botón **New repository secret**:
     * **Nombre:** `AZURE_WEBAPP_PUBLISH_PROFILE`.
     * **Valor:** el contenido completo del archivo descargado.
   * Pestaña **Variables**, botón **New repository variable**:
     * **Nombre:** `AZURE_WEBAPP_NAME`.
     * **Valor:** el nombre de la Web App.
4. Haz un push a `main` o a `migracion-dotnet-react`, o en **Actions > Desplegar en Azure** pulsa **Run workflow**. El workflow compila el frontend, publica la API y la despliega.

Abre `https://<nombre>.azurewebsites.net`. La primera carga tarda porque arranca la app, despierta la base y aplica las migraciones.

## 6. Copiar los datos de la versión Flask (opcional)

`scripts/migrar_datos_flask.py` copia clientes, productos, ventas y pagos de la base Flask a la nueva y conserva los ID. Hazlo **después** de que la app haya arrancado una vez, porque así ya están las tablas, y **antes** de cargar datos a mano, porque el destino tiene que estar vacío.

1. Necesitas el "ODBC Driver 18 for SQL Server" en Windows y `pyodbc` en el venv de Flask:
   ```
   venv\Scripts\activate
   pip install pyodbc
   ```
2. En la base de Azure SQL, ve a **Cadenas de conexión**, pestaña **ODBC**, y copia la cadena. Ahí reemplaza `{your_password_here}` por tu contraseña.
3. Haz una prueba. El script lee, copia y verifica todo, pero al final lo deshace:
   ```
   python scripts/migrar_datos_flask.py --origen instance/tienda.db --destino "<cadena ODBC>"
   ```
   Si los datos de Flask estaban en PostgreSQL (por ejemplo en Render), usa como `--origen` su URL `postgres://...`.
4. Si dice "Prueba correcta", repite el mismo comando con `--aplicar` al final.

## Problemas frecuentes

* **Error 500 al abrir la app:** revisa los registros en **Supervisión > Secuencia de registro**. Casi siempre es la cadena de conexión: contraseña incorrecta, falta permitir el acceso de los servicios de Azure al servidor SQL, o la base está pausada porque se agotó el límite del mes.
* **"403 Site Disabled":** se agotaron los 60 minutos de CPU del día. Se restablece a las 00:00 UTC.
* **Los informes en PDF dan error 500 y los demás funcionan:** QuestPDF necesita algunas bibliotecas nativas que la imagen Linux de App Service podría no traer. Mira el error en la secuencia de registro. Si es eso, crea la Web App en **Windows** (también con F1) en lugar de Linux: QuestPDF incluye su biblioteca para Windows de 32 bits, que es lo que usa el plan F1.
* **El workflow falla en el paso de despliegue:** revisa que las credenciales básicas de SCM estén activadas (paso 5.1) y que el perfil de publicación esté completo en el secret.
