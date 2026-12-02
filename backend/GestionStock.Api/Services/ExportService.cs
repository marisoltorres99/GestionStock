using System.Globalization;
using ClosedXML.Excel;
using QuestPDF.Fluent;
using QuestPDF.Helpers;

namespace GestionStock.Api.Services;

/// <summary>Una tabla lista para exportar: título, encabezados y filas.</summary>
public record TablaExportable(string Titulo, string[] Encabezados, IReadOnlyList<object?[]> Filas);

/// <summary>Genera los archivos Excel (ClosedXML) y PDF (QuestPDF) de los informes.</summary>
public class ExportService
{
    public const string MimeExcel = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    public const string MimePdf = "application/pdf";

    private static readonly CultureInfo Cultura = new("es-AR");

    public byte[] Excel(TablaExportable tabla)
    {
        using var libro = new XLWorkbook();
        // Excel limita el nombre de la hoja a 31 caracteres.
        var hoja = libro.Worksheets.Add(tabla.Titulo.Length > 31 ? tabla.Titulo[..31] : tabla.Titulo);

        for (var c = 0; c < tabla.Encabezados.Length; c++)
            hoja.Cell(1, c + 1).Value = tabla.Encabezados[c];
        hoja.Row(1).Style.Font.Bold = true;

        for (var f = 0; f < tabla.Filas.Count; f++)
        {
            var valores = tabla.Filas[f];
            for (var c = 0; c < valores.Length; c++)
            {
                var celda = hoja.Cell(f + 2, c + 1);
                celda.Value = XLCellValue.FromObject(valores[c]);
                if (valores[c] is DateTime)
                    celda.Style.DateFormat.Format = "dd/mm/yyyy hh:mm";
                else if (valores[c] is decimal)
                    celda.Style.NumberFormat.Format = "#,##0.00";
            }
        }

        hoja.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        libro.SaveAs(stream);
        return stream.ToArray();
    }

    public byte[] Pdf(TablaExportable tabla) =>
        Document.Create(doc => doc.Page(pagina =>
        {
            pagina.Size(PageSizes.Letter);
            pagina.Margin(40);
            pagina.DefaultTextStyle(t => t.FontSize(10));

            pagina.Header().PaddingBottom(20).AlignCenter().Text(tabla.Titulo).FontSize(20).Bold();

            pagina.Content().Table(t =>
            {
                t.ColumnsDefinition(c =>
                {
                    foreach (var _ in tabla.Encabezados)
                        c.RelativeColumn();
                });

                t.Header(h =>
                {
                    foreach (var encabezado in tabla.Encabezados)
                        h.Cell().Background(Colors.Grey.Medium).Border(1).Padding(5)
                            .Text(encabezado).FontColor(Colors.White).Bold();
                });

                foreach (var valores in tabla.Filas)
                    foreach (var valor in valores)
                        t.Cell().Border(1).Padding(5).Text(Formatear(valor));
            });

            pagina.Footer().AlignCenter().Text(x =>
            {
                x.Span("Página ");
                x.CurrentPageNumber();
                x.Span(" de ");
                x.TotalPages();
            });
        })).GeneratePdf();

    private static string Formatear(object? valor) => valor switch
    {
        null => "",
        decimal d => "$ " + d.ToString("N2", Cultura),
        DateTime f => f.ToString("dd/MM/yyyy HH:mm", Cultura),
        _ => Convert.ToString(valor, Cultura) ?? ""
    };
}
