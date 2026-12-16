def formatear_pesos(monto):
    # 87800.0 -> "87.800" y 1234.5 -> "1.234,50"
    texto = f"{monto:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return texto.removesuffix(",00")
