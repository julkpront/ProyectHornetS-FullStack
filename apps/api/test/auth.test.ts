import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { migrateDown, migrateUp } from '../src/db/migrations.js';
import { UserRepository } from '../src/modules/auth/auth.repository.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import {
  createTestPool,
  CSRF,
  hasTestDatabase,
  resetDatabase,
  testEnv,
  testLogger,
} from './helpers.js';

const EMAIL = 'vendedora@empresa.test';
const PASSWORD = 'contraseña-de-prueba-larga';

/** Extrae la cookie de sesión de la respuesta (supertest no reenvía cookies Secure por http). */
function sessionCookie(res: request.Response): string {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  const session = cookies?.find((cookie) => cookie.startsWith('hornet_session='));
  if (!session) throw new Error('No hay cookie de sesión');
  return session.split(';')[0] ?? '';
}

describe.skipIf(!hasTestDatabase)('Login y sesión (requiere TEST_DATABASE_URL)', () => {
  const env = testEnv();
  const pool = createTestPool();
  const users = new UserRepository(pool, testLogger);
  const authService = new AuthService(users, env);
  const app = buildApp(env, testLogger, pool);
  let userId = '';

  beforeAll(async () => {
    await resetDatabase(pool);
    const user = await authService.createUser(EMAIL, PASSWORD, 'sales');
    userId = user.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  function login(body: object) {
    return request(app).post('/api/v1/auth/login').set(CSRF).send(body);
  }

  it('login correcto → 200, cookie segura y el token NO va en el cuerpo', async () => {
    const res = await login({ email: EMAIL.toUpperCase(), password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: userId, email: EMAIL, role: 'sales' } });
    expect(JSON.stringify(res.body)).not.toMatch(/eyJ/); // un JWT empieza por eyJ

    const raw = (res.headers['set-cookie'] as unknown as string[]).join(';');
    expect(raw).toMatch(/HttpOnly/);
    expect(raw).toMatch(/Secure/);
    expect(raw).toMatch(/SameSite=Strict/);
  });

  it('contraseña incorrecta y email inexistente dan la MISMA respuesta', async () => {
    const wrongPassword = await login({ email: EMAIL, password: 'otra-contraseña-cualquiera' });
    const unknownEmail = await login({ email: 'nadie@empresa.test', password: PASSWORD });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.message).toBe(wrongPassword.body.error.message);
  });

  it('cuerpo inválido → 400 sin repetir lo enviado', async () => {
    const res = await login({ email: 'no-es-un-email', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).not.toContain('no-es-un-email');
  });

  it('/auth/me con sesión devuelve el usuario sin el hash', async () => {
    const cookie = sessionCookie(await login({ email: EMAIL, password: PASSWORD }));
    const res = await request(app).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(EMAIL);
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
  });

  it('/auth/me sin cookie o con cookie manipulada → 401', async () => {
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    const res = await request(app).get('/api/v1/auth/me').set('Cookie', 'hornet_session=basura');
    expect(res.status).toBe(401);
  });

  it('JWT con algoritmo "none", con otra clave o caducado → 401', async () => {
    const base = { sub: userId, role: 'sales', iss: 'hornet-app', aud: 'hornet-app' };
    const none = jwt.sign(base, '', { algorithm: 'none' });
    const otherKey = jwt.sign(base, 'otra-clave-distinta-de-al-menos-32-caracteres');
    const expired = jwt.sign({ ...base, exp: Math.floor(Date.now() / 1000) - 60 }, env.JWT_SECRET);
    for (const token of [none, otherKey, expired]) {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', `hornet_session=${token}`);
      expect(res.status).toBe(401);
    }
  });

  it('usuario desactivado → 401 aunque tenga una cookie válida', async () => {
    const cookie = sessionCookie(await login({ email: EMAIL, password: PASSWORD }));
    await users.setActive(userId, false);
    try {
      expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
      expect((await login({ email: EMAIL, password: PASSWORD })).status).toBe(401);
    } finally {
      await users.setActive(userId, true);
    }
  });

  it('logout borra la cookie', async () => {
    const cookie = sessionCookie(await login({ email: EMAIL, password: PASSWORD }));
    const res = await request(app).post('/api/v1/auth/logout').set(CSRF).set('Cookie', cookie);
    expect(res.status).toBe(204);
    const raw = (res.headers['set-cookie'] as unknown as string[]).join(';');
    expect(raw).toMatch(/hornet_session=;/);
    expect(raw).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it('contraseña corta al crear usuario → error', async () => {
    await expect(authService.createUser('corta@empresa.test', 'corta', 'sales')).rejects.toThrow(
      /entre 12 y 200/,
    );
  });

  it('el undécimo intento de login en 15 minutos → 429', async () => {
    const freshApp = buildApp(env, testLogger, pool); // contador de intentos nuevo
    const attempt = () =>
      request(freshApp)
        .post('/api/v1/auth/login')
        .set(CSRF)
        .send({ email: 'x@y.test', password: 'z' });
    for (let i = 0; i < 10; i += 1) {
      expect((await attempt()).status).toBe(401);
    }
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
  }, 60_000);
});

describe.skipIf(!hasTestDatabase)('Migraciones (requiere TEST_DATABASE_URL)', () => {
  it('down deshace la tabla users y up la vuelve a crear', async () => {
    const pool = createTestPool();
    try {
      await migrateUp(pool, testLogger);
      expect(await migrateDown(pool, testLogger)).toBe('001_create_users');
      const gone = await pool.query("SELECT to_regclass('public.users') AS t");
      expect(gone.rows[0].t).toBeNull();
      expect(await migrateUp(pool, testLogger)).toEqual(['001_create_users']);
    } finally {
      await pool.end();
    }
  });
});
