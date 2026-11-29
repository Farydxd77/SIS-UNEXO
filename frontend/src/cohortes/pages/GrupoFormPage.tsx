import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { gruposApi } from '@/cohortes/api';
import { CamposGrupo } from '@/cohortes/components/CamposGrupo';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { mensajeDeRegla } from '@/cohortes/errores';
import { filasDesde, validarHorarios } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { DatosGrupo, Grupo } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar } from '@/lib/validacion';

const vacio: DatosGrupo = {
    modulo_id: '',
    cohorte_id: '',
    docente_id: '',
    fecha_inicio: '',
    fecha_fin: '',
    cupo_minimo: '',
    cupo_maximo: '',
    enlace_meet: '',
    horarios: [],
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

/**
 * Nuevo grupo (sin :id) o editar grupo, como grupos/create.blade.php y
 * grupos/edit.blade.php. Con ?volver=cohorte, al guardar se vuelve a la cohorte.
 */
export function GrupoFormPage() {
    const { id } = useParams();
    const esEdicion = id !== undefined;
    const navegar = useNavigate();
    const [consulta] = useSearchParams();
    const { opciones } = useOpcionesPlanificacion();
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
                if (!vigente) {
                    return;
                }
                if (!g.editable) {
                    navegar(`/grupos/${g.id}`, { replace: true, state: { error: `El grupo está ${g.estado_etiqueta}: ya no se puede editar.` } });
                    return;
                }
                setGrupo(g);
                setDatos(desdeGrupo(g));
            })
            .catch((e) => vigente && setErrorGeneral(mensajeDeError(e)))
            .finally(() => vigente && setCargando(false));
        return () => {
            vigente = false;
        };
    }, [id, esEdicion, navegar]);

    const volverACohorte = consulta.get('volver') === 'cohorte' && grupo?.cohorte_id ? grupo.cohorte_id : null;

    const cambiar = (cambio: Partial<DatosGrupo>) => setDatos((actuales) => ({ ...actuales, ...cambio }));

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
            const destino = volverACohorte ? `/cohortes/${volverACohorte}` : `/grupos/${respuesta.data.id}`;
            navegar(destino, { state: { exito: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeRegla(e));
            }
            setEnviando(false);
        }
    };

    if (cargando) {
        return <Cargando />;
    }
    if (esEdicion && !grupo) {
        return <Alerta tipo="peligro">{errorGeneral ?? 'No encontramos el grupo.'}</Alerta>;
    }

    const cancelarA = grupo ? (volverACohorte ? `/cohortes/${volverACohorte}` : `/grupos/${grupo.id}`) : '/grupos';

    return (
        <div className="row justify-content-center">
            <div className="col-xl-9">
                <div className="card shadow-sm">
                    {grupo ? (
                        <div className="card-header bg-white d-flex justify-content-between align-items-center">
                            <h5 className="mb-0">Editar {grupo.nombre}</h5>
                            <InsigniaEstado color={grupo.estado_color} etiqueta={grupo.estado_etiqueta} />
                        </div>
                    ) : (
                        <div className="card-header bg-white">
                            <h5 className="mb-0">Nuevo grupo</h5>
                        </div>
                    )}
                    <div className="card-body">
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            <CamposGrupo datos={datos} alCambiar={cambiar} grupo={grupo} opciones={opciones} errores={errores} />
                            <div className="d-flex gap-2">
                                <button type="submit" className="btn btn-unexo" disabled={enviando}>
                                    {grupo ? 'Guardar cambios' : 'Crear grupo'}
                                </button>
                                <Link to={cancelarA} className="btn btn-outline-secondary">
                                    Cancelar
                                </Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
