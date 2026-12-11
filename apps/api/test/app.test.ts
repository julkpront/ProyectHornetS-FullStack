import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { createTestPool, CSRF, testEnv, testLogger } from './helpers.js';

const env = testEnv({ CORS_ORIGINS: 'https://permitido.example' });
const pool = createTestPool();
const app = buildApp(env, testLogger, pool);

afterAll(async () => {
  await pool.end();
});

describe('GET /api/v1/health', () => {
  it('responde 200 con status ok y nada más', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('incluye las cabeceras de seguridad y un X-Request-Id', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    // Spec 004: las teselas del mapa solo pueden venir de tile.openstreetmap.org
    expect(res.headers['content-security-policy']).toContain(
      "img-src 'self' data: https://tile.openstreetmap.org;",
    );
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('ignora el X-Request-Id que manda el cliente', async () => {
    const res = await request(app).get('/api/v1/health').set('X-Request-Id', 'inventado');
    expect(res.headers['x-request-id']).not.toBe('inventado');
  });
});

describe('Rutas protegidas por defecto', () => {
  it('una ruta de la API sin sesión → 401 con el formato único', async () => {
    const res = await request(app).get('/api/v1/cualquier-cosa');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: {
        code: 'UNAUTHENTICATED',
        message: expect.any(String) as string,
        requestId: res.headers['x-request-id'] as string,
      },
    });
  });

  it('una ruta fuera de /api/v1 → 404', async () => {
    const res = await request(app).get('/api/otra');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Defensa CSRF', () => {
  it('POST sin X-Requested-With → 403', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_HEADER_MISSING');
  });

  it('GET no necesita la cabecera', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
  });
});

describe('Errores al leer el cuerpo', () => {
  it('JSON mal formado → 400 sin stacktrace', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set(CSRF)
      .set('Content-Type', 'application/json')
      .send('{"roto":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.(ts|js)/);
  });

  it('cuerpo de más de 10 kB → 413', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set(CSRF)
      .send({ relleno: 'x'.repeat(11 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('CORS', () => {
  it('no autoriza un origen que no está en la lista', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://malicioso.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('autoriza un origen de la lista', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://permitido.example');
    expect(res.headers['access-control-allow-origin']).toBe('https://permitido.example');
  });
});

describe('Variables de entorno', () => {
  const base = { DATABASE_URL: 'postgres://localhost:5432/x', JWT_SECRET: 'x'.repeat(32) };

  it('rechaza un PORT no numérico sin mostrar su valor', () => {
    expect(() => parseEnv({ ...base, PORT: 'secreto-raro' })).toThrow(/PORT/);
    expect(() => parseEnv({ ...base, PORT: 'secreto-raro' })).not.toThrow(/secreto-raro/);
  });

  it('rechaza un origen CORS que no es una URL', () => {
    expect(() => parseEnv({ ...base, CORS_ORIGINS: 'no-es-url' })).toThrow(/CORS_ORIGINS/);
  });

  it('exige DATABASE_URL y un JWT_SECRET de al menos 32 caracteres', () => {
    expect(() => parseEnv({ JWT_SECRET: 'corta' })).toThrow(/DATABASE_URL, JWT_SECRET/);
    expect(() => parseEnv({ ...base, DATABASE_URL: 'https://no-es-postgres' })).toThrow(
      /DATABASE_URL/,
    );
  });
});
