import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alerta } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { DatosCohorte } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';

/** Palabras que no cuentan para las iniciales: "Seguridad en Aplicaciones Web" -> "SAW". */
const CONECTORES = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'y', 'e', 'o', 'u', 'a', 'al', 'para', 'con', 'por']);

/** Iniciales del nombre del programa: "Data Analysis Expert" -> "DAE". */
function inicialesDe(nombre: string): string {
    return nombre
        .split(/[\s\-_/]+/)
        .filter((palabra) => palabra !== '' && !CONECTORES.has(palabra.toLowerCase()))
        .map((palabra) => palabra.charAt(0).toUpperCase())
        .join('');
}

/** Nueva cohorte, como cohortes/create.blade.php: al guardar se genera un grupo por modulo. */
export function CohorteNuevaPage() {
    const navegar = useNavigate();
    const [consulta] = useSearchParams();
    const { opciones } = useOpcionesPlanificacion();
    const [datos, setDatos] = useState<DatosCohorte>({
        programa_id: consulta.get('programa') ?? '',
        nombre: '',
        fecha_inicio: '',
        semanas_por_modulo: '4',
    });
    const [errores, setErrores] = useState<Errores<DatosCohorte>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const cambiar = (campo: keyof DatosCohorte, valor: string) => setDatos((actual) => ({ ...actual, [campo]: valor }));

    const inicialesDelPrograma = (programaId: string) => {
        const programa = opciones?.programas.find((p) => String(p.id) === programaId);

        return programa ? `${inicialesDe(programa.nombre)} ` : '';
    };

    /**
     * Al elegir el programa, el nombre de la edicion arranca con sus iniciales
     * ("DAE ") y el admin completa la version y el anio. Si ya lo escribio a
     * mano, no se le pisa.
     */
    const elegirPrograma = (programaId: string) =>
        setDatos((actual) => {
            const sinTocar = actual.nombre.trim() === '' || actual.nombre === inicialesDelPrograma(actual.programa_id);

            return { ...actual, programa_id: programaId, nombre: sinTocar ? inicialesDelPrograma(programaId) : actual.nombre };
        });

    // Si se llega con ?programa=ID, se ponen las iniciales en cuanto cargan los programas.
    useEffect(() => {
        if (opciones && datos.programa_id && datos.nombre === '') {
            elegirPrograma(datos.programa_id);
        }
    }, [opciones]);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(datos, {
            programa_id: [reglas.requerido('El programa')],
            nombre: [reglas.requerido('El nombre de la edición'), reglas.maximo('El nombre de la edición', 255)],
            fecha_inicio: [reglas.requerido('La fecha de inicio')],
            semanas_por_modulo: [reglas.requerido('Las semanas por módulo'), reglas.numerico('Las semanas por módulo')],
        });
        const semanas = Number(datos.semanas_por_modulo);
        if (!encontrados.semanas_por_modulo && (semanas < 1 || semanas > 52)) {
            encontrados.semanas_por_modulo = 'Las semanas por módulo deben estar entre 1 y 52.';
        }
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await cohortesApi.crear(datos);
            navegar(`/cohortes/${respuesta.data.id}/asignar`, { state: { exito: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
            setEnviando(false);
        }
    };

    const clase = (base: string, campo: keyof DatosCohorte) => `${base} ${errores[campo] ? 'is-invalid' : ''}`;

    return (
        <div className="row justify-content-center">
            <div className="col-lg-8">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">Nueva cohorte</h5>
                    </div>
                    <div className="card-body">
                        <div className="alert alert-info small">
                            Al guardar, el sistema genera automáticamente <strong>un grupo por cada módulo</strong> del programa, en orden y con fechas tentativas
                            encadenadas. Después completas cada grupo: docente, horario y enlace de Meet.
                        </div>

                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            <div className="mb-3">
                                <label htmlFor="programa_id" className="form-label">
                                    Programa <span className="text-danger">*</span>
                                </label>
                                <select
                                    name="programa_id"
                                    id="programa_id"
                                    required
                                    className={clase('form-select', 'programa_id')}
                                    value={datos.programa_id}
                                    onChange={(e) => elegirPrograma(e.target.value)}
                                >
                                    <option value="">-- Elige un programa --</option>
                                    {(opciones?.programas ?? []).map((programa) => (
                                        <option key={programa.id} value={programa.id}>
                                            {programa.nombre}
                                        </option>
                                    ))}
                                </select>
                                {errores.programa_id && <div className="invalid-feedback">{errores.programa_id}</div>}
                                <div className="form-text">
                                    Solo aparecen los programas abiertos. Si falta el tuyo, <Link to="/programas?estado=borrador">ábrelo desde Programas</Link>.
                                </div>
                            </div>

                            <div className="mb-3">
                                <label htmlFor="nombre" className="form-label">
                                    Nombre de la edición <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="nombre"
                                    id="nombre"
                                    required
                                    placeholder="DAE - Versión 3, 2026"
                                    className={clase('form-control', 'nombre')}
                                    value={datos.nombre}
                                    onChange={(e) => cambiar('nombre', e.target.value)}
                                />
                                {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
                                <div className="form-text">Al elegir el programa se ponen sus iniciales; complétalo con la versión y el año.</div>
                            </div>

                            <div className="row">
                                <div className="col-md-6 mb-3">
                                    <label htmlFor="fecha_inicio" className="form-label">
                                        Fecha de inicio <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="fecha_inicio"
                                        id="fecha_inicio"
                                        required
                                        className={clase('form-control', 'fecha_inicio')}
                                        value={datos.fecha_inicio}
                                        onChange={(e) => cambiar('fecha_inicio', e.target.value)}
                                    />
                                    {errores.fecha_inicio && <div className="invalid-feedback">{errores.fecha_inicio}</div>}
                                </div>
                                <div className="col-md-6 mb-3">
                                    <label htmlFor="semanas_por_modulo" className="form-label">
                                        Semanas por módulo <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="semanas_por_modulo"
                                        id="semanas_por_modulo"
                                        min={1}
                                        max={52}
                                        required
                                        className={clase('form-control', 'semanas_por_modulo')}
                                        value={datos.semanas_por_modulo}
                                        onChange={(e) => cambiar('semanas_por_modulo', e.target.value)}
                                    />
                                    {errores.semanas_por_modulo && <div className="invalid-feedback">{errores.semanas_por_modulo}</div>}
                                    <div className="form-text">El grupo 2 empieza cuando termina el 1.</div>
                                </div>
                            </div>

                            <div className="d-flex gap-2">
                                <button type="submit" className="btn btn-unexo" disabled={enviando}>
                                    Crear cohorte y generar grupos
                                </button>
                                <Link to="/cohortes" className="btn btn-outline-secondary">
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
