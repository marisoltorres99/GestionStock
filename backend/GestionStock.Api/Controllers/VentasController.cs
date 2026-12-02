using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Errores;
using GestionStock.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Controllers;

[ApiController]
[Route("api/ventas")]
public class VentasController(AppDbContext db, VentaService ventas) : ControllerBase
{
    [HttpGet]
    public async Task<List<VentaResumenDto>> Listar() =>
        await db.Ventas
            .OrderByDescending(v => v.Fecha)
            .Select(v => new VentaResumenDto(v.Id, v.Fecha, v.TipoPago, v.Total, v.ClienteId,
                v.Cliente != null ? v.Cliente.Nombre : null))
            .ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<VentaDetalleDto> Obtener(int id) =>
        await db.Ventas
            .Where(v => v.Id == id)
            .Select(v => new VentaDetalleDto(
                v.Id, v.Fecha, v.TipoPago, v.Total, v.ClienteId,
                v.Cliente != null ? v.Cliente.Nombre : null,
                v.Detalles
                    .Select(d => new DetalleVentaDto(d.ProductoId, d.Producto.Nombre, d.Cantidad,
                        d.PrecioUnitario, d.PrecioUnitario * d.Cantidad))
                    .ToList()))
            .FirstOrDefaultAsync()
        ?? throw new NoEncontradoException("Venta no encontrada");

    [HttpPost]
    public async Task<ActionResult<VentaDetalleDto>> Crear(VentaCrearDto dto)
    {
        var venta = await ventas.CrearAsync(dto);
        return CreatedAtAction(nameof(Obtener), new { id = venta.Id }, await Obtener(venta.Id));
    }
}
