export function EmptyState({
  mensaje = 'No se encontraron registros.',
  accion,
}: {
  mensaje?: string;
  accion?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <p>{mensaje}</p>
      {accion}
    </div>
  );
}
