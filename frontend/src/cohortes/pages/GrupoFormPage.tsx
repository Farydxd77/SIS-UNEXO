import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Boton, Campo, Cargando, Selector, Tarjeta } from '@/components';
import { gruposApi } from '@/cohortes/api';
import { EditorHorarios } from '@/cohortes/components/EditorHorarios';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { filasDesde, filaVacia, validarHorarios } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { DatosGrupo, Grupo } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar } from '@/lib/validacion';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';

const vacio: DatosGrupo = {
    modulo_id: '',
    cohorte_id: '',
    docente_id: '',
    fecha_inicio: '',
    fecha_fin: '',
    cupo_minimo: '20',
    cupo_maximo: '',
    enlace_meet: '',
    horarios: [filaVacia()],
};

function desdeGrupo(grupo: Grupo): DatosGrupo {
    return {
        modulo_id: grupo.modulo ? String(grupo.modulo.id) : '',
        cohorte_id: grupo.cohorte_id ? String(grupo.cohorte_id) : '',
        docente_id: grupo.docente_id ? String(grupo.docente_id) : '',
        fecha_inicio: grupo.fecha_inicio ?? '',
        fecha_fin: grupo.fecha_fin ?? '',
        cupo_minimo: String(grupo.cupo_minimo),
        cupo_maximo: grupo.cupo_maximo === null ? '' : String(grupo.cupo_maximo),
        enlace_meet: grupo.enlace_meet ?? '',
        horarios: filasDesde(grupo.horarios),
    };
}

/** Crear (sin :id) o editar un grupo, con sus horarios y deteccion de choques. */
export function GrupoFormPage() {
    const { id } = useParams();
    const esEdicion = id !== undefined;
    const navegar = useNavigate();
    const volverA = (useLocation().state as { volverA?: string } | null)?.volverA ?? '/cohortes';
    const { opciones, error: errorOpciones } = useOpcionesPlanificacion();
    const [grupo, setGrupo] = useState<Grupo | null>(null);
    const [datos, setDatos] = useState<DatosGrupo>(vacio);
    const [cargando, setCargando] = useState(esEdicion);
    const [errores, setErrores] = useState<Record<string, string>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (!esEdicion) {
            return;
        }
        let vigente = true;
        gruposApi
            .obtener(Number(id))
            .then((g) => {
                if (vigente) {
                    setGrupo(g);
                    setDatos(desdeGrupo(g));
                }
            })
            .catch((e) => vigente && setErrorGeneral(mensajeDeError(e)))
            .finally(() => vigente && setCargando(false));
        return () => {
            vigente = false;
        };
    }, [id, esEdicion]);

    const cambiar = (cambio: Partial<DatosGrupo>) => setDatos({ ...datos, ...cambio });

    const validarCliente = (): Record<string, string> => {
        const { horarios, ...textos } = datos;
        const encontrados: Record<string, string> = {
            ...(validar(textos, {
                modulo_id: esEdicion ? [] : [reglas.requerido('El módulo')],
                fecha_inicio: [reglas.requerido('La fecha de inicio')],
                fecha_fin: [reglas.requerido('La fecha de fin')],
                cupo_minimo: [reglas.requerido('El cupo mínimo'), reglas.numerico('El cupo mínimo')],
                cupo_maximo: [reglas.numerico('El cupo máximo')],
            }) as Record<string, string>),
            ...validarHorarios(horarios),
        };

        if (!encontrados.fecha_fin && datos.fecha_inicio && datos.fecha_fin < datos.fecha_inicio) {
            encontrados.fecha_fin = 'La fecha de fin no puede ser anterior a la de inicio.';
        }
        if (!encontrados.cupo_minimo && Number(datos.cupo_minimo) < 1) {
            encontrados.cupo_minimo = 'El cupo mínimo debe ser al menos 1.';
        }
        if (!encontrados.cupo_maximo && datos.cupo_maximo !== '' && Number(datos.cupo_maximo) < Number(datos.cupo_minimo)) {
            encontrados.cupo_maximo = 'El cupo máximo no puede ser menor que el mínimo.';
        }
        if (datos.enlace_meet.trim() !== '' && !/^https?:\/\/\S+$/.test(datos.enlace_meet.trim())) {
            encontrados.enlace_meet = 'El enlace de Meet debe ser una URL válida (https://meet.google.com/...).';
        }
        if (grupo && grupo.estado !== 'planificado' && horarios.length === 0) {
            encontrados.horarios = `El grupo está ${grupo.estado_etiqueta}: debe tener al menos un horario.`;
        }

        return encontrados;
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validarCliente();
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = esEdicion ? await gruposApi.actualizar(Number(id), datos) : await gruposApi.crear(datos);
            const destino = respuesta.data.cohorte_id ? `/cohortes/${respuesta.data.cohorte_id}` : volverA;
            navegar(destino, { state: { mensaje: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setEnviando(false);
        }
    };

    if (cargando) {
        return <Cargando />;
    }
    if (esEdicion && !grupo) {
        return <Alerta tipo="peligro">{errorGeneral ?? 'No encontramos el grupo.'}</Alerta>;
    }

    const titulo = grupo ? `Editar ${grupo.nombre}` : 'Nuevo grupo';

    return (
        <>
            <EncabezadoPagina
                titulo={titulo}
                descripcion={esEdicion ? 'El módulo y la versión identifican al grupo y no cambian.' : 'El grupo nace planificado; la versión se calcula sola.'}
                acciones={
                    <Link to={volverA} className="rounded-tema border border-borde bg-superficie-2 px-4 py-2 font-semibold text-texto hover:bg-borde/60">
                        Volver
                    </Link>
                }
            />

            {errorOpciones && <Alerta tipo="peligro">{errorOpciones}</Alerta>}
            {grupo && !grupo.editable && <Alerta tipo="aviso">El grupo está {grupo.estado_etiqueta}: ya no se puede editar.</Alerta>}

            <form onSubmit={alEnviar} noValidate className="mt-4 space-y-6">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <Tarjeta titulo="Datos del grupo" acciones={grupo && <InsigniaEstado estado={grupo.estado} etiqueta={grupo.estado_etiqueta} />}>
                    <div className="grid gap-4 md:grid-cols-2">
                        {esEdicion ? (
                            <Campo etiqueta="Módulo" value={grupo?.modulo ? `${grupo.modulo.codigo} — ${grupo.modulo.nombre}` : ''} disabled readOnly />
                        ) : (
                            <Selector
                                etiqueta="Módulo"
                                required
                                vacio="Elige un módulo"
                                opciones={(opciones?.modulos ?? []).map((m) => ({ valor: m.id, texto: `${m.codigo} — ${m.nombre}` }))}
                                value={datos.modulo_id}
                                error={errores.modulo_id}
                                onChange={(e) => cambiar({ modulo_id: e.target.value })}
                            />
                        )}
                        <Selector
                            etiqueta="Cohorte"
                            vacio="Ninguna (módulo suelto)"
                            opciones={(opciones?.cohortes ?? []).map((c) => ({ valor: c.id, texto: c.nombre }))}
                            value={datos.cohorte_id}
                            error={errores.cohorte_id}
                            onChange={(e) => cambiar({ cohorte_id: e.target.value })}
                        />
                        <Selector
                            etiqueta="Docente"
                            vacio="Sin docente por ahora"
                            opciones={(opciones?.docentes ?? []).map((d) => ({ valor: d.id, texto: d.nombre_completo }))}
                            value={datos.docente_id}
                            error={errores.docente_id}
                            onChange={(e) => cambiar({ docente_id: e.target.value })}
                        />
                        <Campo
                            etiqueta="Enlace de Meet"
                            type="url"
                            placeholder="https://meet.google.com/abc-defg-hij"
                            value={datos.enlace_meet}
                            error={errores.enlace_meet}
                            onChange={(e) => cambiar({ enlace_meet: e.target.value })}
                        />
                        <Campo
                            etiqueta="Fecha de inicio"
                            type="date"
                            required
                            value={datos.fecha_inicio}
                            error={errores.fecha_inicio}
                            onChange={(e) => cambiar({ fecha_inicio: e.target.value })}
                        />
                        <Campo
                            etiqueta="Fecha de fin"
                            type="date"
                            required
                            value={datos.fecha_fin}
                            error={errores.fecha_fin}
                            onChange={(e) => cambiar({ fecha_fin: e.target.value })}
                        />
                        <Campo
                            etiqueta="Cupo mínimo"
                            type="number"
                            min={1}
                            required
                            value={datos.cupo_minimo}
                            error={errores.cupo_minimo}
                            onChange={(e) => cambiar({ cupo_minimo: e.target.value })}
                        />
                        <Campo
                            etiqueta="Cupo máximo"
                            type="number"
                            min={1}
                            ayuda="Déjalo vacío si no hay tope."
                            value={datos.cupo_maximo}
                            error={errores.cupo_maximo}
                            onChange={(e) => cambiar({ cupo_maximo: e.target.value })}
                        />
                    </div>
                </Tarjeta>

                <Tarjeta>
                    <EditorHorarios filas={datos.horarios} dias={opciones?.dias ?? []} errores={errores} alCambiar={(horarios) => cambiar({ horarios })} />
                    <p className="mt-3 text-sm text-texto-suave">Si el docente ya dicta otro grupo en el mismo día y horario dentro de esas fechas, el sistema lo avisará.</p>
                </Tarjeta>

                <div className="flex justify-end">
                    <Boton type="submit" cargando={enviando} disabled={Boolean(grupo && !grupo.editable)}>
                        {esEdicion ? 'Guardar cambios' : 'Crear grupo'}
                    </Boton>
                </div>
            </form>
        </>
    );
}
