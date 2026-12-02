using GestionStock.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace GestionStock.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Venta> Ventas => Set<Venta>();
    public DbSet<DetalleVenta> DetallesVenta => Set<DetalleVenta>();
    public DbSet<Pago> Pagos => Set<Pago>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(18, 2);

        // Las fechas se guardan en UTC; al leerlas se marcan como UTC para que
        // el JSON salga con "Z" y el frontend las convierta a hora local.
        configurationBuilder.Properties<DateTime>().HaveConversion<FechaUtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Producto>(e =>
        {
            e.Property(p => p.Nombre).HasMaxLength(100).IsRequired();
        });

        modelBuilder.Entity<Cliente>(e =>
        {
            e.Property(c => c.Nombre).HasMaxLength(100).IsRequired();
            e.Property(c => c.Telefono).HasMaxLength(50);
        });

        modelBuilder.Entity<Venta>(e =>
        {
            e.Property(v => v.TipoPago).HasMaxLength(20).HasDefaultValue(TiposPago.Efectivo);
            e.HasIndex(v => v.Fecha);
            e.HasOne(v => v.Cliente).WithMany(c => c.Ventas)
                .HasForeignKey(v => v.ClienteId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DetalleVenta>(e =>
        {
            e.HasOne(d => d.Venta).WithMany(v => v.Detalles)
                .HasForeignKey(d => d.VentaId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(d => d.Producto).WithMany(p => p.Detalles)
                .HasForeignKey(d => d.ProductoId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Pago>(e =>
        {
            e.HasOne(p => p.Cliente).WithMany(c => c.Pagos)
                .HasForeignKey(p => p.ClienteId).OnDelete(DeleteBehavior.Restrict);
        });
    }

    private class FechaUtcConverter() : ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
}
