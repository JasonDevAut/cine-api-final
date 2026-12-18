# api-cine · PARTE 3 de 4: Salas, funciones y butacas

Tercera entrega incremental del backend del **Sistema de Venta de Entradas de Cine**. Incluye todo lo de las **partes 1 y 2** más la programación de funciones y la elección de butacas sin que dos clientes tomen la misma.

| Parte | Contenido |
| --- | --- |
| 1 | Fundamentos: configuración, logs, middlewares, errores, SQL Server, Redis, `/health` |
| 2 | + Seguridad con Microsoft Entra ID, clientes y películas (géneros, sedes, cartelera) con caché en Redis |
| **3 (esta)** | + Salas, funciones, precarga de catálogos, bloqueo de butacas en Redis y mapa de butacas |
| 4 | + Reservas, vencimiento, pagos (Factory), reportes, Docker, CI/CD y despliegue en Azure (proyecto completo) |

## Qué se agrega

- **Salas** (admin): `GET/POST/PATCH /salas`. Al crear una sala se generan sus butacas (filas × columnas, con preferenciales y de discapacidad).
- **Funciones**:
  - Públicas: `GET /funciones?peliculaId=&sedeId=&fecha=` y `/funciones/:id`.
  - Admin: `POST/PATCH/DELETE`. No se permiten funciones en el pasado ni solapadas en la misma sala.
- **Precarga de catálogos en Redis**: al arrancar, `CatalogoPrecargaService` carga películas, géneros, sedes, salas y la distribución de butacas de cada sala. La cartelera de funciones se cachea 5 minutos.
- **Bloqueo temporal de butacas en Redis** (`POST/DELETE /funciones/:id/butacas/bloquear`): scripts **Lua** atómicos. Se bloquean todas las butacas pedidas o ninguna, y solo el dueño puede liberar su bloqueo. Si otro cliente ya tiene la butaca, responde **409**. Si Redis no está disponible, responde **503**.
- **Mapa de butacas** (`GET /funciones/:id/butacas`, público): libre / bloqueada / reservada / vendida. Combina la distribución de la sala (Redis), las ocupadas en la BD (caché de 60 s) y los bloqueos del momento.

Pendiente para la parte 4: convertir los bloqueos en **reservas** (`sp_RegistrarReserva`), pagarlas (`sp_RegistrarPago`), el vencimiento y los reportes.

## Cómo ejecutar

Igual que la parte 2 (base de datos, Redis, `.env`, `npm run login` y `npm run start:dev`). En `request.http` está la **demo de concurrencia**: cliente1 bloquea la butaca y cliente2 recibe 409.
