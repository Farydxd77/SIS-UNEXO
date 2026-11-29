import { Insignia } from '@/components';

type Tono = 'neutro' | 'primario' | 'exito' | 'peligro' | 'aviso';

const tonos: Record<string, Tono> = {
    planificado: 'neutro',
    en_convocatoria: 'primario',
    habilitado: 'aviso',
    en_curso: 'primario',
    finalizado: 'exito',
    cancelado: 'peligro',
};

/** Estado de una cohorte o un grupo con su color. */
export function InsigniaEstado({ estado, etiqueta }: { estado: string; etiqueta: string }) {
    return <Insignia tono={tonos[estado] ?? 'neutro'}>{etiqueta}</Insignia>;
}
