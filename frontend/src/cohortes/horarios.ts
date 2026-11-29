import type { FilaHorario, Horario } from './tipos';

let contador = 0;

/**
 * Fila nueva de horario, como la plantilla de las vistas Blade:
 * el primer dia de la lista, de 19:00 a 21:00.
 */
export function filaNueva(dia: number | string = 1): FilaHorario {
    contador += 1;
    return { clave: `fila-${contador}`, dia_semana: String(dia), hora_inicio: '19:00', hora_fin: '21:00' };
}

export function filasDesde(horarios: Horario[] | undefined): FilaHorario[] {
    return (horarios ?? []).map((horario) => ({
        ...filaNueva(horario.dia_semana),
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

/**
 * "AAAA-MM-DD" a "dd/mm/AAAA" (o "dd/mm/aa" con anioCorto), como
 * ->format('d/m/Y') y ->format('d/m/y') en las vistas Blade.
 */
export function fechaCorta(valor: string | null, anioCorto = false): string {
    if (!valor) {
        return '';
    }

    const [anio, mes, dia] = valor.slice(0, 10).split('-');
    return `${dia}/${mes}/${anioCorto ? anio.slice(2) : anio}`;
}
