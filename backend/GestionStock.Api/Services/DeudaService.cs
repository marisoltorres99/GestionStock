using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Services;

/// <summary>
/// Fuente única del cálculo de deuda: suma de ventas fiadas menos suma de pagos.
/// Una deuda negativa es saldo a favor del cliente.
/// </summary>
public class DeudaService(AppDbContext db)
{
    public async Task<EstadoCuentaDto> EstadoCuentaAsync(int clienteId)
    {
        var fiado = await db.Ventas
            .Where(v => v.ClienteId == clienteId && v.TipoPago == TiposPago.Fiado)
            .SumAsync(v => (decimal?)v.Total) ?? 0;

        var pagos = await db.Pagos
            .Where(p => p.ClienteId == clienteId)
            .SumAsync(p => (decimal?)p.Monto) ?? 0;

        return new EstadoCuentaDto(fiado, pagos, fiado - pagos);
    }

    /// <summary>Clientes con deuda mayor a cero, de mayor a menor deuda.</summary>
    public async Task<List<ClienteDeudaDto>> ClientesConDeudaAsync()
    {
        var filas = await db.Clientes
            .Select(c => new
            {
                c.Id,
                c.Nombre,
                Fiado = c.Ventas.Where(v => v.TipoPago == TiposPago.Fiado).Sum(v => (decimal?)v.Total) ?? 0,
                Pagos = c.Pagos.Sum(p => (decimal?)p.Monto) ?? 0
            })
            .ToListAsync();

        return filas
            .Select(f => new ClienteDeudaDto(f.Id, f.Nombre, f.Fiado, f.Pagos, f.Fiado - f.Pagos))
            .Where(d => d.Deuda > 0)
            .OrderByDescending(d => d.Deuda)
            .ToList();
    }
}
