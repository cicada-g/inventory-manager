export interface PuntoGrafica {
  etiqueta: string;
  valor: number;
  valorSecundario?: number;
}

/**
 * Grafica de barras CSS, igual que la del prototipo (sin librerias).
 * La primera serie es azul y la segunda es ambar, como en el prototipo.
 */
export function BarChart({
  puntos,
  etiquetaSerie = 'Entradas',
  etiquetaSecundaria = 'Salidas',
}: {
  puntos: PuntoGrafica[];
  etiquetaSerie?: string;
  etiquetaSecundaria?: string;
}) {
  if (puntos.length === 0) {
    return <div className="empty">Sin datos para graficar.</div>;
  }

  const maximo = Math.max(
    1,
    ...puntos.flatMap((p) => [p.valor, p.valorSecundario ?? 0]),
  );

  return (
    <div>
      <div className="chart">
        {puntos.map((punto, indice) => (
          <div className="group" key={indice}>
            <div
              className="bar"
              style={{ height: Math.round((punto.valor / maximo) * 100) + '%' }}
              title={etiquetaSerie + ': ' + punto.valor}
            />
            {punto.valorSecundario !== undefined && (
              <div
                className="bar out"
                style={{ height: Math.round((punto.valorSecundario / maximo) * 100) + '%' }}
                title={etiquetaSecundaria + ': ' + punto.valorSecundario}
              />
            )}
          </div>
        ))}
      </div>
      <div className="chart-labels">
        {puntos.map((punto, indice) => (
          <span key={indice}>{punto.etiqueta}</span>
        ))}
      </div>
      <div className="legend">
        <span className="dot" />
        {etiquetaSerie}
        <span className="dot out" />
        {etiquetaSecundaria}
      </div>
    </div>
  );
}
