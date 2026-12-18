#!/usr/bin/env bash
# =============================================================================
# Crea (o actualiza) la infraestructura de api-cine en Azure Container Apps:
#   grupo de recursos → entorno de Container Apps → Container App (API con Redis embebido)
#
#   cp azure/azure.env.example azure/azure.env   # completar
#   az login
#   ./azure/crear-infraestructura.sh
#
# Requisitos: Azure CLI, la base CineDB ya cargada en Azure SQL Database y la
# imagen publicada en GHCR (merge a main).
# =============================================================================
set -euo pipefail
shopt -u patsub_replacement 2>/dev/null || true   # "&" literal en los reemplazos
DIR="$(cd "$(dirname "$0")" && pwd)"

[[ -f "$DIR/azure.env" ]] || { echo "Falta azure/azure.env (copie azure/azure.env.example y complételo)."; exit 1; }
set -a; source "$DIR/azure.env"; set +a

for v in AZ_RESOURCE_GROUP AZ_LOCATION AZ_ENVIRONMENT AZ_CONTAINERAPP IMAGE DB_HOST DB_USER DB_PASSWORD DB_NAME ENTRA_TENANT_ID ENTRA_CLIENT_ID; do
  [[ -n "${!v:-}" && "${!v}" != *"<"* ]] || { echo "Complete $v en azure/azure.env"; exit 1; }
done
MIN_REPLICAS="${MIN_REPLICAS:-0}"
[[ "$MIN_REPLICAS" =~ ^[01]$ ]] || { echo "MIN_REPLICAS debe ser 0 o 1 (maxReplicas es 1)."; exit 1; }
IMAGE="${IMAGE,,}"   # GHCR exige minúsculas

command -v az > /dev/null || { echo "Instale Azure CLI: curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash"; exit 1; }

# En WSL, "az" puede ser la CLI de Windows (/mnt/c/...): devuelve líneas con \r
# y no puede leer rutas de Linux. Se limpian las salidas y se convierten las rutas.
AZ_WINDOWS=0
[[ "$(command -v az)" == /mnt/* ]] && command -v wslpath > /dev/null && AZ_WINDOWS=1
az() { command az "$@" | tr -d '\r'; return "${PIPESTATUS[0]}"; }
ruta_az() { if [[ $AZ_WINDOWS == 1 ]]; then wslpath -w "$1"; else printf "%s" "$1"; fi; }
az account show > /dev/null 2>&1 || { echo "Inicie sesión primero: az login"; exit 1; }
echo ">> Suscripción: $(az account show --query name -o tsv)"

echo ">> Extensión containerapp y proveedores"
az extension add --name containerapp --upgrade --only-show-errors > /dev/null
az provider register --namespace Microsoft.App --wait > /dev/null
az provider register --namespace Microsoft.OperationalInsights --wait > /dev/null

echo ">> Grupo de recursos $AZ_RESOURCE_GROUP ($AZ_LOCATION)"
az group create --name "$AZ_RESOURCE_GROUP" --location "$AZ_LOCATION" --only-show-errors > /dev/null

if ! az containerapp env show -n "$AZ_ENVIRONMENT" -g "$AZ_RESOURCE_GROUP" > /dev/null 2>&1; then
  echo ">> Entorno $AZ_ENVIRONMENT (tarda unos minutos)"
  az containerapp env create -n "$AZ_ENVIRONMENT" -g "$AZ_RESOURCE_GROUP" -l "$AZ_LOCATION" --only-show-errors > /dev/null
else
  echo ">> Entorno $AZ_ENVIRONMENT ya existe"
fi
ENV_ID="$(az containerapp env show -n "$AZ_ENVIRONMENT" -g "$AZ_RESOURCE_GROUP" --query id -o tsv)"

# Credenciales de GHCR solo si la imagen es privada
yaml_texto() { printf "%s" "${1//\'/\'\'}"; }   # escapa comillas simples para YAML
SECRETO_REGISTRO=""; REGISTRO=""
if [[ -n "${GHCR_TOKEN:-}" ]]; then
  SECRETO_REGISTRO="      - name: ghcr-token
        value: '$(yaml_texto "$GHCR_TOKEN")'"
  REGISTRO="    registries:
      - server: ghcr.io
        username: ${GHCR_USUARIO}
        passwordSecretRef: ghcr-token"
fi

# Genera el YAML final en un archivo temporal privado (contiene secretos). Va dentro de
# azure/ (ignorado por git) para que también lo pueda leer la CLI de Windows.
YAML="$DIR/.containerapp.generado.yaml"; : > "$YAML"; chmod 600 "$YAML"; trap 'rm -f "$YAML"' EXIT
contenido="$(< "$DIR/containerapp.yaml")"
DB_PASSWORD="$(yaml_texto "$DB_PASSWORD")"
for v in ENV_ID DB_PASSWORD SECRETO_REGISTRO REGISTRO MIN_REPLICAS IMAGE DB_HOST DB_USER DB_NAME ENTRA_TENANT_ID ENTRA_CLIENT_ID; do
  contenido="${contenido//"\${$v}"/${!v}}"
done
printf "%s\n" "$contenido" > "$YAML"

if az containerapp show -n "$AZ_CONTAINERAPP" -g "$AZ_RESOURCE_GROUP" > /dev/null 2>&1; then
  echo ">> Actualizando la Container App $AZ_CONTAINERAPP"
  az containerapp update -n "$AZ_CONTAINERAPP" -g "$AZ_RESOURCE_GROUP" --yaml "$(ruta_az "$YAML")" --only-show-errors > /dev/null
else
  echo ">> Creando la Container App $AZ_CONTAINERAPP (API con Redis embebido)"
  az containerapp create -n "$AZ_CONTAINERAPP" -g "$AZ_RESOURCE_GROUP" --yaml "$(ruta_az "$YAML")" --only-show-errors > /dev/null
fi

URL="https://$(az containerapp show -n "$AZ_CONTAINERAPP" -g "$AZ_RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv)"
echo ">> URL: $URL"

echo ">> Esperando /health (arranque en frío y reanudación de la base: hasta 5 min)..."
for i in $(seq 1 20); do
  if curl -fsS "$URL/health"; then echo; echo ">> Listo. Use API_URL=$URL en .env para request.http"; exit 0; fi
  sleep 15
done
echo "La API no respondió /health. Revise los logs:"
echo "  az containerapp logs show -n $AZ_CONTAINERAPP -g $AZ_RESOURCE_GROUP --container api --tail 100"
exit 1
