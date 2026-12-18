import Joi from 'joi';

const guid = Joi.string().guid({
  version: ['uuidv1', 'uuidv2', 'uuidv3', 'uuidv4', 'uuidv5', 'uuidv7'],
});

/**
 * Esquema de las variables de entorno. Si falta una obligatoria o tiene un
 * formato inválido, la aplicación no arranca y el error nombra la variable.
 */
export const esquemaEntorno = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production').default('development'),
  PORT: Joi.number().port().required(),
  TZ: Joi.string().default('America/Lima'),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().default(1433),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  DB_ENCRYPT: Joi.boolean().default(false),

  REDIS_URL: Joi.string()
    .uri({ scheme: ['redis', 'rediss'] })
    .required(),
  SEAT_LOCK_TTL_SECONDS: Joi.number().integer().min(30).max(1800).default(300),
  CATALOGO_CACHE_TTL_SECONDS: Joi.number().integer().min(60).default(86400),

  RESERVA_VENCIMIENTO_MINUTOS: Joi.number().integer().min(1).max(120).default(10),

  LOG_DIR: Joi.string().default('logs'),

  ENTRA_TENANT_ID: guid.required(),
  ENTRA_CLIENT_ID: guid.required(),
}).unknown(true); // permite TOKEN_CLIENTE1, TOKEN_ADMIN, etc. que usa request.http
