using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace GestionStock.Api.Errores;

/// <summary>
/// Filtro MVC que convierte las excepciones de negocio en respuestas ProblemDetails
/// (400, 404 o 409) con el mensaje en "title". Al resolverlas aquí no llegan al
/// middleware de excepciones, que solo registra en el log los errores inesperados (500).
/// </summary>
public class ManejadorErrores(ProblemDetailsFactory fabrica) : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        var status = context.Exception switch
        {
            ReglaNegocioException => StatusCodes.Status400BadRequest,
            NoEncontradoException => StatusCodes.Status404NotFound,
            ConflictoException => StatusCodes.Status409Conflict,
            _ => 0
        };

        if (status == 0)
            return;

        var problema = fabrica.CreateProblemDetails(context.HttpContext, status, title: context.Exception.Message);
        context.Result = new ObjectResult(problema) { StatusCode = status };
        context.ExceptionHandled = true;
    }
}
