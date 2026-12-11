/**
 * Error "controlado": lo lanzamos nosotros a propósito y su mensaje SÍ puede verlo el cliente.
 * Cualquier otro error se considera interno y el cliente solo recibe un mensaje genérico.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}
