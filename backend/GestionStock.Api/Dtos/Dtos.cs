using System.ComponentModel.DataAnnotations;

namespace GestionStock.Api.Dtos;

// ---------- Productos ----------

public record ProductoDto(int Id, string Nombre, decimal Precio, int Stock);

public record ProductoGuardarDto(
    [Required(ErrorMessage = "El nombre es obligatorio")]
    [StringLength(100, ErrorMessage = "El nombre admite hasta 100 caracteres")]
    string Nombre,
    [Range(0, 999_999_999, ErrorMessage = "El precio no puede ser negativo")]
    decimal Precio,
    [Range(0, int.MaxValue, ErrorMessage = "El stock no puede ser negativo")]
    int Stock);

// ---------- Clientes ----------

public record ClienteDto(int Id, string Nombre, string? Telefono);

public record ClienteGuardarDto(
    [Required(ErrorMessage = "El nombre es obligatorio")]
    [StringLength(100, ErrorMessage = "El nombre admite hasta 100 caracteres")]
    string Nombre,
    [StringLength(50, ErrorMessage = "El teléfono admite hasta 50 caracteres")]
    string? Telefono);

public record EstadoCuentaDto(decimal MontoVentasFiadas, decimal MontoPagos, decimal Deuda);

public record ClienteDetalleDto(
    int Id,
    string Nombre,
    string? Telefono,
    EstadoCuentaDto EstadoCuenta,
    List<VentaResumenDto> Ventas,
    List<PagoDto> Pagos);

// ---------- Ventas ----------

public record VentaResumenDto(int Id, DateTime Fecha, string TipoPago, decimal Total, int? ClienteId, string? ClienteNombre);

public record DetalleVentaDto(int ProductoId, string ProductoNombre, int Cantidad, decimal PrecioUnitario, decimal Subtotal);

public record VentaDetalleDto(
    int Id,
    DateTime Fecha,
    string TipoPago,
    decimal Total,
    int? ClienteId,
    string? ClienteNombre,
    List<DetalleVentaDto> Detalles);

public record VentaItemDto(int ProductoId, int Cantidad);

public record VentaCrearDto(
    int? ClienteId,
    [Required(ErrorMessage = "El tipo de pago es obligatorio")]
    string TipoPago,
    List<VentaItemDto>? Items);

// ---------- Pagos ----------

public record PagoDto(int Id, int ClienteId, string ClienteNombre, decimal Monto, DateTime Fecha);

public record PagoCrearDto(
    int ClienteId,
    [Range(typeof(decimal), "0.01", "999999999", ParseLimitsInInvariantCulture = true,
        ErrorMessage = "El monto debe ser mayor que cero")]
    decimal Monto);

// ---------- Informes ----------

public record DashboardDto(int TotalClientes, int TotalProductos, int TotalVentas, int VentasHoy, decimal RecaudacionMes);

public record VentasDelDiaDto(decimal TotalRecaudado, int CantidadVentas, List<VentaResumenDto> Ventas);

public record ProductoVendidoDto(int ProductoId, string Nombre, int CantidadVendida);

public record ClienteDeudaDto(int ClienteId, string Nombre, decimal MontoVentasFiadas, decimal MontoPagos, decimal Deuda);
