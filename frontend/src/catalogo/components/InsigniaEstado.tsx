import { Insignia } from '@/components';
import type { EstadoComercial } from '../tipos';

const tonos = { borrador: 'neutro', abierto: 'exito', cerrado: 'aviso' } as const;

/** Estado comercial de un programa o modulo. */
export function InsigniaEstado({ estado, etiqueta }: { estado: EstadoComercial; etiqueta: string }) {
    return <Insignia tono={tonos[estado]}>{etiqueta}</Insignia>;
}
