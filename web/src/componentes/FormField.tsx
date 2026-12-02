import type { ReactNode } from 'react';

export interface PropsFormField {
  etiqueta: string;
  htmlFor: string;
  error?: string;
  ayuda?: string;
  children: ReactNode;
  obligatorio?: boolean;
}

/**
 * Campo de formulario con etiqueta asociada (RNF-05) y mensaje de error.
 * La etiqueta usa `htmlFor`, asi que el campo recibe el foco al pulsarla.
 */
export function FormField({
  etiqueta,
  htmlFor,
  error,
  ayuda,
  children,
  obligatorio,
}: PropsFormField) {
  return (
    <div>
      <label htmlFor={htmlFor}>
        {etiqueta}
        {obligatorio && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="help err" role="alert">
          {error}
        </p>
      ) : ayuda ? (
        <p className="help">{ayuda}</p>
      ) : null}
    </div>
  );
}
