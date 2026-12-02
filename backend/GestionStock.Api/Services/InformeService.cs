using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Services;

/// <summary>Consultas de los informes; las usan tanto la vista como las exportaciones.</summary>
public class InformeService(AppDbContext db, RelojService reloj, DeudaService deudas)
{
    public async Task<DashboardDto> DashboardAsync()
    {
        var (hoyDesde, hoyHasta) = reloj.HoyUtc();
        var (mesDesde, mesHasta) = reloj.MesActualUtc();

        return new DashboardDto(
            TotalClientes: await db.Clientes.CountAsync(),
            TotalProductos: await db.Productos.CountAsync(),
            TotalVentas: await db.Ventas.CountAsync(),
            VentasHoy: await db.Ventas.CountAsync(v => v.Fecha >= hoyDesde && v.Fecha < hoyHasta),
            RecaudacionMes: await db.Ventas
                .Where(v => v.Fecha >= mesDesde && v.Fecha < mesHasta)
                .SumAsync(v => (decimal?)v.Total) ?? 0);
    }

    public async Task<VentasDelDiaDto> VentasDelDiaAsync()
    {
        var (desde, hasta) = reloj.HoyUtc();

        var ventas = await db.Ventas
            .Where(v => v.Fecha >= desde && v.Fecha < hasta)
            .OrderByDescending(v => v.Fecha)
            .Select(v => new VentaResumenDto(v.Id, v.Fecha, v.TipoPago, v.Total, v.ClienteId,
                v.Cliente != null ? v.Cliente.Nombre : null))
            .ToListAsync();

        return new VentasDelDiaDto(ventas.Sum(v => v.Total), ventas.Count, ventas);
    }

    public Task<List<ProductoVendidoDto>> ProductosMasVendidosAsync() =>
        db.DetallesVenta
            .GroupBy(d => new { d.ProductoId, d.Producto.Nombre })
            // Ordenar antes de proyectar: EF no traduce un OrderBy sobre el record ya construido.
            .OrderByDescending(g => g.Sum(d => d.Cantidad))
            .Select(g => new ProductoVendidoDto(g.Key.ProductoId, g.Key.Nombre, g.Sum(d => d.Cantidad)))
            .ToListAsync();

    public Task<List<ClienteDeudaDto>> ClientesConDeudaAsync() => deudas.ClientesConDeudaAsync();
}
