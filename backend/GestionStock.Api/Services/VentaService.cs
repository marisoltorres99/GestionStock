using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Errores;
using GestionStock.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Services;

public class VentaService(AppDbContext db)
{
    /// <summary>
    /// Registra una venta: valida los datos, descuenta el stock de cada producto,
    /// guarda el detalle con el precio actual y calcula el total, todo en una transacción.
    /// </summary>
    public async Task<Venta> CrearAsync(VentaCrearDto dto)
    {
        if (!TiposPago.EsValido(dto.TipoPago))
            throw new ReglaNegocioException("Tipo de pago inválido");

        if (dto.TipoPago == TiposPago.Fiado && dto.ClienteId is null)
            throw new ReglaNegocioException("Las ventas fiadas requieren un cliente");

        if (dto.ClienteId is int clienteId && !await db.Clientes.AnyAsync(c => c.Id == clienteId))
            throw new NoEncontradoException("Cliente no encontrado");

        var itemsRecibidos = dto.Items ?? [];

        if (itemsRecibidos.Any(i => i.Cantidad < 0))
            throw new ReglaNegocioException("Las cantidades no pueden ser negativas");

        // Se ignoran las cantidades en cero y se agrupan productos repetidos.
        var items = itemsRecibidos
            .Where(i => i.Cantidad > 0)
            .GroupBy(i => i.ProductoId)
            .Select(g => (ProductoId: g.Key, Cantidad: g.Sum(i => i.Cantidad)))
            .ToList();

        if (items.Count == 0)
            throw new ReglaNegocioException("No seleccionaste productos");

        // Con reintentos activados (EnableRetryOnFailure), una transacción manual tiene que
        // ejecutarse dentro de la estrategia de ejecución para poder repetirse entera.
        var estrategia = db.Database.CreateExecutionStrategy();
        return await estrategia.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            return await RegistrarAsync(dto, items);
        });
    }

    private async Task<Venta> RegistrarAsync(VentaCrearDto dto, List<(int ProductoId, int Cantidad)> items)
    {
        await using var transaccion = await db.Database.BeginTransactionAsync();

        var ids = items.Select(i => i.ProductoId).ToList();
        var productos = await db.Productos.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        var venta = new Venta { ClienteId = dto.ClienteId, TipoPago = dto.TipoPago };

        foreach (var (productoId, cantidad) in items)
        {
            if (!productos.TryGetValue(productoId, out var producto))
                throw new NoEncontradoException($"Producto {productoId} no encontrado");

            if (producto.Stock < cantidad)
                throw new ReglaNegocioException(
                    $"Stock insuficiente de {producto.Nombre} (disponible: {producto.Stock})");

            producto.Stock -= cantidad;

            venta.Detalles.Add(new DetalleVenta
            {
                ProductoId = producto.Id,
                Cantidad = cantidad,
                PrecioUnitario = producto.Precio
            });

            venta.Total += producto.Precio * cantidad;
        }

        db.Ventas.Add(venta);
        await db.SaveChangesAsync();
        await transaccion.CommitAsync();

        return venta;
    }
}
