namespace GestionStock.Api.Services;

/// <summary>
/// Calcula los límites de "hoy" y "este mes" en la zona horaria del negocio
/// (configuración "ZonaHoraria") y los devuelve en UTC, que es como se guardan las fechas.
/// </summary>
public class RelojService
{
    private readonly TimeZoneInfo _zona;

    public RelojService(IConfiguration config)
    {
        var id = config["ZonaHoraria"] ?? "America/Argentina/Buenos_Aires";
        _zona = TimeZoneInfo.FindSystemTimeZoneById(id);
    }

    /// <summary>Convierte una fecha UTC a la hora local del negocio (para las exportaciones).</summary>
    public DateTime ALocal(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), _zona);

    private DateTime AhoraLocal => ALocal(DateTime.UtcNow);

    private DateTime AUtc(DateTime local) =>
        TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(local, DateTimeKind.Unspecified), _zona);

    public (DateTime Desde, DateTime Hasta) HoyUtc()
    {
        var hoy = AhoraLocal.Date;
        return (AUtc(hoy), AUtc(hoy.AddDays(1)));
    }

    public (DateTime Desde, DateTime Hasta) MesActualUtc()
    {
        var ahora = AhoraLocal;
        var inicio = new DateTime(ahora.Year, ahora.Month, 1);
        return (AUtc(inicio), AUtc(inicio.AddMonths(1)));
    }
}
