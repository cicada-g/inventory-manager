import { DeepPartial, FindManyOptions, FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';

/**
 * Capa de acceso a datos con aislamiento por negocio (AD-07, RNF-15).
 *
 * Toda lectura y toda escritura pasan por aqui y SIEMPRE llevan el
 * negocio_id de la sesion. No existe un metodo que consulte sin negocio: si
 * el aislamiento depende de que cada consulta se acuerde de filtrar, un solo
 * olvido es una fuga de datos entre empresas.
 *
 * Aplica a las tablas que tienen la columna negocio_id. Las que no la tienen
 * (usuario, rol, permiso) se consultan por su naturaleza global o a traves de
 * la tabla puente usuario_negocio.
 */
export abstract class NegocioRepository<T extends ObjectLiteral> {
  protected constructor(
    protected readonly repositorio: Repository<T>,
    protected readonly columnaNegocio: string = 'negocio_id',
  ) {}

  /** Busca por id exigiendo que pertenezca al negocio. */
  async buscarEnNegocio(id: number, negocioId: number): Promise<T | null> {
    const where = { id, [this.columnaNegocio]: negocioId } as unknown as FindOptionsWhere<T>;
    return this.repositorio.findOne({ where });
  }

  /** Lista los registros del negocio. */
  async listarEnNegocio(negocioId: number, opciones: FindManyOptions<T> = {}): Promise<T[]> {
    const where = {
      ...((opciones.where ?? {}) as Record<string, unknown>),
      [this.columnaNegocio]: negocioId,
    } as unknown as FindOptionsWhere<T>;
    return this.repositorio.find({ ...opciones, where });
  }

  /** Cuenta los registros del negocio. */
  async contarEnNegocio(negocioId: number, filtros: object = {}): Promise<number> {
    const where = {
      ...(filtros as Record<string, unknown>),
      [this.columnaNegocio]: negocioId,
    } as unknown as FindOptionsWhere<T>;
    return this.repositorio.count({ where });
  }

  /** Guarda un registro fijando su negocio_id (no se puede guardar en otro). */
  async guardarEnNegocio(registro: DeepPartial<T>, negocioId: number): Promise<T> {
    const conNegocio = {
      ...registro,
      [this.columnaNegocio]: negocioId,
    } as DeepPartial<T>;
    return this.repositorio.save(conNegocio);
  }
}
