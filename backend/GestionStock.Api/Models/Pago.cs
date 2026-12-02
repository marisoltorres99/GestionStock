namespace GestionStock.Api.Models;

public class Pago
{
    public int Id { get; set; }
    public decimal Monto { get; set; }

    /// <summary>Fecha en UTC.</summary>
    public DateTime Fecha { get; set; } = DateTime.UtcNow;

    public int ClienteId { get; set; }
    public Cliente Cliente { get; set; } = null!;
}
