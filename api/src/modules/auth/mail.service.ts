import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

/**
 * Envio de correo (RI-05, T-03).
 *
 * Si SMTP no esta configurado (entorno de desarrollo), el enlace se escribe
 * en la consola en lugar de fallar: el flujo se puede probar completo.
 * El envio nunca revierte la operacion del usuario (SDD 6.3).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transportador: Transporter | null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    if (!host) {
      this.transportador = null;
      this.logger.warn('SMTP_HOST no configurado: los correos se mostraran en la consola');
      return;
    }
    this.transportador = createTransport({
      host,
      port: this.config.get<number>('SMTP_PORT', 587),
      secure: this.config.get<boolean>('SMTP_SECURE', false),
      auth: {
        user: this.config.get<string>('SMTP_USER'),
        pass: this.config.get<string>('SMTP_PASSWORD'),
      },
    });
  }

  async enviarRecuperacion(destino: string, enlace: string): Promise<void> {
    const remitente = this.config.get<string>('SMTP_FROM', 'Inventory Manager <no-reply@example.com>');
    const asunto = 'Recuperacion de contrasena - Inventory Manager';
    const cuerpo = [
      'Hola,',
      '',
      'Solicitaste restablecer la contrasena de tu cuenta en Inventory Manager.',
      'Haz clic en el enlace siguiente (es valido por 30 minutos y se puede usar una sola vez):',
      '',
      enlace,
      '',
      'Si no solicitaste el cambio, ignora este mensaje.',
    ].join(String.fromCharCode(10));

    if (!this.transportador) {
      this.logger.warn('Enlace de recuperacion para ' + destino + ': ' + enlace);
      return;
    }

    try {
      await this.transportador.sendMail({ from: remitente, to: destino, subject: asunto, text: cuerpo });
    } catch (error) {
      this.logger.error(
        'No se pudo enviar el correo de recuperacion: ' +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }
}
