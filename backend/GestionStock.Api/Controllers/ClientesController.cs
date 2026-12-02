using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Errores;
using GestionStock.Api.Models;
using GestionStock.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Controllers;

[ApiController]
[Route("api/clientes")]
public class ClientesController(AppDbContext db, DeudaService deudas) : ControllerBase
{
    private static ClienteDto ADto(Cliente c) => new(c.Id, c.Nombre, c.Telefono);

    [HttpGet]
    public async Task<List<ClienteDto>> Listar() =>
        await db.Clientes
            .OrderBy(c => c.Nombre)
            .Select(c => new ClienteDto(c.Id, c.Nombre, c.Telefono))
            .ToListAsync();

    /// <summary>Datos del cliente con su estado de cuenta, ventas y pagos.</summary>
    [HttpGet("{id:int}")]
    public async Task<ClienteDetalleDto> Obtener(int id)
    {
        var cliente = await Buscar(id);

        var ventas = await db.Ventas
            .Where(v => v.ClienteId == id)
            .OrderByDescending(v => v.Fecha)
            .Select(v => new VentaResumenDto(v.Id, v.Fecha, v.TipoPago, v.Total, v.ClienteId, cliente.Nombre))
            .ToListAsync();

        var pagos = await db.Pagos
            .Where(p => p.ClienteId == id)
            .OrderByDescending(p => p.Fecha)
            .Select(p => new PagoDto(p.Id, p.ClienteId, cliente.Nombre, p.Monto, p.Fecha))
            .ToListAsync();

        return new ClienteDetalleDto(cliente.Id, cliente.Nombre, cliente.Telefono,
            await deudas.EstadoCuentaAsync(id), ventas, pagos);
    }

    [HttpPost]
    public async Task<ActionResult<ClienteDto>> Crear(ClienteGuardarDto dto)
    {
        var cliente = new Cliente { Nombre = dto.Nombre.Trim(), Telefono = Limpiar(dto.Telefono) };
        db.Clientes.Add(cliente);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Obtener), new { id = cliente.Id }, ADto(cliente));
    }

    [HttpPut("{id:int}")]
    public async Task<ClienteDto> Modificar(int id, ClienteGuardarDto dto)
    {
        var cliente = await Buscar(id);
        cliente.Nombre = dto.Nombre.Trim();
        cliente.Telefono = Limpiar(dto.Telefono);
        await db.SaveChangesAsync();

        return ADto(cliente);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id)
    {
        var cliente = await Buscar(id);

        if (await db.Ventas.AnyAsync(v => v.ClienteId == id) || await db.Pagos.AnyAsync(p => p.ClienteId == id))
            throw new ConflictoException("No se puede eliminar un cliente con ventas o pagos registrados");

        db.Clientes.Remove(cliente);
        await db.SaveChangesAsync();

        return NoContent();
    }

    private async Task<Cliente> Buscar(int id) =>
        await db.Clientes.FindAsync(id) ?? throw new NoEncontradoException("Cliente no encontrado");

    private static string? Limpiar(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
