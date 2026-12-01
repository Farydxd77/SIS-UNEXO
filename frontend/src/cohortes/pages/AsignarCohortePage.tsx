import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { mensajeDeRegla } from '@/cohortes/errores';
import { fechaCorta, filaNueva, filasDesde, validarHorarios } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { FilaAsignacion, FilaHorario } from '@/cohortes/tipos';
import { erroresDeCampo } from '@/lib/errores';
import { useConsulta } from '@/shared/hooks/useConsulta';

const urlValida = (valor: string) => {
    try {
        const url = new URL(valor);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};

const SIN_GUARDAR = 'No se guardó nada: revisa los grupos marcados en rojo.';

/**
 * "Asignar docentes y Meet", como cohortes/asignar.blade.php: docente, enlace
 * y horarios de todos los grupos de la cohorte en un solo envio.
 */
export function AsignarCohortePage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const { pathname } = useLocation();
    const { opciones } = useOpcionesPlanificacion();
    const { datos, cargando, error } = useConsulta('cohortes.asignacion', () => cohortesApi.asignacion(id), [id]);
    const [filas, setFilas] = useState<Record<number, FilaAsignacion>>({});
    const [abrirConvocatoria, setAbrirConvocatoria] = useState(false);
    const [errores, setErrores] = useState<Record<string, string>>({});
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (datos) {
            setFilas(
                Object.fromEntries(
                    datos.grupos.map((g) => [
                        g.id,
                        { docente_id: g.docente_id ? String(g.docente_id) : '', enlace_meet: g.enlace_meet ?? '', horarios: filasDesde(g.horarios) },
                    ]),
                ),
            );
        }
    }, [datos]);

    if (cargando && !datos) {
        return <Cargando />;
    }
    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos la cohorte.'}</Alerta>;
    }

    const { cohorte, grupos } = datos;
    const dias = opciones?.dias ?? [];
    const primerDia = dias[0]?.valor ?? 1;

    const cambiarFila = (grupoId: number, cambio: Partial<FilaAsignacion>) => setFilas((actuales) => ({ ...actuales, [grupoId]: { ...actuales[grupoId], ...cambio } }));

    const cambiarHorario = (grupoId: number, indice: number, cambio: Partial<FilaHorario>) =>
        cambiarFila(grupoId, { horarios: filas[grupoId].horarios.map((fila, i) => (i === indice ? { ...fila, ...cambio } : fila)) });

    /** El horario del primer grupo se copia al resto (reemplaza sus filas). */
    const copiarHorario = () => {
        const primero = filas[grupos[0].id]?.horarios ?? [];
        setFilas((actuales) =>
            Object.fromEntries(
                Object.entries(actuales).map(([grupoId, fila]) => [
                    grupoId,
                    Number(grupoId) === grupos[0].id ? fila : { ...fila, horarios: primero.map((h) => ({ ...filaNueva(h.dia_semana), hora_inicio: h.hora_inicio, hora_fin: h.hora_fin })) },
                ]),
            ),
        );
    };

    const validarCliente = (): Record<string, string> => {
        const encontrados: Record<string, string> = {};
        const salas = new Set<string>();

        for (const grupo of grupos) {
            const fila = filas[grupo.id];
            if (!fila) {
                continue;
            }
            const base = `grupos.${grupo.id}`;
            const meet = fila.enlace_meet.trim();

            if (meet !== '' && !urlValida(meet)) {
                encontrados[`${base}.enlace_meet`] = 'El enlace de Meet debe ser una URL válida (https://meet.google.com/...).';
            } else if (meet !== '' && salas.has(meet)) {
                encontrados[`${base}.enlace_meet`] = 'Ese enlace ya lo usa otro grupo de esta cohorte. Cada grupo necesita su propia sala.';
            }
            if (meet !== '') {
                salas.add(meet);
            }
            if (grupo.estado !== 'planificado' && fila.horarios.length === 0) {
                encontrados[`${base}.horarios`] = `El grupo está ${grupo.estado_etiqueta}: debe tener al menos un horario.`;
            }
            Object.assign(encontrados, validarHorarios(fila.horarios, `${base}.horarios`));
        }

        return encontrados;
    };

    const avisarError = (texto: string) => navegar(pathname, { replace: true, state: { error: texto } });

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();

        const encontrados = validarCliente();
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) {
            avisarError(SIN_GUARDAR);
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await cohortesApi.guardarAsignacion(id, filas, abrirConvocatoria);
            navegar(`/cohortes/${id}`, { state: { exito: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            avisarError(Object.keys(delServidor).length > 0 ? SIN_GUARDAR : mensajeDeRegla(e));
            setEnviando(false);
        }
    };

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Asignar docentes y Meet</h2>
                    <small className="text-secondary">
                        {cohorte.nombre} · {cohorte.programa?.nombre} · {grupos.length} grupo(s)
                    </small>
                </div>
                <Link to={`/cohortes/${id}`} className="btn btn-outline-secondary">
                    <i className="bi bi-arrow-left me-1"></i>Volver a la cohorte
                </Link>
            </div>

            {grupos.length === 0 ? (
                <div className="alert alert-info">Esta cohorte no tiene grupos que se puedan editar.</div>
            ) : (
                <form onSubmit={alEnviar} noValidate id="form-asignar">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                        <button type="button" className="btn btn-sm btn-outline-secondary" id="copiar-horario" onClick={copiarHorario}>
                            <i className="bi bi-files me-1"></i>Copiar el horario del primer grupo a todos
                        </button>
                        <span className="small text-secondary">Las fechas y cupos se editan en cada grupo; aquí solo docente, Meet y horario.</span>
                    </div>

                    {grupos.map((grupo, indice) => {
                        const fila = filas[grupo.id];
                        if (!fila) {
                            return null;
                        }
                        const base = `grupos.${grupo.id}`;
                        const erroresGrupo = [...new Set(Object.entries(errores).filter(([campo]) => campo.startsWith(`${base}.`)).map(([, mensaje]) => mensaje))];

                        return (
                            <div key={grupo.id} className={`card mb-3 grupo-asignar ${erroresGrupo.length > 0 ? 'border-danger' : ''}`}>
                                <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge rounded-pill text-bg-light border">{indice + 1}</span>
                                        <span>
                                            {grupo.modulo?.nombre} <span className="fw-normal text-secondary">· Versión {grupo.version}</span>
                                        </span>
                                    </div>
                                    <div className="d-flex align-items-center gap-2 small fw-normal">
                                        <span className="text-secondary">
                                            {fechaCorta(grupo.fecha_inicio)} - {fechaCorta(grupo.fecha_fin)}
                                        </span>
                                        <InsigniaEstado color={grupo.estado_color} etiqueta={grupo.estado_etiqueta} />
                                    </div>
                                </div>
                                <div className="card-body">
                                    {erroresGrupo.length > 0 && (
                                        <div className="alert alert-danger py-2 small">
                                            {erroresGrupo.map((mensaje) => (
                                                <div key={mensaje}>{mensaje}</div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="row g-3">
                                        <div className="col-md-5">
                                            <label className="form-label" htmlFor={`docente-${grupo.id}`}>
                                                Docente
                                            </label>
                                            <select
                                                id={`docente-${grupo.id}`}
                                                className="form-select"
                                                value={fila.docente_id}
                                                onChange={(e) => cambiarFila(grupo.id, { docente_id: e.target.value })}
                                            >
                                                <option value="">-- Sin asignar --</option>
                                                {(opciones?.docentes ?? []).map((docente) => (
                                                    <option key={docente.id} value={docente.id}>
                                                        {docente.nombre_completo}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-7">
                                            <label className="form-label" htmlFor={`meet-${grupo.id}`}>
                                                Enlace de Meet
                                            </label>
                                            <input
                                                type="url"
                                                id={`meet-${grupo.id}`}
                                                className="form-control"
                                                placeholder="https://meet.google.com/abc-defg-hij"
                                                value={fila.enlace_meet}
                                                onChange={(e) => cambiarFila(grupo.id, { enlace_meet: e.target.value })}
                                            />
                                        </div>

                                        <div className="col-12">
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <span className="form-label mb-0">Horarios semanales</span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-secondary agregar-horario"
                                                    onClick={() => cambiarFila(grupo.id, { horarios: [...fila.horarios, filaNueva(primerDia)] })}
                                                >
                                                    <i className="bi bi-plus-lg me-1"></i>Agregar horario
                                                </button>
                                            </div>
                                            <div className="horarios">
                                                {fila.horarios.map((horario, i) => (
                                                    <div key={horario.clave} className="row g-2 mb-2 fila-horario">
                                                        <div className="col-sm-4">
                                                            <select
                                                                className="form-select form-select-sm campo-dia"
                                                                aria-label="Día"
                                                                required
                                                                value={horario.dia_semana}
                                                                onChange={(e) => cambiarHorario(grupo.id, i, { dia_semana: e.target.value })}
                                                            >
                                                                {dias.map((dia) => (
                                                                    <option key={dia.valor} value={dia.valor}>
                                                                        {dia.etiqueta}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <div className="col-5 col-sm-3">
                                                            <input
                                                                type="time"
                                                                className="form-control form-control-sm campo-inicio"
                                                                aria-label="Hora de inicio"
                                                                required
                                                                value={horario.hora_inicio}
                                                                onChange={(e) => cambiarHorario(grupo.id, i, { hora_inicio: e.target.value })}
                                                            />
                                                        </div>
                                                        <div className="col-5 col-sm-3">
                                                            <input
                                                                type="time"
                                                                className="form-control form-control-sm campo-fin"
                                                                aria-label="Hora de fin"
                                                                required
                                                                value={horario.hora_fin}
                                                                onChange={(e) => cambiarHorario(grupo.id, i, { hora_fin: e.target.value })}
                                                            />
                                                        </div>
                                                        <div className="col-2 col-sm-2 text-end">
                                                            <button
                                                                type="button"
                                                                className="btn-accion peligro quitar-horario"
                                                                title="Quitar"
                                                                onClick={() => cambiarFila(grupo.id, { horarios: fila.horarios.filter((_, j) => j !== i) })}
                                                            >
                                                                <i className="bi bi-x-lg"></i>
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            {fila.horarios.length === 0 && (
                                                <div className="small text-secondary sin-horarios">Sin horarios. Para pasar a convocatoria necesita al menos uno.</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    <div
                        className="card card-body d-flex flex-row flex-wrap justify-content-between align-items-center gap-3 position-sticky bottom-0 shadow-sm"
                        style={{ background: '#fff' }}
                    >
                        <div className="form-check mb-0">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="abrir-convocatoria"
                                checked={abrirConvocatoria}
                                onChange={(e) => setAbrirConvocatoria(e.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="abrir-convocatoria">
                                Al guardar, pasar a <strong>En convocatoria</strong> los grupos planificados que tengan horario
                            </label>
                        </div>
                        <div className="d-flex gap-2">
                            <Link to={`/cohortes/${id}`} className="btn btn-outline-secondary">
                                Cancelar
                            </Link>
                            <button type="submit" className="btn btn-primary" disabled={enviando}>
                                <i className="bi bi-check2 me-1"></i>Guardar todo
                            </button>
                        </div>
                    </div>
                </form>
            )}
        </>
    );
}
