import { filaNueva } from '@/cohortes/horarios';
import type { DatosGrupo, FilaHorario, Grupo, OpcionesPlanificacion } from '@/cohortes/tipos';

interface Props {
    datos: DatosGrupo;
    alCambiar: (cambio: Partial<DatosGrupo>) => void;
    /** Grupo que se edita; sin el, es uno nuevo. */
    grupo: Grupo | null;
    opciones: OpcionesPlanificacion | null;
    /** Errores con las claves del servidor ("modulo_id", "horarios.0.hora_fin"...). */
    errores: Record<string, string>;
}

/** Campos compartidos por crear y editar un grupo, como grupos/campos.blade.php. */
export function CamposGrupo({ datos, alCambiar, grupo, opciones, errores }: Props) {
    const dias = opciones?.dias ?? [];
    const mensajes = [...new Set(Object.values(errores))];
    const invalido = (campo: keyof DatosGrupo) => (errores[campo] ? 'is-invalid' : '');

    const cambiarHorario = (indice: number, cambio: Partial<FilaHorario>) =>
        alCambiar({ horarios: datos.horarios.map((fila, i) => (i === indice ? { ...fila, ...cambio } : fila)) });

    return (
        <>
            {mensajes.length > 0 && (
                <div className="alert alert-danger">
                    <strong>Revisa el formulario:</strong>
                    <ul className="mb-0">
                        {mensajes.map((mensaje) => (
                            <li key={mensaje}>{mensaje}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="row">
                <div className="col-md-6 mb-3">
                    <label htmlFor="modulo_id" className="form-label">
                        Módulo <span className="text-danger">*</span>
                    </label>
                    {grupo ? (
                        <>
                            <input type="text" id="modulo_id" className="form-control" value={grupo.nombre} disabled />
                            <div className="form-text">El módulo y la versión no cambian al editar.</div>
                        </>
                    ) : (
                        <>
                            <select
                                name="modulo_id"
                                id="modulo_id"
                                required
                                className={`form-select ${invalido('modulo_id')}`}
                                value={datos.modulo_id}
                                onChange={(e) => alCambiar({ modulo_id: e.target.value })}
                            >
                                <option value="">-- Elige un módulo --</option>
                                {(opciones?.modulos ?? []).map((modulo) => (
                                    <option key={modulo.id} value={modulo.id}>
                                        {modulo.codigo} · {modulo.nombre}
                                    </option>
                                ))}
                            </select>
                            <div className="form-text">La versión se calcula sola. Los módulos en borrador no aparecen.</div>
                        </>
                    )}
                </div>

                <div className="col-md-6 mb-3">
                    <label htmlFor="cohorte_id" className="form-label">
                        Cohorte (opcional)
                    </label>
                    <select
                        name="cohorte_id"
                        id="cohorte_id"
                        className={`form-select ${invalido('cohorte_id')}`}
                        value={datos.cohorte_id}
                        onChange={(e) => alCambiar({ cohorte_id: e.target.value })}
                    >
                        <option value="">-- Módulo suelto --</option>
                        {(opciones?.cohortes ?? []).map((cohorte) => (
                            <option key={cohorte.id} value={cohorte.id}>
                                {cohorte.nombre}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="row">
                <div className="col-md-6 mb-3">
                    <label htmlFor="docente_id" className="form-label">
                        Docente
                    </label>
                    <select
                        name="docente_id"
                        id="docente_id"
                        className={`form-select ${invalido('docente_id')}`}
                        value={datos.docente_id}
                        onChange={(e) => alCambiar({ docente_id: e.target.value })}
                    >
                        <option value="">-- Sin asignar --</option>
                        {(opciones?.docentes ?? []).map((docente) => (
                            <option key={docente.id} value={docente.id}>
                                {docente.nombre_completo}
                            </option>
                        ))}
                    </select>
                    <div className="form-text">Solo docentes activos. Se válida que no tenga choque de horario.</div>
                </div>

                <div className="col-md-6 mb-3">
                    <label htmlFor="enlace_meet" className="form-label">
                        Enlace de Meet
                    </label>
                    <input
                        type="url"
                        name="enlace_meet"
                        id="enlace_meet"
                        placeholder="https://meet.google.com/abc-defg-hij"
                        className={`form-control ${invalido('enlace_meet')}`}
                        value={datos.enlace_meet}
                        onChange={(e) => alCambiar({ enlace_meet: e.target.value })}
                    />
                    <div className="form-text">Cada grupo tiene su propia sala.</div>
                </div>
            </div>

            <div className="row">
                <div className="col-6 col-md-3 mb-3">
                    <label htmlFor="fecha_inicio" className="form-label">
                        Fecha inicio <span className="text-danger">*</span>
                    </label>
                    <input
                        type="date"
                        name="fecha_inicio"
                        id="fecha_inicio"
                        required
                        className={`form-control ${invalido('fecha_inicio')}`}
                        value={datos.fecha_inicio}
                        onChange={(e) => alCambiar({ fecha_inicio: e.target.value })}
                    />
                </div>
                <div className="col-6 col-md-3 mb-3">
                    <label htmlFor="fecha_fin" className="form-label">
                        Fecha fin <span className="text-danger">*</span>
                    </label>
                    <input
                        type="date"
                        name="fecha_fin"
                        id="fecha_fin"
                        required
                        className={`form-control ${invalido('fecha_fin')}`}
                        value={datos.fecha_fin}
                        onChange={(e) => alCambiar({ fecha_fin: e.target.value })}
                    />
                </div>
                <div className="col-6 col-md-3 mb-3">
                    <label htmlFor="cupo_minimo" className="form-label">
                        Cupo mínimo <span className="text-danger">*</span>
                    </label>
                    <input
                        type="number"
                        name="cupo_minimo"
                        id="cupo_minimo"
                        min={1}
                        required
                        className={`form-control ${invalido('cupo_minimo')}`}
                        value={datos.cupo_minimo}
                        onChange={(e) => alCambiar({ cupo_minimo: e.target.value })}
                    />
                </div>
                <div className="col-6 col-md-3 mb-3">
                    <label htmlFor="cupo_maximo" className="form-label">
                        Cupo máximo
                    </label>
                    <input
                        type="number"
                        name="cupo_maximo"
                        id="cupo_maximo"
                        min={1}
                        className={`form-control ${invalido('cupo_maximo')}`}
                        value={datos.cupo_maximo}
                        onChange={(e) => alCambiar({ cupo_maximo: e.target.value })}
                    />
                </div>
            </div>

            <div className={`card mb-3 ${errores.horarios ? 'border-danger' : ''}`}>
                <div className="card-header bg-white d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">Horarios</span>
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        id="agregar-horario"
                        onClick={() => alCambiar({ horarios: [...datos.horarios, filaNueva(dias[0]?.valor ?? 1)] })}
                    >
                        + Agregar fila
                    </button>
                </div>
                <div className="card-body">
                    <div id="filas-horario">
                        {datos.horarios.map((fila, i) => (
                            <div key={fila.clave} className="row g-2 mb-2 fila-horario">
                                <div className="col-12 col-md-4">
                                    <select
                                        className={`form-select ${errores[`horarios.${i}.dia_semana`] ? 'is-invalid' : ''}`}
                                        aria-label="Día"
                                        required
                                        value={fila.dia_semana}
                                        onChange={(e) => cambiarHorario(i, { dia_semana: e.target.value })}
                                    >
                                        {dias.map((dia) => (
                                            <option key={dia.valor} value={dia.valor}>
                                                {dia.etiqueta}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-5 col-md-3">
                                    <input
                                        type="time"
                                        className={`form-control ${errores[`horarios.${i}.hora_inicio`] ? 'is-invalid' : ''}`}
                                        aria-label="Hora de inicio"
                                        required
                                        value={fila.hora_inicio}
                                        onChange={(e) => cambiarHorario(i, { hora_inicio: e.target.value })}
                                    />
                                </div>
                                <div className="col-5 col-md-3">
                                    <input
                                        type="time"
                                        className={`form-control ${errores[`horarios.${i}.hora_fin`] ? 'is-invalid' : ''}`}
                                        aria-label="Hora de fin"
                                        required
                                        value={fila.hora_fin}
                                        onChange={(e) => cambiarHorario(i, { hora_fin: e.target.value })}
                                    />
                                </div>
                                <div className="col-2 col-md-2">
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger w-100 quitar-horario"
                                        title="Quitar fila"
                                        onClick={() => alCambiar({ horarios: datos.horarios.filter((_, j) => j !== i) })}
                                    >
                                        &times;
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="small text-secondary mb-0" id="sin-horarios" hidden={datos.horarios.length > 0}>
                        Sin horarios. Para pasar a convocatoria necesita al menos uno.
                    </p>
                </div>
            </div>
        </>
    );
}
