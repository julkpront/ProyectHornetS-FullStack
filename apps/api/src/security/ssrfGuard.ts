import dns from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { AppError } from '../lib/appError.js';

/**
 * Guard anti-SSRF (sdd/specs/features/003-ssrf-guard.md).
 * Todo dominio que escriba un usuario pasa por aquí ANTES de cualquier petición de red.
 */

// ---------------------------------------------------------------------------
// 1. Validación del texto del usuario
// ---------------------------------------------------------------------------

const MAX_DOMAIN_LENGTH = 253;
const MAX_LABELS = 127;
const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

function invalidDomain(): AppError {
  return new AppError(400, 'INVALID_DOMAIN', 'El dominio no tiene un formato válido.');
}

/**
 * Normaliza (minúsculas, sin espacios ni punto final) y valida un dominio.
 * Rechaza esquema, credenciales, puerto, rutas, IPs escritas directamente y Unicode sin convertir.
 */
export function normalizeDomain(input: string): string {
  if (typeof input !== 'string') throw invalidDomain();
  const domain = input.trim().toLowerCase().replace(/\.$/, '');

  if (domain.length === 0 || domain.length > MAX_DOMAIN_LENGTH) throw invalidDomain();
  // Una IP literal no es un dominio (cubre IPv4 normal e IPv6).
  if (isIP(domain) !== 0) throw invalidDomain();

  const labels = domain.split('.');
  if (labels.length < 2 || labels.length > MAX_LABELS) throw invalidDomain();
  if (!labels.every((label) => LABEL.test(label))) throw invalidDomain();

  // El TLD debe ser alfabético: descarta formas raras de IP como 0x7f.1 o 127.1 o 2130706433.
  const tld = labels[labels.length - 1] ?? '';
  if (!TLD.test(tld)) throw invalidDomain();

  return domain;
}

// ---------------------------------------------------------------------------
// 2. Rangos de IP no públicos
// ---------------------------------------------------------------------------

const blocked = new BlockList();

const BLOCKED_IPV4: ReadonlyArray<[string, number]> = [
  ['0.0.0.0', 8], // "esta red"
  ['10.0.0.0', 8], // privada
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local (incluye 169.254.169.254, metadatos de la nube)
  ['172.16.0.0', 12], // privada
  ['192.0.0.0', 24], // asignaciones IETF
  ['192.0.2.0', 24], // documentación
  ['192.88.99.0', 24], // relay 6to4
  ['192.168.0.0', 16], // privada
  ['198.18.0.0', 15], // pruebas de rendimiento
  ['198.51.100.0', 24], // documentación
  ['203.0.113.0', 24], // documentación
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reservada (incluye 255.255.255.255)
];

const BLOCKED_IPV6: ReadonlyArray<[string, number]> = [
  ['::', 128], // sin especificar
  ['::1', 128], // loopback
  ['64:ff9b::', 96], // traducción NAT64
  ['100::', 64], // descarte
  ['2001::', 23], // asignaciones IETF (Teredo, etc.)
  ['2001:db8::', 32], // documentación
  ['2002::', 16], // 6to4
  ['fc00::', 7], // privada (ULA)
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
];

for (const [network, prefix] of BLOCKED_IPV4) blocked.addSubnet(network, prefix, 'ipv4');
for (const [network, prefix] of BLOCKED_IPV6) blocked.addSubnet(network, prefix, 'ipv6');

const IPV4_MAPPED = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i;
const IPV4_MAPPED_HEX = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i;

/** Si es una IPv6 que "envuelve" una IPv4 (::ffff:a.b.c.d), devuelve la IPv4 interna. */
function unwrapMappedIpv4(ip: string): string | null {
  const dotted = IPV4_MAPPED.exec(ip);
  if (dotted?.[1]) return dotted[1];
  const hex = IPV4_MAPPED_HEX.exec(ip);
  if (hex?.[1] && hex[2]) {
    const high = parseInt(hex[1], 16);
    const low = parseInt(hex[2], 16);
    return [high >> 8, high & 0xff, low >> 8, low & 0xff].join('.');
  }
  return null;
}

/** true solo si la IP es pública (ni privada, ni loopback, ni link-local, ni reservada…). */
export function isPublicAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 0) return false;
  if (version === 4) return !blocked.check(ip, 'ipv4');

  const mapped = unwrapMappedIpv4(ip);
  if (mapped !== null) return isPublicAddress(mapped);
  // Cualquier otra forma de ::ffff:0:0/96 que no sepamos leer se rechaza.
  if (/^::ffff:/i.test(ip)) return false;
  return !blocked.check(ip, 'ipv6');
}

// ---------------------------------------------------------------------------
// 3. Resolución DNS segura
// ---------------------------------------------------------------------------

export interface ResolvedAddress {
  address: string;
  family: number;
}

/** Resolver inyectable para poder probar sin red. */
export type Resolver = (hostname: string) => Promise<ResolvedAddress[]>;

const systemResolver: Resolver = async (hostname) => {
  try {
    return await dns.promises.lookup(hostname, { all: true, verbatim: true });
  } catch (error) {
    throw error;
  }
};

/**
 * Resuelve el dominio y comprueba TODAS sus IPs. Si una sola no es pública, se rechaza.
 * No se devuelve al usuario a qué IP resolvió (no damos pistas de la red).
 */
export async function resolvePublicAddresses(
  domain: string,
  resolver: Resolver = systemResolver,
): Promise<string[]> {
  try {
    const normalized = normalizeDomain(domain);
    let addresses: ResolvedAddress[];
    try {
      addresses = await resolver(normalized);
    } catch {
      throw new AppError(422, 'DOMAIN_NOT_RESOLVED', 'No se pudo resolver el dominio.');
    }
    if (addresses.length === 0) {
      throw new AppError(422, 'DOMAIN_NOT_RESOLVED', 'No se pudo resolver el dominio.');
    }
    if (!addresses.every(({ address }) => isPublicAddress(address))) {
      throw new AppError(422, 'DOMAIN_NOT_ALLOWED', 'Ese dominio no se puede analizar.');
    }
    return addresses.map(({ address }) => address);
  } catch (error) {
    throw error;
  }
}

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number,
) => void;

/**
 * Crea una función `lookup` para http.Agent / https.Agent.
 * Node la llama justo antes de conectar, así que la IP validada es la misma a la que se conecta:
 * esto evita el DNS rebinding (resolver una vez para comprobar y otra distinta para conectar).
 */
export function createSafeLookup(resolver: Resolver = systemResolver) {
  return (hostname: string, options: dns.LookupOptions, callback: LookupCallback): void => {
    resolvePublicAddresses(hostname, resolver)
      .then((addresses) => {
        const first = addresses[0] ?? '';
        if (options.all) {
          callback(
            null,
            addresses.map((address) => ({ address, family: isIP(address) })),
          );
        } else {
          callback(null, first, isIP(first));
        }
      })
      .catch((error: unknown) => {
        const err = new Error('Conexión bloqueada por el guard anti-SSRF') as NodeJS.ErrnoException;
        err.code = 'ESSRFBLOCKED';
        err.cause = error;
        callback(err, '', 0);
      });
  };
}

export const safeLookup = createSafeLookup();

// ---------------------------------------------------------------------------
// 4. Límites para las peticiones salientes del fingerprinting
// ---------------------------------------------------------------------------

export const OUTBOUND_LIMITS = {
  allowedProtocols: ['http:', 'https:'],
  allowedPorts: [80, 443],
  timeoutMs: 5_000,
  maxResponseBytes: 256 * 1024,
  maxRedirects: 3,
  // Texto definitivo [POR CONFIRMAR con Ciberseguridad] junto con el alcance del fingerprinting.
  userAgent: 'hornet-app-fingerprint/0.1 (proyecto academico The Bridge)',
} as const;
