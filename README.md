# api-cine — Backend del Sistema de Venta de Entradas de Cine

Backend para una cadena de cines: cartelera, funciones, **mapa de butacas**, **reserva y pago de butacas** y administración del catálogo.

| | |
| --- | --- |
| Lenguaje / framework | TypeScript · **NestJS 12** (sobre Express) |
| Base de datos | **SQL Server 2022**: datos persistentes y stored procedures (repositorio [`bd-cine`](../bd-cine)) |
| Memoria | **Redis 7**: bloqueo de butacas (scripts Lua), catálogos y cachés |
| Identidad | **Microsoft Entra ID**: JWT v2, roles `Admin` y `Cliente`, login con Authorization Code + PKCE |
| Arquitectura | **Arquitectura limpia global**: `domain` · `application` · `infrastructure` · `presentation` |

**Regla de negocio principal:** una butaca no puede venderse dos veces para la misma función. La protegen tres capas: el bloqueo temporal en Redis, el stored procedure `sp_RegistrarReserva` (transacción con `UPDLOCK`) y el índice único filtrado `UX_DetalleReserva_Funcion_Butaca`.

---

## 1. Requisitos

- Node.js **22 o superior** (probado con 24)
- Docker y Docker Compose
- Un tenant de Microsoft Entra ID con el registro de aplicación `api-cine` ([sección 6](#6-microsoft-entra-id))
- Visual Studio Code con la extensión **REST Client** (`humao.rest-client`) para `request.http`

## 2. Levantar el proyecto

```bash
# 1) Base de datos (repositorio bd-cine): SQL Server + scripts DDL/DML
cd ../bd-cine
docker compose up -d                 # termina con "CineDB lista." (docker logs cine-db-init)

# 2) Redis
cd ../api-cine
docker compose up -d

# 3) Variables de entorno
cp .env.example .env                 # completar ENTRA_TENANT_ID y ENTRA_CLIENT_ID

# 4) Dependencias (no se versiona package-lock.json)
npm install

# 5) Tokens de prueba (abre el navegador para iniciar sesión en Microsoft)
npm run login -- cliente1
npm run login -- cliente2
npm run login -- admin

# 6) Servidor
npm run start:dev                    # http://localhost:3000/health
```

Luego se abre `request.http` y se ejecutan las peticiones en orden con **Send Request**. La URL sale de `API_URL` en `.env` (`http://localhost:3000` o la de Azure).

> Las funciones de la carga inicial son de los **7 días siguientes a la fecha de carga**. Antes de una demo se puede recrear la base con `RESET_DB=1 docker compose up db-init` en `bd-cine`.

### Con Docker (imagen de producción)

```bash
docker build -t api-cine .
docker run --rm -p 3000:3000 --env-file .env -e DB_HOST=host.docker.internal \
  -e REDIS_URL=redis://host.docker.internal:6379 api-cine
```

## 3. Variables de entorno

Se validan al arrancar (`src/infrastructure/config/env.validation.ts`). **Si falta una obligatoria, la API no arranca** y el error nombra la variable.

| Variable | Obligatoria | Por defecto | Descripción |
| --- | --- | --- | --- |
| `PORT` | ✅ | — | Puerto HTTP del servidor |
| `NODE_ENV` | | `development` | `development` o `production` |
| `TZ` | | `America/Lima` | Zona horaria (fecha del archivo de log y fechas de SQL Server) |
| `LOG_DIR` | | `logs` | Carpeta de los logs (`log-YYYY-MM-DD.log`) |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | ✅ | — | Conexión a SQL Server |
| `DB_PORT` | | `1433` | Puerto de SQL Server |
| `DB_ENCRYPT` | | `false` | Cifrado TLS (usar `true` en Azure SQL) |
| `REDIS_URL` | ✅ | — | `redis://host:puerto` |
| `SEAT_LOCK_TTL_SECONDS` | | `300` | Duración del bloqueo de butacas |
| `CATALOGO_CACHE_TTL_SECONDS` | | `86400` | TTL de los catálogos en Redis (24 h) |
| `RESERVA_VENCIMIENTO_MINUTOS` | | `10` | Minutos para pagar una reserva pendiente |
| `ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID` | ✅ | — | Tenant y client ID del registro `api-cine` |
| `ENTRA_SCOPE` | | `api://<client-id>/access_as_user` | Ámbito que pide `npm run login` |
| `API_URL` | | — | URL de la API para `request.http` (local o Azure) |
| `TOKEN_CLIENTE1`, `TOKEN_CLIENTE2`, `TOKEN_ADMIN` | | — | Los escribe `npm run login`; los usa `request.http` |

## 4. Scripts npm

| Script | Qué hace |
| --- | --- |
| `npm run start:dev` | Desarrollo con recarga automática |
| `npm start` | Inicia con el CLI de Nest |
| `npm run build` | Compila a `dist/` (copia también los scripts Lua) |
| `npm run start:prod` | Ejecuta `dist/main.js` |
| `npm run lint` | `oxlint` (incluye la regla de dependencias entre capas) |
| `npm run format` | Prettier |
| `npm run login -- <cliente1\|cliente2\|admin>` | Obtiene un token de Entra ID (PKCE) y lo guarda en `.env` |

## 5. Arquitectura limpia (global)

Las capas están en la raíz de `src/` y son **comunes a toda la aplicación**: no hay una arquitectura por módulo. Las dependencias apuntan hacia adentro: `presentation → application → domain ← infrastructure`.

```
src/
├── main.ts                    ← arranque: logger a archivo, ValidationPipe, listen(PORT)
├── app.module.ts              ← módulo raíz y middlewares
├── domain/                    ← reglas del negocio; no depende de NestJS, SQL ni Redis
│   ├── entities/              ← Pelicula, Sala, Butaca, Funcion, Cliente, Reserva…
│   ├── enums/                 ← EstadoReserva, MetodoPago, TipoButaca, Rol…
│   ├── errors/                ← NoEncontrado, Conflicto, Expirado, NoProcesable…
│   ├── repositories/          ← interfaces + tokens de inyección (Repository Pattern)
│   └── ports/                 ← CachePort, BloqueoButacasPort, ProcesadorPago, IndicadorSalud
├── application/               ← casos de uso; solo depende de domain
│   ├── dtos/                  ← DTOs de entrada (class-validator) y de salida
│   ├── services/              ← Service Layer
│   ├── factories/             ← ProcesadorPagoFactory, ResultadoSpFactory
│   └── cache/                 ← claves de Redis y cache-aside
├── infrastructure/            ← implementa los puertos del dominio
│   ├── config/                ← carga y validación del .env, configuración tipada
│   ├── logging/               ← FileLogger: consola + logs/log-YYYY-MM-DD.log
│   ├── database/              ← pool de SQL Server (useFactory)
│   ├── persistence/           ← repositorios SQL (llaman a los stored procedures)
│   ├── redis/                 ← cliente (useFactory), caché, bloqueo de butacas y sus scripts Lua
│   ├── auth/                  ← estrategia JWT de Entra ID (passport-jwt + jwks-rsa)
│   ├── payments/              ← procesadores de pago simulados
│   └── scheduler/             ← job que vence reservas cada minuto
├── presentation/              ← HTTP
│   ├── controllers/
│   ├── middleware/            ← LoggerMiddleware, RequestValidationMiddleware
│   ├── guards/                ← JwtAuthGuard, RolesGuard (globales)
│   ├── decorators/            ← @Public, @Roles, @ClienteActual, @UsuarioActual
│   ├── filters/               ← DomainExceptionFilter (errores de dominio → HTTP)
│   └── pipes/                 ← IdPipe
└── modules/                   ← módulos NestJS: SOLO cablean las capas
```

La regla de capas la verifica `npm run lint` (`no-restricted-imports` en `.oxlintrc.json`). Por ejemplo, si `domain` importa algo de `infrastructure` o de `@nestjs/*`, el lint falla.

### Dónde está cada requisito

| Requisito | Dónde |
| --- | --- |
| **Modules** | `src/modules/*.module.ts`: uno por bloque funcional (`peliculas`, `funciones`, `butacas`, `reservas`, `pagos`, `reportes`, `clientes`, `auth`, `health`) y de infraestructura (`configuracion`, `logging`, `database`, `redis`) |
| **Controllers** | `src/presentation/controllers/` |
| **Providers** | services, repositorios, adaptadores de Redis, guards, factories y el job (`@Injectable`) |
| **Middleware: logging** | `presentation/middleware/logger.middleware.ts`: método, ruta, código y ms, en consola y en `logs/log-YYYY-MM-DD.log` |
| **Middleware: validación** | `presentation/middleware/request-validation.middleware.ts`: exige JSON en POST/PUT/PATCH (415). El contenido lo valida `ValidationPipe` con DTOs (`whitelist`, `forbidNonWhitelisted`, `transform`) |
| **Repository Pattern** | Interfaces en `domain/repositories`; implementación SQL en `infrastructure/persistence` |
| **Service Layer** | `application/services` (bloqueo previo, vencimiento, dueño de la reserva, caché) |
| **Dependency Injection** | Tokens (`PELICULAS_REPOSITORY`, `CACHE_PORT`, `BLOQUEO_BUTACAS_PORT`…) con `useClass` en `modules/` |
| **Factory Pattern** | `useFactory` del pool de SQL Server y del cliente Redis; `ProcesadorPagoFactory` (procesador según el método de pago); `ResultadoSpFactory` (código del SP → error de dominio) |
| **DTOs** | `application/dtos` |
| **Variables de entorno** | `.env.example` versionado; `.env` ignorado |
| **Servidor en `PORT`** | `main.ts` → `app.listen(config.port)` |

## 6. Microsoft Entra ID

### Configuración del registro `api-cine` (Azure Portal)

1. **Microsoft Entra ID → App registrations → New registration**: nombre `api-cine`, cuentas *solo de este directorio*. Copiar *Application (client) ID* → `ENTRA_CLIENT_ID` y *Directory (tenant) ID* → `ENTRA_TENANT_ID`.
2. **Manifiesto**: `"requestedAccessTokenVersion": 2`. Si no, Entra ID emite tokens v1 (`iss = sts.windows.net`) y la API responde 401.
3. **Expose an API**: Application ID URI `api://<client-id>` y un scope `access_as_user` (consentimiento de administradores y usuarios).
4. **App roles**: crear `Admin` y `Cliente` (tipo de miembro *Users/Groups*).
5. **Authentication**: agregar la plataforma *Mobile and desktop applications* con la URI `http://localhost:8400/callback` y activar **Allow public client flows**.
6. **Enterprise applications → api-cine → Users and groups**: asignar `cliente1` y `cliente2` al rol `Cliente` y `admin1` al rol `Admin` (en el plan gratuito, por usuario). Sin rol, el token no trae `roles` y la API responde 403.

### Cómo valida la API

- `JwtAuthGuard` (global) exige `Authorization: Bearer <token>` salvo en rutas `@Public()`.
- `EntraJwtStrategy` valida la firma RS256 con las claves públicas del tenant (**JWKS**), el emisor `https://login.microsoftonline.com/<tenant>/v2.0`, la audiencia (`<client-id>` o `api://<client-id>`) y la vigencia.
- `RolesGuard` (global) revisa el claim `roles`: `@Roles('Admin')` en rutas de administración; las demás rutas protegidas aceptan `Cliente` o `Admin`.
- **Alta automática:** en el primer acceso se crea el `Cliente` local a partir del claim `oid`.

### Login: Authorization Code + PKCE (`npm run login`)

`scripts/obtener-token.mjs` abre el navegador en el login de Microsoft (con MFA si el tenant lo exige), recibe el código en `http://localhost:8400/callback`, lo cambia por el `access_token` usando el `code_verifier` de PKCE y lo guarda en `.env` (`TOKEN_CLIENTE1`, `TOKEN_CLIENTE2` o `TOKEN_ADMIN`). No se usa el flujo `password`, porque la RFC 9700 lo prohíbe.

## 7. Endpoints

| Acceso | Método | Ruta | Descripción |
| --- | --- | --- | --- |
| Público | GET | `/health` | Estado de la API, SQL Server y Redis (200 / 503) |
| Público | GET | `/peliculas` · `/peliculas/:id` | Cartelera y detalle |
| Público | GET | `/generos` · `/sedes` | Filtros de la cartelera |
| Público | GET | `/funciones?peliculaId=&sedeId=&fecha=` · `/funciones/:id` | Funciones próximas |
| Público | GET | `/funciones/:id/butacas` | Mapa: libre / bloqueada / reservada / vendida |
| Cliente | GET · PATCH | `/clientes/me` | Ver y completar perfil (DNI, teléfono) |
| Cliente | POST · DELETE | `/funciones/:id/butacas/bloquear` | Bloquear (todo o nada) / liberar mis bloqueos |
| Cliente | POST | `/reservas` | Registrar reserva pendiente (`sp_RegistrarReserva`) |
| Cliente | GET | `/reservas/mis-reservas` · `/reservas/:id` | Mis reservas · detalle (dueño o admin) |
| Cliente | POST | `/reservas/:id/pagar` | Pago simulado (`sp_RegistrarPago`) |
| Cliente | PATCH | `/reservas/:id/cancelar` | Cancelar antes del inicio de la función |
| Admin | POST · PATCH · DELETE | `/peliculas` | CRUD de películas (la baja es lógica) |
| Admin | GET · POST · PATCH | `/salas` | Salas; al crear se generan sus butacas |
| Admin | POST · PATCH · DELETE | `/funciones` | Funciones (sin solapamientos en la sala) |
| Admin | GET | `/reportes/ventas?fecha=` | Ventas del día por película y método |

**Códigos de error** (todos con el cuerpo `{ statusCode, error, message, path, timestamp }`):

| Código | Cuándo |
| --- | --- |
| 400 | DTO inválido, lista de butacas vacía o repetida, función en el pasado |
| 401 | Sin token o token inválido / vencido / de otra audiencia |
| 403 | Sin el rol requerido, o reserva de otro cliente |
| 404 | Película, función, butaca (o butaca de otra sala) o reserva inexistente |
| 409 | Butaca bloqueada u ocupada, reserva que no está pendiente, DNI duplicado, función solapada |
| 410 | Pago de una reserva vencida (sus butacas se liberan) |
| 415 | `Content-Type` distinto de `application/json` |
| 422 | La función ya empezó |
| 503 | Redis no disponible al bloquear butacas |

### Flujo de compra

1. **Bloquear:** `POST /funciones/:id/butacas/bloquear`. Redis bloquea **todas** las butacas pedidas o **ninguna** (script Lua) durante 5 min. Si alguna ya está tomada, responde 409 indicando cuál.
2. **Reservar:** `POST /reservas`. Verifica que las butacas estén bloqueadas por **ese** cliente, ejecuta `sp_RegistrarReserva`, libera los bloqueos e invalida la caché del mapa. La reserva queda `pendiente` hasta `expiraEn`.
3. **Pagar:** `POST /reservas/:id/pagar` antes de `expiraEn`. Responde 200 con el `codigoQr`; si venció, responde **410 Gone**.
4. **Cancelar (opcional):** `PATCH /reservas/:id/cancelar`. La reserva pasa a `cancelada` y sus butacas quedan libres.

**Vencimiento:** los SP liberan las reservas vencidas antes de validar (funciona aunque la API esté apagada) y además el job `VencimientoReservasJob` las marca como `vencida` cada minuto.

> **Pago simulado:** no se integra una pasarela real. `ProcesadorTarjetaSimulado`, `ProcesadorYapeSimulado` y `ProcesadorPlinSimulado` aprueban siempre y generan un código de operación (`TARJ-…`, `YAPE-…`, `PLIN-…`).

## 8. Uso de Redis

| Uso | Clave | TTL | Se invalida al |
| --- | --- | --- | --- |
| Bloqueo temporal de butacas | `lock:funcion:{f}:butaca:{b}` → `clienteId` | 300 s | reservar o liberar |
| Butacas bloqueadas por cliente | `locks:funcion:{f}:cliente:{c}` (SET) | 300 s | liberar |
| Catálogo de películas | `catalogo:peliculas`, `catalogo:pelicula:{id}` | 24 h | crear, editar o dar de baja una película |
| Géneros y sedes | `catalogo:generos`, `catalogo:sedes` | 24 h | (solo cambian por script) |
| Salas y distribución de butacas | `catalogo:salas`, `catalogo:sala:{id}:butacas` | 24 h | crear o editar una sala |
| Cartelera de funciones | `cartelera:sede:{s}:fecha:{d}:pelicula:{p}` | 300 s | crear, editar o eliminar funciones |
| Butacas ocupadas en la BD | `ocupadas:funcion:{f}` | 60 s | reservar, pagar, cancelar o vencer |

- **Precarga:** al arrancar, `CatalogoPrecargaService` carga todos los catálogos en Redis (un `pipeline`), así que se sirven desde memoria desde la primera petición.
- **Mapa de butacas:** combina la distribución de la sala (catálogo), las ocupadas (caché de 60 s) y los bloqueos leídos de Redis en ese momento (`MGET`). Normalmente no consulta SQL Server.
- **Si Redis se cae:** la cartelera, los catálogos y el mapa responden desde SQL Server; el bloqueo responde 503 y `/health` 503. La regla principal sigue protegida por el SP y el índice único.

## 9. Logs

Cada línea se escribe en la consola y en **`logs/log-YYYY-MM-DD.log`** (fecha local de Lima). El archivo cambia solo a medianoche, sin reiniciar la API.

```
2026-12-17T17:34:20.236-05:00 [INFO] [HTTP] POST /reservas 201 38.4ms - ::1
2026-12-17T17:34:21.112-05:00 [WARN] [Pagos] Autorización simulada PLIN-… anulada: La reserva venció…
2026-12-17T17:35:00.031-05:00 [INFO] [VencimientoReservas] 1 reserva(s) vencida(s); butacas liberadas.
```

## 10. CI/CD con GitHub Actions

`.github/workflows/ci.yml` tiene tres jobs encadenados:

```
push / Pull Request ──► ci ──► cd ──► deploy
                        │      │       └─ solo en merge a main y si Azure está configurado
                        │      └─ solo en merge a main
                        └─ siempre
```

| Job | Qué hace |
| --- | --- |
| `ci` | `npm install` (no `npm ci`, porque no hay lockfile), `npm run lint` y `npm run build` |
| `cd` | Construye la imagen Docker y la publica en **GitHub Container Registry**: `ghcr.io/<owner>/api-cine:latest` y `:<sha>` |
| `deploy` | Inicia sesión en Azure con **OIDC** (sin contraseñas), actualiza la Container App con la imagen `:<sha>` y verifica que `/health` responda 200. Si no responde en 5 minutos, el pipeline queda en rojo |

El job `deploy` se omite mientras el repositorio no tenga la variable `AZURE_CONTAINERAPP` ([sección 12](#12-despliegue-en-azure)), así que el pipeline no falla antes de configurar Azure.

## 11. Verificación

No hay pruebas unitarias ni de integración automatizadas (decisión del equipo). La verificación es manual con **`request.http`**: todos los endpoints y los casos 400, 401, 403, 404, 409, 410, 415 y 422, más la demo de concurrencia (cliente1 bloquea → cliente2 recibe 409) y la de vencimiento (410).

## 12. Despliegue en Azure

```
                         ┌──────── Azure Container Apps (entorno express, 1 réplica) ────────┐
Internet ── HTTPS ──►    │  contenedor api:  NestJS :3000 ── 127.0.0.1:6379 ──► redis-server   │
                         │                   (docker/iniciar.sh arranca ambos procesos)       │
                         └──────────────────────────────┬────────────────────────────────────┘
                                                        │ TLS 1433
                                             Azure SQL Database (CineDB)
GitHub Actions ── OIDC ──► az containerapp update --image ghcr.io/<owner>/<repo>:<sha>
```

- **Azure SQL Database** (oferta gratuita): datos persistentes y stored procedures.
- **Azure Container Apps**: una app con **un contenedor que corre la API y Redis embebido** (`REDIS_EMBEBIDO=true`). El máximo es **1 réplica**: con dos, cada una tendría su propio Redis y el bloqueo de butacas dejaría de ser compartido.

> **¿Por qué Redis embebido?** La suscripción **Azure for Students** solo permite entornos de Container Apps **"express"**, que no admiten contenedores *sidecar* (`ExpressSidecarContainersNotSupported`) ni exponer Redis por TCP como otra app (`ExpressTcpIngressNotSupported`). Por eso `docker/iniciar.sh` arranca `redis-server` en `127.0.0.1` dentro del mismo contenedor, lo reinicia si se cae y luego arranca la API como proceso principal. En local nada cambia: Redis sigue en su propio contenedor (`docker-compose.yml`). Redis no persiste datos: si se reinicia, los catálogos se vuelven a cargar desde SQL Server y los bloqueos (5 min) se pierden, sin afectar la regla principal, que protegen el SP y el índice único.
- **GitHub Actions**: compila, publica la imagen en GHCR y la despliega en cada merge a `main`.

### Paso 0: requisitos

```bash
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash     # Azure CLI (WSL/Ubuntu)
az login
```

### Paso 1: Azure SQL Database

Seguir **"Cargar la base en Azure SQL Database"** del README de [`bd-cine`](../bd-cine): crear el servidor y la base con la oferta gratuita, permitir servicios de Azure y tu IP, y cargar los scripts. Anotar el servidor (`sql-cine-<iniciales>.database.windows.net`), el usuario y la contraseña.

### Paso 2: imagen en GHCR

Hacer el merge del Pull Request a `main`: el job `cd` publica la imagen con el nombre del repositorio, `ghcr.io/<usuario>/<repo>` (por ejemplo `ghcr.io/jasondevaut/cine-api-final`). Luego, en GitHub → tu perfil → **Packages → <repo> → Package settings → Change visibility → Public**. Si se prefiere privada, completar `GHCR_USUARIO` y `GHCR_TOKEN` en el paso 3.

### Paso 3: crear la Container App (API con Redis embebido)

```bash
cp azure/azure.env.example azure/azure.env     # completar: imagen, base de datos y Entra ID
./azure/crear-infraestructura.sh
```

El script crea el grupo de recursos, el entorno de Container Apps (con Log Analytics) y la app a partir de `azure/containerapp.yaml`. Al final muestra la URL y espera a que `/health` responda. `azure/azure.env` no se versiona, porque contiene la contraseña de la base, que en Azure queda guardada como *secret* de la app.

Comprobación:

```bash
curl https://<app>.<región>.azurecontainerapps.io/health
az containerapp logs show -n ca-api-cine -g rg-cine --container api --follow   # logs de la API
```

Para `request.http`: `API_URL=https://<app>.<región>.azurecontainerapps.io` en `.env`. Los tokens de `npm run login` sirven igual, porque es el mismo registro de Entra ID.

### Paso 4: permiso de GitHub para desplegar (OIDC, sin contraseñas)

1. **Microsoft Entra ID → App registrations → New registration** → nombre `gh-api-cine-deploy` (sin URI de redirección). Anotar *Application (client) ID* y *Directory (tenant) ID*.
2. En esa app: **Certificates & secrets → Federated credentials → Add credential**
   - Escenario: **GitHub Actions deploying Azure resources**
   - Organización: tu usuario de GitHub · Repositorio: el nombre del repo
   - **Organization ID** y **Repository ID**: IDs numéricos de GitHub (los pide el formulario nuevo). Se obtienen con
     `curl -s https://api.github.com/repos/<usuario>/<repo>` → `owner.id` y `id`
   - Tipo de entidad: **Environment** · Nombre: **`produccion`** (es el `environment` del job `deploy`)
   - El *Subject identifier* queda con el formato con IDs, por ejemplo
     `repo:<usuario>@<owner-id>/<repo>@<repo-id>:environment:produccion`, y GitHub Actions lo acepta
3. **Grupo de recursos `rg-cine` → Access control (IAM) → Add role assignment** → rol **Contributor** → miembro `gh-api-cine-deploy`. El permiso queda limitado a ese grupo.
4. En el repositorio de GitHub → **Settings → Secrets and variables → Actions**:

   | Tipo | Nombre | Valor |
   | --- | --- | --- |
   | Secret | `AZURE_CLIENT_ID` | client ID de `gh-api-cine-deploy` |
   | Secret | `AZURE_TENANT_ID` | tenant ID |
   | Secret | `AZURE_SUBSCRIPTION_ID` | `az account show --query id -o tsv` |
   | Variable | `AZURE_CONTAINERAPP` | `ca-api-cine` |
   | Variable | `AZURE_RESOURCE_GROUP` | `rg-cine` |

> Si la suscripción es de la universidad (Azure for Students) quizá no permita crear registros de aplicación en ese tenant. En ese caso hay que pedir el permiso o usar una suscripción en un tenant propio.

Desde ese momento, **cada merge a `main` despliega solo**. En GitHub, el despliegue aparece en *Environments → produccion*, con la URL de la API.

### Operación

| Tarea | Comando |
| --- | --- |
| Encendida siempre (día de la exposición) | `az containerapp update -n ca-api-cine -g rg-cine --min-replicas 1` |
| Apagar sin tráfico (ahorro) | `az containerapp update -n ca-api-cine -g rg-cine --min-replicas 0` |
| Ver revisiones | `az containerapp revision list -n ca-api-cine -g rg-cine -o table` |
| Volver a una revisión anterior | `az containerapp revision activate -n ca-api-cine -g rg-cine --revision <nombre>` |
| Borrar todo | `az group delete -n rg-cine` (la base de datos también, si está en ese grupo) |

### Costos aproximados

- **Azure SQL Database:** US$0 con la oferta gratuita; se pausa al llegar al límite mensual.
- **Container Apps con `minReplicas: 0`:** prácticamente US$0 con la cuota gratuita mensual. Después de un rato sin tráfico, la primera petición tarda unos segundos (arranque en frío).
- **Container Apps con `minReplicas: 1`:** del orden de US$10–25 al mes (0.75 vCPU / 1.5 GiB). Conviene usarlo solo cerca de la exposición.
- Con la app apagada, el job de vencimiento no corre. No pasa nada: los stored procedures vencen las reservas al reservar o pagar.
- La base gratuita se pausa sin uso: **abrir `/health` unos minutos antes de la demo.**
