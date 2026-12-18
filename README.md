# api-cine · PARTE 1 de 4: Fundamentos

Primera entrega incremental del backend del **Sistema de Venta de Entradas de Cine** (NestJS 12 + TypeScript). Deja lista la base técnica sobre la que se construye el resto.

| Parte | Contenido |
| --- | --- |
| **1 (esta)** | Fundamentos: configuración, logs, middlewares, errores, SQL Server, Redis, `/health` |
| 2 | + Seguridad con Microsoft Entra ID, clientes y películas (géneros, sedes, cartelera) con caché en Redis |
| 3 | + Salas, funciones, precarga de catálogos, bloqueo de butacas en Redis y mapa de butacas |
| 4 | + Reservas, vencimiento, pagos (Factory), reportes, Docker, CI/CD y despliegue en Azure (proyecto completo) |

## Qué incluye

- **Arquitectura limpia global**: `src/domain`, `src/application`, `src/infrastructure`, `src/presentation` y `src/modules` (los módulos solo conectan las capas). `npm run lint` verifica que ninguna capa importe de una capa externa.
- **Dominio base**: enums del negocio, errores de dominio y puertos de caché y de salud.
- **Configuración profesional**: `.env` validado con Joi; si falta una variable obligatoria (por ejemplo `PORT`), la API no arranca y dice cuál falta. El servidor escucha en **`PORT`**.
- **Middleware de logging**: método, ruta, código y ms, en consola y en **`logs/log-YYYY-MM-DD.log`**, que cambia de archivo a medianoche.
- **Middleware de validación**: exige `Content-Type: application/json` en POST/PUT/PATCH (415). `ValidationPipe` global, listo para los DTOs.
- **Filtro global de errores**: formato JSON estándar y traducción de errores de dominio a HTTP.
- **Factory Pattern** (`useFactory`): pool de SQL Server y cliente de Redis creados según el `.env`.
- **Redis**: adaptador de caché tolerante a fallos (si Redis cae, la API sigue con SQL Server).
- **`GET /health`**: estado de la API, SQL Server y Redis (200 / 503).

## Cómo ejecutar

```bash
cd ../bd-cine && docker compose up -d     # base de datos (repositorio bd-cine)
docker compose up -d                       # Redis
cp .env.example .env                       # en esta parte, ENTRA_TENANT_ID / ENTRA_CLIENT_ID pueden ser cualquier GUID
npm install
npm run start:dev                          # http://localhost:3000/health
```

Pruebas: `request.http` (extensión REST Client de VS Code).
