import { ValueTransformer } from 'typeorm';

/**
 * MySQL devuelve los DECIMAL como cadena. Sin este transformador, el precio
 * de venta llegaria al cliente como '2400.00' (texto) y una comparacion con
 * 2400 seria falsa. El dinero viaja como numero.
 */
export const decimalTransformer: ValueTransformer = {
  to: (valor: number | null): number | null => valor,
  from: (valor: string | null): number | null =>
    valor === null || valor === undefined ? null : Number(valor),
};
