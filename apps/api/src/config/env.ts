import { z } from 'zod';

/**
 * Esquema de las variables de entorno.
 * Si falta alguna obligatoria o tiene un formato incorrecto, la API no arranca.
 * Así un error de configuración se detecta al desplegar y no en mitad de una petición.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  // Lista separada por comas. Vacía = ningún origen externo permitido.
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    )
    .pipe(z.array(z.url())),
  // Número de proxies delante de la app (Render pone 1). Necesario para que el rate limit vea la IP real.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  // Conexión a PostgreSQL. Formato: postgres://usuario:contraseña@host:puerto/base_de_datos
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Clave para firmar el JWT de sesión. Mínimo 32 caracteres aleatorios.
  JWT_SECRET: z.string().min(32),
  // Duración de la sesión en minutos (vida corta).
  JWT_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(120),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(raw: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    // Solo se muestran los NOMBRES de las variables con problemas, nunca sus valores.
    const invalidKeys = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Variables de entorno inválidas o ausentes: ${invalidKeys}`);
  }
  return result.data;
}
