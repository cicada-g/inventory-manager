import { esFechaValida } from '../api/formato';

export interface PropsDatePicker {
  id: string;
  valor: string;
  onChange: (valor: string) => void;
  error?: string;
  ayuda?: string;
  requerido?: boolean;
}

/**
 * Campo de fecha que SIEMPRE muestra AAAA-MM-DD (RNF-04).
 *
 * El prototipo usaba `input type="date"`, que muestra el formato del
 * navegador (11/11/2026): ese es el punto 5 de los puntos abiertos del SRS.
 * Aqui el campo es de texto con validacion estricta del formato.
 */
export function DatePicker({ id, valor, onChange, error, ayuda, requerido }: PropsDatePicker) {
  const formatoInvalido = valor.length > 0 && !esFechaValida(valor);

  return (
    <>
      <input
        id={id}
        name={id}
        type="text"
        inputMode="numeric"
        placeholder="AAAA-MM-DD"
        maxLength={10}
        value={valor}
        required={requerido}
        aria-invalid={formatoInvalido || Boolean(error)}
        onChange={(evento) => onChange(evento.target.value)}
        style={formatoInvalido ? { borderColor: 'var(--err)' } : undefined}
      />
      {formatoInvalido && !error && (
        <p className="help err">La fecha debe tener el formato AAAA-MM-DD.</p>
      )}
      {!formatoInvalido && error && (
        <p className="help err" role="alert">
          {error}
        </p>
      )}
      {!formatoInvalido && !error && ayuda && <p className="help">{ayuda}</p>}
    </>
  );
}
