export function KpiCard({
  valor,
  etiqueta,
  tono = '',
}: {
  valor: string | number;
  etiqueta: string;
  tono?: '' | 'ok' | 'warn' | 'err';
}) {
  return (
    <div className={'card kpi ' + tono}>
      <div className="value">{valor}</div>
      <div className="label">{etiqueta}</div>
    </div>
  );
}
