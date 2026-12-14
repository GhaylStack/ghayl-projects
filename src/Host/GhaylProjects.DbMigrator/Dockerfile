# syntax=docker/dockerfile:1.29.0

FROM mcr.microsoft.com/dotnet/sdk:11.0.101@sha256:6a14ece77c00a311b43289dd63ba7ae5aec70242374648fb9c32e629a1434f7d AS build
WORKDIR /src

COPY src/ ./src/

# Project-level restore — the .dockerignore at repo root excludes src/Tests/
# which the solution file references, so `dotnet restore src/GhaylProjects.slnx`
# would fail inside the build context. Project-level restore pulls the same
# transitive graph for our purposes.
RUN dotnet restore src/Host/GhaylProjects.DbMigrator/GhaylProjects.DbMigrator.csproj
RUN dotnet publish src/Host/GhaylProjects.DbMigrator/GhaylProjects.DbMigrator.csproj \
    -c Release \
    --no-restore \
    -o /publish

# Keep the one-shot migration runtime shell-free and non-root.
FROM mcr.microsoft.com/dotnet/aspnet:11.0.1-azurelinux3.0-distroless@sha256:aeff876ba67f0c9dd42c85889b4c3ad0524d9ba2dc087a34a8ba21d9b091fd3c AS runtime
WORKDIR /app
COPY --from=build /publish .

USER $APP_UID
# Migrator reads DOTNET_ENVIRONMENT to pick appsettings.<env>.json overrides.
ENV DOTNET_ENVIRONMENT=Production
ENTRYPOINT ["dotnet", "GhaylProjects.DbMigrator.dll"]
# Default command: apply migrations. Compose overrides with `command: ["apply"]`
# explicitly so it's grep-able in the compose file.
CMD ["apply"]
