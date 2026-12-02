using GestionStock.Api.Dtos;
using GestionStock.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace GestionStock.Api.Controllers;

/// <summary>
/// Cada informe tiene tres rutas: los datos en JSON, /excel y /pdf.
/// Las tres usan la misma consulta de <see cref="InformeService"/> y,
/// para exportar, la misma tabla (encabezados y filas).
/// </summary>
[ApiController]
[Route("api")]
public class InformesController(InformeService informes, ExportService exportar, RelojService reloj) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<DashboardDto> Dashboard() => informes.DashboardAsync();

    // ---------- Ventas del día ----------

    [HttpGet("informes/ventas-del-dia")]
    public Task<VentasDelDiaDto> VentasDelDia() => informes.VentasDelDiaAsync();

    [HttpGet("informes/ventas-del-dia/excel")]
    public async Task<FileResult> VentasDelDiaExcel() =>
        Excel(TablaVentasDelDia(await informes.VentasDelDiaAsync()), "ventas_del_dia");

    [HttpGet("informes/ventas-del-dia/pdf")]
    public async Task<FileResult> VentasDelDiaPdf() =>
        Pdf(TablaVentasDelDia(await informes.VentasDelDiaAsync()), "ventas_del_dia");

    private TablaExportable TablaVentasDelDia(VentasDelDiaDto datos) => new(
        "Ventas del Día",
        ["ID", "Fecha", "Cliente", "Tipo Pago", "Total"],
        datos.Ventas
            .Select(v => new object?[] { v.Id, HoraLocal(v.Fecha), v.ClienteNombre ?? "Consumidor Final", v.TipoPago, v.Total })
            .ToList());

    // ---------- Productos más vendidos ----------

    [HttpGet("informes/productos-mas-vendidos")]
    public Task<List<ProductoVendidoDto>> ProductosMasVendidos() => informes.ProductosMasVendidosAsync();

    [HttpGet("informes/productos-mas-vendidos/excel")]
    public async Task<FileResult> ProductosMasVendidosExcel() =>
        Excel(TablaProductosMasVendidos(await informes.ProductosMasVendidosAsync()), "productos_mas_vendidos");

    [HttpGet("informes/productos-mas-vendidos/pdf")]
    public async Task<FileResult> ProductosMasVendidosPdf() =>
        Pdf(TablaProductosMasVendidos(await informes.ProductosMasVendidosAsync()), "productos_mas_vendidos");

    private static TablaExportable TablaProductosMasVendidos(List<ProductoVendidoDto> datos) => new(
        "Productos Más Vendidos",
        ["#", "Producto", "Cantidad Vendida"],
        datos.Select((p, i) => new object?[] { i + 1, p.Nombre, p.CantidadVendida }).ToList());

    // ---------- Clientes con deuda ----------

    [HttpGet("informes/clientes-con-deuda")]
    public Task<List<ClienteDeudaDto>> ClientesConDeuda() => informes.ClientesConDeudaAsync();

    [HttpGet("informes/clientes-con-deuda/excel")]
    public async Task<FileResult> ClientesConDeudaExcel() =>
        Excel(TablaClientesConDeuda(await informes.ClientesConDeudaAsync()), "clientes_con_deuda");

    [HttpGet("informes/clientes-con-deuda/pdf")]
    public async Task<FileResult> ClientesConDeudaPdf() =>
        Pdf(TablaClientesConDeuda(await informes.ClientesConDeudaAsync()), "clientes_con_deuda");

    private static TablaExportable TablaClientesConDeuda(List<ClienteDeudaDto> datos) => new(
        "Clientes con Deuda",
        ["Cliente", "Ventas Fiadas", "Pagos", "Deuda"],
        datos.Select(c => new object?[] { c.Nombre, c.MontoVentasFiadas, c.MontoPagos, c.Deuda }).ToList());

    // ---------- Auxiliares ----------

    private FileResult Excel(TablaExportable tabla, string nombre) =>
        File(exportar.Excel(tabla), ExportService.MimeExcel, $"{nombre}.xlsx");

    private FileResult Pdf(TablaExportable tabla, string nombre) =>
        File(exportar.Pdf(tabla), ExportService.MimePdf, $"{nombre}.pdf");

    private DateTime HoraLocal(DateTime utc) => reloj.ALocal(utc);
}
