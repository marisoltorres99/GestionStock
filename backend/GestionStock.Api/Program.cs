using GestionStock.Api.Data;
using GestionStock.Api.Errores;
using GestionStock.Api.Services;
using Microsoft.EntityFrameworkCore;
using QuestPDF.Infrastructure;

// QuestPDF es gratuito con licencia Community para negocios con ingresos anuales menores a 1 millón de USD.
QuestPDF.Settings.License = LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);

// En App Service la cadena de conexión se define en Configuración > Cadenas de conexión
// (nombre "GestionStock", tipo SQLAzure) y reemplaza a la de appsettings.json.
// Los reintentos cubren los errores transitorios de Azure SQL, por ejemplo al
// reanudarse la base serverless después de una pausa.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("GestionStock"),
        sql => sql.EnableRetryOnFailure()));

builder.Services.AddSingleton<RelojService>();
builder.Services.AddSingleton<ExportService>();
builder.Services.AddScoped<DeudaService>();
builder.Services.AddScoped<VentaService>();
builder.Services.AddScoped<InformeService>();

// Errores inesperados: ProblemDetails 500 (el middleware los registra en el log).
builder.Services.AddProblemDetails();

// Errores de negocio: 400/404/409 con el mensaje para el usuario.
builder.Services.AddControllers(o => o.Filters.Add<ManejadorErrores>());
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Crea la base si no existe y aplica las migraciones pendientes.
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// En producción el frontend compilado (npm run build lo deja en wwwroot) se sirve desde aquí.
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();
app.MapFallbackToFile("index.html");

app.Run();
