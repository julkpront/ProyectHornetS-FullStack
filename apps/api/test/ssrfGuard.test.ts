import { describe, expect, it } from 'vitest';
import {
  createSafeLookup,
  isPublicAddress,
  normalizeDomain,
  resolvePublicAddresses,
  type Resolver,
} from '../src/security/ssrfGuard.js';

/** Resolver falso: nunca se sale a Internet en los tests. */
function fakeResolver(entries: Record<string, string[]>): Resolver {
  const table = new Map(Object.entries(entries));
  return async (hostname) => {
    const ips = table.get(hostname);
    if (!ips) throw new Error('ENOTFOUND');
    return ips.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
  };
}

describe('normalizeDomain: acepta dominios válidos', () => {
  it.each([
    ['empresa.test', 'empresa.test'],
    ['  Empresa.TEST  ', 'empresa.test'],
    ['sub.empresa-ejemplo.es.', 'sub.empresa-ejemplo.es'],
    ['xn--espaa-rta.es', 'xn--espaa-rta.es'],
  ])('%j → %j', (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });
});

describe('normalizeDomain: rechaza todo lo que no es un dominio', () => {
  it.each([
    ['vacío', ''],
    ['localhost (sin TLD)', 'localhost'],
    ['IPv4 literal', '127.0.0.1'],
    ['metadatos de la nube', '169.254.169.254'],
    ['IPv6 loopback', '::1'],
    ['IPv6 entre corchetes', '[::1]'],
    ['IPv4 mapeada en IPv6', '::ffff:127.0.0.1'],
    ['IP en decimal', '2130706433'],
    ['IP en octal', '0177.0.0.1'],
    ['IP en hexadecimal', '0x7f.0.0.1'],
    ['IP abreviada', '127.1'],
    ['con esquema', 'http://empresa.test'],
    ['con credenciales', 'usuario@empresa.test'],
    ['con puerto', 'empresa.test:8080'],
    ['con ruta', 'empresa.test/admin'],
    ['con espacios internos', 'empre sa.test'],
    ['etiqueta que empieza por guion', '-empresa.test'],
    ['etiqueta vacía', 'empresa..test'],
    ['Unicode sin convertir', 'españa.es'],
    ['demasiado largo', `${'a'.repeat(63)}.`.repeat(4) + 'test'],
    ['etiqueta de más de 63', `${'a'.repeat(64)}.test`],
  ])('%s: %j', (_name, input) => {
    expect(() => normalizeDomain(input)).toThrow(/formato válido/);
  });
});

describe('isPublicAddress', () => {
  it.each([
    '10.0.0.1',
    '172.16.5.4',
    '172.31.255.255',
    '192.168.1.1',
    '127.0.0.1',
    '127.255.255.254',
    '0.0.0.0',
    '169.254.169.254',
    '100.64.0.1',
    '192.0.2.10',
    '198.18.0.1',
    '224.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::ffff:169.254.169.254',
    '::ffff:10.0.0.1',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    'ff02::1',
    '2001:db8::1',
    '64:ff9b::a00:1',
    'no-es-ip',
  ])('%s NO es pública', (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });

  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8'])(
    '%s SÍ es pública',
    (ip) => {
      expect(isPublicAddress(ip)).toBe(true);
    },
  );
});

describe('resolvePublicAddresses', () => {
  const resolver = fakeResolver({
    'publica.test': ['93.184.216.34'],
    'privada.test': ['192.168.0.10'],
    'mixta.test': ['93.184.216.34', '10.0.0.5'],
    'metadatos.test': ['169.254.169.254'],
    'loopback6.test': ['::1'],
    'mapeada.test': ['::ffff:127.0.0.1'],
  });

  it('dominio que resuelve a IP pública → devuelve sus IPs', async () => {
    await expect(resolvePublicAddresses('publica.test', resolver)).resolves.toEqual([
      '93.184.216.34',
    ]);
  });

  it.each(['privada.test', 'mixta.test', 'metadatos.test', 'loopback6.test', 'mapeada.test'])(
    '%s resuelve a una IP no pública → DOMAIN_NOT_ALLOWED',
    async (domain) => {
      await expect(resolvePublicAddresses(domain, resolver)).rejects.toMatchObject({
        code: 'DOMAIN_NOT_ALLOWED',
        status: 422,
      });
    },
  );

  it('dominio que no resuelve → DOMAIN_NOT_RESOLVED', async () => {
    await expect(resolvePublicAddresses('noexiste.test', resolver)).rejects.toMatchObject({
      code: 'DOMAIN_NOT_RESOLVED',
    });
  });

  it('valida el formato antes de resolver', async () => {
    await expect(resolvePublicAddresses('usuario@publica.test', resolver)).rejects.toMatchObject({
      code: 'INVALID_DOMAIN',
    });
  });
});

describe('safeLookup (protección frente a DNS rebinding)', () => {
  // Simula un DNS "tramposo": la primera vez da una IP pública y la segunda una privada.
  let calls = 0;
  const rebinding: Resolver = async () => {
    calls += 1;
    return [{ address: calls === 1 ? '93.184.216.34' : '127.0.0.1', family: 4 }];
  };
  const lookup = createSafeLookup(rebinding);

  function run(hostname: string) {
    return new Promise<{ err: NodeJS.ErrnoException | null; address: unknown }>((resolve) => {
      lookup(hostname, {}, (err, address) => resolve({ err, address }));
    });
  }

  it('valida en cada conexión: la segunda resolución (privada) se bloquea', async () => {
    const first = await run('rebinding.test');
    expect(first.err).toBeNull();
    expect(first.address).toBe('93.184.216.34');

    const second = await run('rebinding.test');
    expect(second.err?.code).toBe('ESSRFBLOCKED');
  });
});
