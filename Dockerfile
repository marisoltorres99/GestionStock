# Imagen de producción: compila el frontend React y la API .NET y los sirve juntos.
# La API sirve el frontend desde wwwroot y escucha en el puerto de la variable PORT (Render).

# 1) Frontend: npm run build lo deja en backend/GestionStock.Api/wwwroot
FROM node:22-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Backend
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS backend
WORKDIR /src
COPY backend/GestionStock.Api/GestionStock.Api.csproj backend/GestionStock.Api/
RUN dotnet restore backend/GestionStock.Api/GestionStock.Api.csproj
COPY backend/ backend/
COPY --from=frontend /src/backend/GestionStock.Api/wwwroot backend/GestionStock.Api/wwwroot
RUN dotnet publish backend/GestionStock.Api -c Release -o /app --no-restore

# 3) Ejecución
FROM mcr.microsoft.com/dotnet/aspnet:8.0
# fontconfig y fuentes: las usan QuestPDF (PDF) y ClosedXML (ancho de columnas en Excel).
RUN apt-get update \
    && apt-get install -y --no-install-recommends libfontconfig1 fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=backend /app ./
# La app escucha en PORT (Render lo define; 8080 por defecto). Se vacía ASPNETCORE_HTTP_PORTS,
# que trae la imagen base, para que no compita con PORT.
ENV PORT=8080 \
    ASPNETCORE_HTTP_PORTS=
EXPOSE 8080
ENTRYPOINT ["dotnet", "GestionStock.Api.dll"]
