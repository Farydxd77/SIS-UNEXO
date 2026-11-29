import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Boton, Campo, Cargando, Selector, Tarjeta } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { EditorHorarios } from '@/cohortes/components/EditorHorarios';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { filasDesde, validarHorarios } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { FilaAsignacion } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearFecha } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

const urlValida = (valor: string) => {
    try {
        const url = new URL(valor);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};

/**
 * "Asignar docentes y Meet": completar docente, enlace y horarios de todos
 * los grupos de la cohorte en un solo envio. Si una fila falla no se guarda nada.
 */
export function AsignarCohortePage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const mensajeInicial = (useLocation().state as { mensaje?: string } | null)?.mensaje;
    const { opciones } = useOpcionesPlanificacion();
    const { datos, cargando, error } = useConsulta(() => cohortesApi.asignacion(id), [id]);
    const [filas, setFilas] = useState<Record<number, FilaAsignacion>>({});
    const [abrirConvocatoria, setAbrirConvocatoria] = useState(false);
    const [errores, setErrores] = useState<Record<string, string>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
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

    const cambiarFila = (grupoId: number, cambio: Partial<FilaAsignacion>) => setFilas({ ...filas, [grupoId]: { ...filas[grupoId], ...cambio } });

    const validarCliente = (): Record<string, string> => {
        const encontrados: Record<string, string> = {};
        const salas = new Map<string, number>();

        for (const grupo of datos.grupos) {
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
                salas.set(meet, grupo.id);
            }
            if (grupo.estado !== 'planificado' && fila.horarios.length === 0) {
                encontrados[`${base}.horarios`] = `El grupo está ${grupo.estado_etiqueta}: debe tener al menos un horario.`;
            }
            Object.assign(encontrados, validarHorarios(fila.horarios, `${base}.horarios`));
        }

        return encontrados;
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validarCliente();
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) {
            setErrorGeneral('Revisa los grupos marcados en rojo.');
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await cohortesApi.guardarAsignacion(id, filas, abrirConvocatoria);
            navegar(`/cohortes/${id}`, { state: { mensaje: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            setErrorGeneral(Object.keys(delServidor).length > 0 ? 'No se guardó nada: revisa los grupos marcados en rojo.' : mensajeDeError(e));
        } finally {
            setEnviando(false);
        }
    };

    const docentes = (opciones?.docentes ?? []).map((d) => ({ valor: d.id, texto: d.nombre_completo }));

    return (
        <>
            <EncabezadoPagina
                titulo="Asignar docentes y Meet"
                descripcion={`${datos.cohorte.nombre}: completa docente, enlace y horarios de todos los grupos en un solo paso.`}
                acciones={
                    <Link to={`/cohortes/${id}`} className="rounded-tema border border-borde bg-superficie-2 px-4 py-2 font-semibold text-texto hover:bg-borde/60">
                        Volver a la cohorte
                    </Link>
                }
            />

            <form onSubmit={alEnviar} noValidate className="space-y-4">
                {mensajeInicial && !errorGeneral && <Alerta tipo="exito">{mensajeInicial}</Alerta>}
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                {datos.grupos.length === 0 && <Alerta>Esta cohorte no tiene grupos editables.</Alerta>}

                {datos.grupos.map((grupo, indice) => {
                    const fila = filas[grupo.id];
                    if (!fila) {
                        return null;
                    }
                    const base = `grupos.${grupo.id}`;
                    const conError = Object.keys(errores).some((clave) => clave.startsWith(`${base}.`));

                    return (
                        <Tarjeta
                            key={grupo.id}
                            className={conError ? 'border-peligro' : ''}
                            titulo={`${indice + 1}. ${grupo.nombre}`}
                            acciones={
                                <div className="flex items-center gap-2 text-sm text-texto-suave">
                                    <span>
                                        {formatearFecha(grupo.fecha_inicio)} – {formatearFecha(grupo.fecha_fin)}
                                    </span>
                                    <InsigniaEstado estado={grupo.estado} etiqueta={grupo.estado_etiqueta} />
                                </div>
                            }
                        >
                            {errores[`${base}.estado`] && <Alerta tipo="peligro">{errores[`${base}.estado`]}</Alerta>}
                            <div className="grid gap-4 md:grid-cols-2">
                                <Selector
                                    etiqueta="Docente"
                                    vacio="Sin docente por ahora"
                                    opciones={docentes}
                                    value={fila.docente_id}
                                    error={errores[`${base}.docente_id`]}
                                    onChange={(e) => cambiarFila(grupo.id, { docente_id: e.target.value })}
                                />
                                <Campo
                                    etiqueta="Enlace de Meet"
                                    type="url"
                                    placeholder="https://meet.google.com/abc-defg-hij"
                                    value={fila.enlace_meet}
                                    error={errores[`${base}.enlace_meet`]}
                                    onChange={(e) => cambiarFila(grupo.id, { enlace_meet: e.target.value })}
                                />
                            </div>
                            <div className="mt-4">
                                <EditorHorarios
                                    filas={fila.horarios}
                                    dias={opciones?.dias ?? []}
                                    prefijo={`${base}.horarios`}
                                    errores={errores}
                                    alCambiar={(horarios) => cambiarFila(grupo.id, { horarios })}
                                />
                            </div>
                        </Tarjeta>
                    );
                })}

                {datos.grupos.length > 0 && (
                    <div className="flex flex-col gap-3 rounded-tema border border-borde bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between">
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={abrirConvocatoria} onChange={(e) => setAbrirConvocatoria(e.target.checked)} className="size-4" />
                            Pasar a convocatoria los grupos planificados que queden con horario
                        </label>
                        <Boton type="submit" cargando={enviando}>
                            Guardar todo
                        </Boton>
                    </div>
                )}
            </form>
        </>
    );
}
