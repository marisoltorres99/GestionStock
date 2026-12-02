namespace GestionStock.Api.Errores;

/// <summary>Violación de una regla de negocio: se responde 400 con el mensaje.</summary>
public class ReglaNegocioException(string mensaje) : Exception(mensaje);

/// <summary>Entidad inexistente: se responde 404 con el mensaje.</summary>
public class NoEncontradoException(string mensaje) : Exception(mensaje);

/// <summary>Operación imposible por el estado de los datos: se responde 409 con el mensaje.</summary>
public class ConflictoException(string mensaje) : Exception(mensaje);
