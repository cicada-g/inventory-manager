import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Limitador de peticiones por IP, en memoria (SDD 4.4, abuse).
 *
 * Nota: con una sola instancia de la API es suficiente. Si mas adelante se
 * corre varias instancias, este servicio debe pasar a un almacen compartido
 * (Redis) para que el limite sea global.
 */
@Injectable()
export class RateLimitService {
  private readonly ventanaMs: number;
  private readonly maximo: number;
  private readonly registro = new Map<string, number[]>();

  // Nest no puede inyectar parametros primitivos: se leen de la configuracion.
  constructor(private readonly config: ConfigService) {
    this.ventanaMs = this.config.get<number>('RATE_LIMIT_WINDOW_MS', 60_000);
    this.maximo = this.config.get<number>('RATE_LIMIT_MAX', 10);
  }

  /** Devuelve true si la peticion esta permitida. */
  permitir(clave: string): boolean {
    const ahora = Date.now();
    const marcas = (this.registro.get(clave) ?? []).filter((t) => ahora - t < this.ventanaMs);

    if (marcas.length >= this.maximo) {
      this.registro.set(clave, marcas);
      return false;
    }

    marcas.push(ahora);
    this.registro.set(clave, marcas);
    return true;
  }

  limpiar(): void {
    this.registro.clear();
  }
}
