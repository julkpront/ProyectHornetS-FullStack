import type { CookieOptions } from 'express';

export const SESSION_COOKIE_NAME = 'hornet_session';

/**
 * Opciones de la cookie de sesión (sdd/rules/comun/06-seguridad-y-checklist-pr.md):
 * - httpOnly: JavaScript del navegador no puede leerla (protege frente a XSS).
 * - secure: solo viaja por HTTPS. Los navegadores tratan http://localhost como seguro,
 *   así que en desarrollo también funciona (en Chrome, Edge y Firefox).
 * - sameSite strict: el navegador no la envía en peticiones que vienen de otras webs (CSRF).
 */
export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
  };
}
