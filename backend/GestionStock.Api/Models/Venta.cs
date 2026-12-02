namespace GestionStock.Api.Models;

public class Venta
{
    public int Id { get; set; }

    /// <summary>Fecha en UTC.</summary>
    public DateTime Fecha { get; set; } = DateTime.UtcNow;

    public decimal Total { get; set; }

    /// <summary>Ver <see cref="TiposPago"/>.</summary>
    public string TipoPago { get; set; } = TiposPago.Efectivo;

    /// <summary>Nulo en ventas sin cliente (consumidor final).</summary>
    public int? ClienteId { get; set; }
    public Cliente? Cliente { get; set; }

    public List<DetalleVenta> Detalles { get; set; } = [];
}

public static class TiposPago
{
    public const string Efectivo = "efectivo";
    public const string Fiado = "fiado";

    public static bool EsValido(string tipo) => tipo is Efectivo or Fiado;
}
