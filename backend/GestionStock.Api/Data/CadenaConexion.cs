using Npgsql;

namespace GestionStock.Api.Data;

/// <summary>
/// Obtiene la cadena de conexión a PostgreSQL.
/// <list type="bullet">
/// <item>Si existe la variable de entorno DATABASE_URL (formato URL, como la que dan Render o Neon:
/// postgres://usuario:clave@host:puerto/base?sslmode=require), se convierte al formato de Npgsql.</item>
/// <item>Si no, se usa ConnectionStrings:GestionStock (appsettings.json, user-secrets o variables de entorno).</item>
/// </list>
/// </summary>
public static class CadenaConexion
{
    public static string Resolver(IConfiguration config)
    {
        var url = config["DATABASE_URL"];
        if (!string.IsNullOrWhiteSpace(url))
            return DesdeUrl(url);

        return config.GetConnectionString("GestionStock")
            ?? throw new InvalidOperationException(
                "Falta la conexión a la base: define DATABASE_URL o ConnectionStrings:GestionStock");
    }

    public static string DesdeUrl(string url)
    {
        var uri = new Uri(url);
        var credenciales = uri.UserInfo.Split(':', 2);

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(credenciales[0]),
            Password = credenciales.Length > 1 ? Uri.UnescapeDataString(credenciales[1]) : null,
            // Usa SSL si el servidor lo ofrece (conexiones externas de Render y Neon);
            // la URL interna de Render funciona sin SSL.
            SslMode = SslMode.Prefer,
        };

        var sslmode = System.Web.HttpUtility.ParseQueryString(uri.Query)["sslmode"];
        if (!string.IsNullOrEmpty(sslmode) && Enum.TryParse<SslMode>(sslmode.Replace("-", ""), ignoreCase: true, out var modo))
            builder.SslMode = modo;

        return builder.ConnectionString;
    }
}
