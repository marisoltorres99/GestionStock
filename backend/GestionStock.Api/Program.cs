using GestionStock.Api.Data;
using GestionStock.Api.Errores;
using GestionStock.Api.Services;
using Microsoft.EntityFrameworkCore;
using QuestPDF.Infrastructure;

// QuestPDF es gratuito con licencia Community para negocios con ingresos anuales menores a 1 millón de USD.
QuestPDF.Settings.License = LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("GestionStock")));

builder.Services.AddSingleton<RelojService>();
builder.Services.AddSingleton<ExportService>();
builder.Services.AddScoped<DeudaService>();
builder.Services.AddScoped<VentaService>();
builder.Services.AddScoped<InformeService>();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ManejadorErrores>();

builder.Services.AddControllers();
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
