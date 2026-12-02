using GestionStock.Api.Data;
using GestionStock.Api.Dtos;
using GestionStock.Api.Errores;
using GestionStock.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GestionStock.Api.Controllers;

[ApiController]
[Route("api/productos")]
public class ProductosController(AppDbContext db) : ControllerBase
{
    private static ProductoDto ADto(Producto p) => new(p.Id, p.Nombre, p.Precio, p.Stock);

    [HttpGet]
    public async Task<List<ProductoDto>> Listar() =>
        await db.Productos
            .OrderBy(p => p.Nombre)
            .Select(p => new ProductoDto(p.Id, p.Nombre, p.Precio, p.Stock))
            .ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ProductoDto> Obtener(int id) => ADto(await Buscar(id));

    [HttpPost]
    public async Task<ActionResult<ProductoDto>> Crear(ProductoGuardarDto dto)
    {
        var producto = new Producto { Nombre = dto.Nombre.Trim(), Precio = dto.Precio, Stock = dto.Stock };
        db.Productos.Add(producto);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Obtener), new { id = producto.Id }, ADto(producto));
    }

    [HttpPut("{id:int}")]
    public async Task<ProductoDto> Modificar(int id, ProductoGuardarDto dto)
    {
        var producto = await Buscar(id);
        producto.Nombre = dto.Nombre.Trim();
        producto.Precio = dto.Precio;
        producto.Stock = dto.Stock;
        await db.SaveChangesAsync();

        return ADto(producto);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id)
    {
        var producto = await Buscar(id);

        if (await db.DetallesVenta.AnyAsync(d => d.ProductoId == id))
            throw new ConflictoException("No se puede eliminar un producto con ventas registradas");

        db.Productos.Remove(producto);
        await db.SaveChangesAsync();

        return NoContent();
    }

    private async Task<Producto> Buscar(int id) =>
        await db.Productos.FindAsync(id) ?? throw new NoEncontradoException("Producto no encontrado");
}
