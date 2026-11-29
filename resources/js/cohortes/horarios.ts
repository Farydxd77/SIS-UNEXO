import type { FilaHorario, Horario } from './tipos';

let contador = 0;

/** Clave estable para cada fila (React necesita una key que no sea el indice). */
export function filaVacia(): FilaHorario {
    contador += 1;
    return { clave: `fila-${contador}`, dia_semana: '', hora_inicio: '', hora_fin: '' };
}

export function filasDesde(horarios: Horario[] | undefined): FilaHorario[] {
    return (horarios ?? []).map((horario) => ({
        ...filaVacia(),
        dia_semana: String(horario.dia_semana),
        hora_inicio: horario.hora_inicio.slice(0, 5),
        hora_fin: horario.hora_fin.slice(0, 5),
    }));
}

/**
 * Validacion en el cliente de las filas de horario. Devuelve los errores con
 * las mismas claves que el servidor ("horarios.0.hora_fin"), asi se pintan igual.
 */
export function validarHorarios(filas: FilaHorario[], prefijo = 'horarios'): Record<string, string> {
    const errores: Record<string, string> = {};

    filas.forEach((fila, indice) => {
        const base = `${prefijo}.${indice}`;

        if (fila.dia_semana === '') {
            errores[`${base}.dia_semana`] = 'Cada fila de horario necesita un día.';
        }
        if (fila.hora_inicio === '') {
            errores[`${base}.hora_inicio`] = 'Cada fila de horario necesita hora de inicio.';
        }
        if (fila.hora_fin === '') {
            errores[`${base}.hora_fin`] = 'Cada fila de horario necesita hora de fin.';
        } else if (fila.hora_inicio !== '' && fila.hora_fin <= fila.hora_inicio) {
            errores[`${base}.hora_fin`] = 'La hora de fin debe ser posterior a la de inicio.';
        }
    });

    return errores;
}

export function resumenHorarios(horarios: Horario[] | undefined): string {
    if (!horarios || horarios.length === 0) {
        return 'Sin horario';
    }

    return horarios.map((h) => `${(h.dia ?? '').slice(0, 3)} ${h.hora_inicio}-${h.hora_fin}`).join(', ');
}
