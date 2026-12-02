import type { ReactNode } from 'react';

export interface PropsModal {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  confirmar?: () => void;
  textoConfirmar?: string;
  textoCancelar?: string;
  peligro?: boolean;
}

/**
 * Ventana modal. En el prototipo se abria con `:target`; en React la controla
 * el estado, con las mismas clases `modal` y `modal-box`.
 */
export function Modal({
  abierto,
  titulo,
  onCerrar,
  children,
  confirmar,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  peligro = false,
}: PropsModal) {
  if (!abierto) {
    return null;
  }

  return (
    <div
      className="modal"
      style={{ display: 'flex' }}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          onCerrar();
        }
      }}
    >
      <div className="modal-box">
        <h2>{titulo}</h2>
        <div>{children}</div>
        <div className="form-actions">
          {confirmar && (
            <button
              type="button"
              className={'btn ' + (peligro ? 'danger' : '')}
              onClick={confirmar}
            >
              {textoConfirmar}
            </button>
          )}
          <button type="button" className="btn secondary" onClick={onCerrar}>
            {textoCancelar}
          </button>
        </div>
      </div>
    </div>
  );
}
