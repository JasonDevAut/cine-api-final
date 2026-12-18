# api-cine · PARTE 2 de 4: Seguridad, clientes y películas

Segunda entrega incremental del backend del **Sistema de Venta de Entradas de Cine**. Incluye todo lo de la **parte 1** más la autenticación con Microsoft Entra ID y la cartelera.

| Parte | Contenido |
| --- | --- |
| 1 | Fundamentos: configuración, logs, middlewares, errores, SQL Server, Redis, `/health` |
| **2 (esta)** | + Seguridad con Microsoft Entra ID, clientes y películas (géneros, sedes, cartelera) con caché en Redis |
| 3 | + Salas, funciones, precarga de catálogos, bloqueo de butacas en Redis y mapa de butacas |
| 4 | + Reservas, vencimiento, pagos (Factory), reportes, Docker, CI/CD y despliegue en Azure (proyecto completo) |

## Qué se agrega

- **Microsoft Entra ID**: validación de JWT v2 con JWKS (`passport-jwt` + `jwks-rsa`), guards globales `JwtAuthGuard` y `RolesGuard`, decoradores `@Public`, `@Roles` y `@ClienteActual`.
- **`npm run login -- cliente1 | cliente2 | admin`**: obtiene el token con Authorization Code + PKCE y lo guarda en `.env`.
- **Clientes**: alta automática con el claim `oid` en el primer acceso; `GET/PATCH /clientes/me` (DNI y teléfono).
- **Cartelera**:
  - Públicos: `GET /peliculas`, `/peliculas/:id`, `/generos`, `/sedes`.
  - Admin: `POST/PATCH/DELETE /peliculas` (la baja es lógica).
- **Repository Pattern + Service Layer + DI**: interfaces en `domain/repositories`, implementación SQL en `infrastructure/persistence` y services en `application/services`, enlazados con tokens en `modules/`.
- **DTOs** con `class-validator` (`application/dtos`).
- **Caché en Redis**: películas, géneros y sedes se sirven desde Redis (TTL de 24 h) y se invalidan cuando un admin modifica una película.

## Configuración de Entra ID

Registro de aplicación `api-cine` con los roles `Admin` y `Cliente`, manifiesto con `requestedAccessTokenVersion: 2`, scope `access_as_user` y la plataforma de escritorio con `http://localhost:8400/callback`. El paso a paso está en el README de la parte 4 (sección 6).

## Cómo ejecutar

```bash
cd ../bd-cine && docker compose up -d       # base de datos
docker compose up -d                         # Redis
cp .env.example .env                         # completar ENTRA_TENANT_ID y ENTRA_CLIENT_ID
npm install
npm run login -- cliente1 && npm run login -- cliente2 && npm run login -- admin
npm run start:dev
```

Pruebas: `request.http` con las peticiones públicas, de cliente y de admin, y los errores 400, 401, 403, 404 y 409 de esta parte.
