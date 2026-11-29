import { Boton, Campo, Selector } from '@/components';
import { filaVacia } from '@/cohortes/horarios';
import type { FilaHorario } from '@/cohortes/tipos';

interface Props {
    filas: FilaHorario[];
    dias: { valor: number; etiqueta: string }[];
    alCambiar: (filas: FilaHorario[]) => void;
    /** Errores con claves "<prefijo>.0.hora_fin" y "<prefijo>" (choque de horario). */
    errores: Record<string, string>;
    prefijo?: string;
    titulo?: string;
}

/** Filas dinamicas de horario: dia + hora de inicio + hora de fin. */
export function EditorHorarios({ filas, dias, alCambiar, errores, prefijo = 'horarios', titulo = 'Horarios' }: Props) {
    const actualizar = (indice: number, cambio: Partial<FilaHorario>) =>
        alCambiar(filas.map((fila, i) => (i === indice ? { ...fila, ...cambio } : fila)));

    const errorGeneral = errores[prefijo];

    return (
        <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-texto">{titulo}</legend>

            {filas.length === 0 && <p className="text-sm text-texto-suave">Sin horarios todavía.</p>}

            {filas.map((fila, indice) => (
                <div key={fila.clave} className="grid grid-cols-1 items-start gap-2 rounded-tema border border-borde bg-superficie-2 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <Selector
                        etiqueta={`Día (fila ${indice + 1})`}
                        vacio="Elige un día"
                        opciones={dias.map((d) => ({ valor: d.valor, texto: d.etiqueta }))}
                        value={fila.dia_semana}
                        error={errores[`${prefijo}.${indice}.dia_semana`]}
                        onChange={(e) => actualizar(indice, { dia_semana: e.target.value })}
                    />
                    <Campo
                        etiqueta="Hora de inicio"
                        type="time"
                        value={fila.hora_inicio}
                        error={errores[`${prefijo}.${indice}.hora_inicio`]}
                        onChange={(e) => actualizar(indice, { hora_inicio: e.target.value })}
                    />
                    <Campo
                        etiqueta="Hora de fin"
                        type="time"
                        value={fila.hora_fin}
                        error={errores[`${prefijo}.${indice}.hora_fin`]}
                        onChange={(e) => actualizar(indice, { hora_fin: e.target.value })}
                    />
                    <Boton
                        type="button"
                        variante="fantasma"
                        className="sm:mt-6"
                        aria-label={`Quitar la fila ${indice + 1} de horario`}
                        onClick={() => alCambiar(filas.filter((_, i) => i !== indice))}
                    >
                        Quitar
                    </Boton>
                </div>
            ))}

            {errorGeneral && (
                <p role="alert" className="text-sm text-peligro">
                    {errorGeneral}
                </p>
            )}

            <Boton type="button" variante="secundario" onClick={() => alCambiar([...filas, filaVacia()])}>
                + Agregar horario
            </Boton>
        </fieldset>
    );
}
