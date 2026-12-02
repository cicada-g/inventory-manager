const BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export interface CampoError {
  campo: string;
  detalle: string;
}

/**
 * Error de la API con el codigo y el mensaje que devuelve el servidor.
 * La interfaz decide que mostrar a partir del codigo, no del texto.
 */
export class ApiError extends Error {
  readonly codigo: string;
  readonly campos: CampoError[];
  readonly estado: number;

  constructor(codigo: string, mensaje: string, estado: number, campos: CampoError[] = []) {
    super(mensaje);
    this.codigo = codigo;
    this.estado = estado;
    this.campos = campos;
  }

  /** Mensaje de un campo concreto, para mostrarlo junto al input (RNF-03). */
  errorDe(campo: string): string | undefined {
    const encontrado = this.campos.find((c) => c.campo === campo);
    return encontrado ? encontrado.detalle : undefined;
  }
}

export interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
}

/**
 * Cliente HTTP de la API.
 *
 * La sesion viaja en una cookie HttpOnly: por eso todas las peticiones van con
 * `credentials: 'include'`. Un 401 significa que la sesion expiro o el
 * usuario la cerro: se avisa para que la aplicacion vuelva al inicio de sesion.
 */
export async function api<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const metodo = opciones.metodo ?? 'GET';

  let url = BASE + ruta;
  if (opciones.params) {
    const consulta = new URLSearchParams();
    for (const [clave, valor] of Object.entries(opciones.params)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        consulta.append(clave, String(valor));
      }
    }
    const cadena = consulta.toString();
    if (cadena) {
      url += '?' + cadena;
    }
  }

  const respuesta = await fetch(url, {
    method: metodo,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
  });

  if (respuesta.status === 204) {
    return undefined as unknown as T;
  }

  const texto = await respuesta.text();
  let cuerpo: any = null;
  try {
    cuerpo = texto ? JSON.parse(texto) : null;
  } catch {
    cuerpo = null;
  }

  if (!respuesta.ok) {
    throw new ApiError(
      cuerpo?.codigo ?? 'ERROR_INTERNO',
      cuerpo?.mensaje ?? 'Ocurrio un error inesperado.',
      respuesta.status,
      cuerpo?.campos ?? [],
    );
  }

  return cuerpo as T;
}

/** Descarga un archivo generado por el servidor (reportes). */
export async function descargar(
  ruta: string,
  params: Record<string, string | number | undefined>,
): Promise<{ blob: Blob; nombre: string }> {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null && valor !== '') {
      consulta.append(clave, String(valor));
    }
  }

  const respuesta = await fetch(BASE + ruta + '?' + consulta.toString(), {
    credentials: 'include',
  });

  if (!respuesta.ok) {
    const texto = await respuesta.text();
    let cuerpo: any = null;
    try {
      cuerpo = texto ? JSON.parse(texto) : null;
    } catch {
      cuerpo = null;
    }
    throw new ApiError(
      cuerpo?.codigo ?? 'ERROR_INTERNO',
      cuerpo?.mensaje ?? 'No se pudo generar el archivo.',
      respuesta.status,
      cuerpo?.campos ?? [],
    );
  }

  const disposicion = respuesta.headers.get('content-disposition') ?? '';
  const coincidencia = disposicion.match(/filename="([^"]+)"/);

  return {
    blob: await respuesta.blob(),
    nombre: coincidencia ? coincidencia[1] : 'reporte',
  };
}
