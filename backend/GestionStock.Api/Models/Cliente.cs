namespace GestionStock.Api.Models;

public class Cliente
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string? Telefono { get; set; }

    public List<Venta> Ventas { get; set; } = [];
    public List<Pago> Pagos { get; set; } = [];
}
