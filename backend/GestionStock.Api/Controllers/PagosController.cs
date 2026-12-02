using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Errores;
using GestionStock.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Controllers;

[ApiController]
[Route("api/pagos")]
public class PagosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<PagoDto>> Listar() =>
        await db.Pagos
            .OrderByDescending(p => p.Fecha)
            .Select(p => new PagoDto(p.Id, p.ClienteId, p.Cliente.Nombre, p.Monto, p.Fecha))
            .ToListAsync();

    [HttpPost]
    public async Task<ActionResult<PagoDto>> Crear(PagoCrearDto dto)
    {
        var cliente = await db.Clientes.FindAsync(dto.ClienteId)
            ?? throw new NoEncontradoException("Cliente no encontrado");

        var pago = new Pago { ClienteId = cliente.Id, Monto = dto.Monto };
        db.Pagos.Add(pago);
        await db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created,
            new PagoDto(pago.Id, cliente.Id, cliente.Nombre, pago.Monto, pago.Fecha));
    }
}
