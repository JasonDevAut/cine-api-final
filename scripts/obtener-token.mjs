#!/usr/bin/env node
/**
 * Obtiene un access token (JWT) de Microsoft Entra ID con el flujo
 * Authorization Code + PKCE y lo guarda en el .env para usarlo en request.http.
 *
 *   npm run login -- cliente1   → TOKEN_CLIENTE1
 *   npm run login -- cliente2   → TOKEN_CLIENTE2
 *   npm run login -- admin      → TOKEN_ADMIN
 *
 * No usa el flujo "password" (ROPC): la buena práctica actual de OAuth 2.0
 * (RFC 9700) lo prohíbe porque la aplicación vería la contraseña del usuario.
 *
 * Requisitos en el registro "api-cine" de Entra ID:
 *   - Autenticación → plataforma "Aplicaciones móviles y de escritorio" con la
 *     URI http://localhost:8400/callback y "Permitir flujos de cliente público" = Sí.
 *   - Exponer una API → URI api://<client-id> y el ámbito "access_as_user".
 *   - Manifiesto → "requestedAccessTokenVersion": 2.
 */
import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const PUERTO = 8400;
const REDIRECT_URI = `http://localhost:${PUERTO}/callback`;
const TIEMPO_MAXIMO_MS = 3 * 60 * 1000;
const PERFILES = { cliente1: 'TOKEN_CLIENTE1', cliente2: 'TOKEN_CLIENTE2', admin: 'TOKEN_ADMIN' };

const perfil = (process.argv[2] ?? '').toLowerCase();
const variable = PERFILES[perfil];
if (!variable) {
  console.error(`Uso: npm run login -- <${Object.keys(PERFILES).join('|')}>`);
  process.exit(1);
}

if (!existsSync('.env')) {
  console.error(
    'No existe el archivo .env. Cópielo desde .env.example y complete ENTRA_TENANT_ID y ENTRA_CLIENT_ID.',
  );
  process.exit(1);
}
process.loadEnvFile('.env');
const tenantId = process.env.ENTRA_TENANT_ID;
const clientId = process.env.ENTRA_CLIENT_ID;
if (!tenantId || !clientId) {
  console.error('Faltan ENTRA_TENANT_ID o ENTRA_CLIENT_ID en el .env.');
  process.exit(1);
}
const scope = process.env.ENTRA_SCOPE ?? `api://${clientId}/access_as_user`;
const autoridad = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0`;

// PKCE (RFC 7636): verifier aleatorio y challenge = BASE64URL(SHA256(verifier))
const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(16).toString('hex');

const urlLogin = `${autoridad}/authorize?${new URLSearchParams({
  client_id: clientId,
  response_type: 'code',
  redirect_uri: REDIRECT_URI,
  response_mode: 'query',
  scope, // solo el access token de la API: no hace falta openid/profile (Microsoft Graph)
  code_challenge: challenge,
  code_challenge_method: 'S256',
  state,
  prompt: 'select_account', // permite elegir otra cuenta (cliente1, cliente2, admin1)
})}`;

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', REDIRECT_URI);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end();
    return;
  }

  const responder = (ok, mensaje) => {
    res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      `<html><body style="font-family:sans-serif;padding:2rem"><h2>${ok ? '✅' : '❌'} ${mensaje}</h2><p>Puede cerrar esta pestaña.</p></body></html>`,
    );
  };

  try {
    if (url.searchParams.get('error')) {
      throw new Error(
        `${url.searchParams.get('error')}: ${url.searchParams.get('error_description')}`,
      );
    }
    if (url.searchParams.get('state') !== state) throw new Error('El parámetro state no coincide.');
    const code = url.searchParams.get('code');
    if (!code) throw new Error('Entra ID no devolvió el código de autorización.');

    const respuesta = await fetch(`${autoridad}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
        scope, // solo el access token de la API: no hace falta openid/profile (Microsoft Graph)
      }),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok) throw new Error(`${datos.error}: ${datos.error_description}`);

    guardarEnEnv(variable, datos.access_token);
    const claims = JSON.parse(
      Buffer.from(datos.access_token.split('.')[1], 'base64url').toString(),
    );
    responder(true, `Sesión iniciada como ${claims.name ?? claims.preferred_username}`);

    console.log(`\nToken guardado en .env como ${variable}`);
    console.log(`  Usuario : ${claims.name} (${claims.preferred_username ?? '-'})`);
    console.log(
      `  Roles   : ${(claims.roles ?? []).join(', ') || '(ninguno: asigne un rol en Enterprise applications)'}`,
    );
    console.log(
      `  Versión : ${claims.ver} ${claims.ver === '2.0' ? '' : '(¡debe ser 2.0! revise requestedAccessTokenVersion)'}`,
    );
    console.log(`  Vence   : ${new Date(claims.exp * 1000).toLocaleString('es-PE')}`);
    terminar(0);
  } catch (error) {
    responder(false, 'No se pudo iniciar sesión');
    console.error(`\nError: ${error.message}`);
    terminar(1);
  }
});

servidor.listen(PUERTO, () => {
  console.log(`Iniciando sesión para ${perfil} (${variable})...`);
  console.log(`Si el navegador no se abre, copie esta URL:\n\n${urlLogin}\n`);
  abrirNavegador(urlLogin);
});

const temporizador = setTimeout(() => {
  console.error('Tiempo de espera agotado (3 minutos).');
  terminar(1);
}, TIEMPO_MAXIMO_MS);

function terminar(codigo) {
  clearTimeout(temporizador);
  servidor.close(() => process.exit(codigo));
  setTimeout(() => process.exit(codigo), 500).unref();
}

/** Reemplaza (o agrega) VARIABLE=valor en el .env sin tocar el resto. */
function guardarEnEnv(nombre, valor) {
  const contenido = readFileSync('.env', 'utf8');
  const linea = `${nombre}=${valor}`;
  const regex = new RegExp(`^${nombre}=.*$`, 'm');
  const nuevo = regex.test(contenido)
    ? contenido.replace(regex, () => linea)
    : `${contenido.trimEnd()}\n${linea}\n`;
  writeFileSync('.env', nuevo);
}

function abrirNavegador(url) {
  const esWsl =
    process.platform === 'linux' && /microsoft/i.test(readFileSync('/proc/version', 'utf8'));
  const [comando, args] =
    process.platform === 'win32' || esWsl
      ? ['powershell.exe', ['-NoProfile', '-Command', `Start-Process '${url}'`]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    spawn(comando, args, { stdio: 'ignore', detached: true })
      .on('error', () => {})
      .unref();
  } catch {
    // Se mostró la URL para abrirla a mano
  }
}
