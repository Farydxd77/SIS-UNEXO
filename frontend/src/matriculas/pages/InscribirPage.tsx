import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { reglas, validar } from '@/lib/validacion';
import { matriculasApi, mensajeDelServidor } from '@/matriculas/api';
import type { DatosInscripcion, OpcionesInscripcion, PersonaEncontrada, PersonaPorDocumento } from '@/matriculas/tipos';
import { fechaDmy } from '@/mis-cursos/api';
import { useConsulta } from '@/shared/hooks/useConsulta';

type Requisitos = Record<string, string | null>;

/** Lo que resuelve el paso 1: candidatos de la busqueda o la persona elegida por documento. */
interface Busqueda {
    documento: string;
    persona: PersonaPorDocumento | null;
    candidatos: PersonaEncontrada[];
}

/** Paso 1 como MatriculaController@create: un documento exacto pasa directo al paso 2. */
async function resolverBusqueda(buscar: string, documento: string): Promise<Busqueda> {
    if (documento !== '') {
        return { documento, persona: await matriculasApi.personaPorDocumento(documento), candidatos: [] };
    }
    if (buscar === '') {
        return { documento: '', persona: null, candidatos: [] };
    }

    const exacta = buscar.length <= 30 ? await matriculasApi.personaPorDocumento(buscar) : null;
    if (exacta) {
        return { documento: buscar, persona: exacta, candidatos: [] };
    }

    const candidatos = buscar.length >= 2 ? await matriculasApi.buscarPersonas(buscar) : [];
    return { documento: '', persona: null, candidatos };
}

/** Inscribir alumno (matriculas/create): 1. buscar a la persona; 2. datos de la inscripcion. */
export function InscribirPage() {
    const [parametros] = useSearchParams();
    const buscar = (parametros.get('buscar') ?? '').trim();
    const documentoElegido = (parametros.get('documento') ?? '').trim();
    const grupoPreseleccionado = parametros.get('grupo') ?? '';
    const cohortePreseleccionada = parametros.get('cohorte') ?? '';
    const destinoElegido = Object.fromEntries(Object.entries({ grupo: grupoPreseleccionado, cohorte: cohortePreseleccionada }).filter(([, valor]) => valor !== ''));

    const { datos: busqueda, cargando, error } = useConsulta('matriculas.busqueda', () => resolverBusqueda(buscar, documentoElegido), [buscar, documentoElegido]);
    const { datos: opciones } = useConsulta('matriculas.opciones', () => matriculasApi.opciones(), []);

    const [texto, setTexto] = useState(buscar || documentoElegido);
    const [documentoNuevo, setDocumentoNuevo] = useState(/\d/.test(buscar) ? buscar : '');
    useEffect(() => {
        setTexto(buscar || documentoElegido);
        setDocumentoNuevo(/\d/.test(buscar) ? buscar : '');
    }, [buscar, documentoElegido]);

    const navegar = useNavigate();
    const irA = (consulta: Record<string, string>) => navegar(`/matriculas/nueva?${new URLSearchParams({ ...destinoElegido, ...consulta }).toString()}`);

    const alBuscar = (evento: FormEvent) => {
        evento.preventDefault();
        irA({ buscar: texto.trim() });
    };

    const alRegistrarNueva = (evento: FormEvent) => {
        evento.preventDefault();
        irA({ documento: documentoNuevo.trim() });
    };

    const documento = busqueda?.documento ?? '';

    return (
        <div className="row justify-content-center">
            <div className="col-xl-8">
                {/* Paso 1: buscar a la persona por nombre o documento (RN 4.4). */}
                <div className="card shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">1. Buscar a la persona</h5>
                    </div>
                    <div className="card-body">
                        <form onSubmit={alBuscar} className="d-flex gap-2">
                            <input
                                type="text"
                                name="buscar"
                                className="form-control"
                                autoFocus
                                placeholder="Nombre, apellido o número de documento"
                                value={texto}
                                onChange={(e) => setTexto(e.target.value)}
                                required
                                maxLength={100}
                            />
                            <button type="submit" className="btn btn-secondary text-nowrap">
                                <i className="bi bi-search me-1" />
                                Buscar
                            </button>
                        </form>

                        {error && <Alerta tipo="peligro" className="mt-3 mb-0">{error}</Alerta>}
                        {cargando && <Cargando />}

                        {!cargando && busqueda && documento === '' && buscar !== '' && (
                            <>
                                <div className="list-group mt-3">
                                    {busqueda.candidatos.map((candidato) => (
                                        <Link
                                            key={candidato.id}
                                            to={`/matriculas/nueva?${new URLSearchParams({ documento: candidato.documento ?? '', ...destinoElegido }).toString()}`}
                                            className="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2"
                                        >
                                            <span>
                                                <span className="fw-semibold">{candidato.nombre_completo}</span>
                                                <span className="small text-secondary d-block">
                                                    Documento {candidato.documento} &middot; {candidato.email}
                                                </span>
                                            </span>
                                            <span className="badge text-bg-primary">Elegir</span>
                                        </Link>
                                    ))}
                                    {busqueda.candidatos.length === 0 && <div className="list-group-item text-secondary small">No hay nadie registrado que coincida con "{buscar}".</div>}
                                </div>

                                <form onSubmit={alRegistrarNueva} className="d-flex flex-wrap align-items-center gap-2 mt-3">
                                    <label htmlFor="documento-nuevo" className="small mb-0">
                                        ¿Es una persona nueva? Escribe su documento:
                                    </label>
                                    <input
                                        type="text"
                                        name="documento"
                                        id="documento-nuevo"
                                        className="form-control form-control-sm w-auto"
                                        required
                                        maxLength={30}
                                        value={documentoNuevo}
                                        onChange={(e) => setDocumentoNuevo(e.target.value)}
                                    />
                                    <button type="submit" className="btn btn-sm btn-outline-primary">
                                        Registrarla e inscribirla
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>

                {!cargando && busqueda && documento !== '' && (
                    <FormularioInscripcion
                        key={documento}
                        documento={documento}
                        persona={busqueda.persona}
                        opciones={opciones}
                        grupoPreseleccionado={grupoPreseleccionado}
                        cohortePreseleccionada={cohortePreseleccionada}
                    />
                )}
            </div>
        </div>
    );
}

interface PropsFormulario {
    documento: string;
    persona: PersonaPorDocumento | null;
    opciones: OpcionesInscripcion | null;
    grupoPreseleccionado: string;
    cohortePreseleccionada: string;
}

type ErroresInscripcion = Record<string, string | undefined>;

/** Paso 2: datos de la inscripcion. */
function FormularioInscripcion({ documento, persona, opciones, grupoPreseleccionado, cohortePreseleccionada }: PropsFormulario) {
    const navegar = useNavigate();
    const [datos, setDatos] = useState<DatosInscripcion>({
        documento,
        tipo: cohortePreseleccionada ? 'cohorte' : 'grupo',
        grupo_id: grupoPreseleccionado,
        cohorte_id: cohortePreseleccionada,
        acepto_requisitos: false,
        name: '',
        apellidos: '',
        email: '',
        telefono: '',
    });
    const [errores, setErrores] = useState<ErroresInscripcion>({});
    const [enviando, setEnviando] = useState(false);

    const cambiar = <K extends keyof DatosInscripcion>(campo: K, valor: DatosInscripcion[K]) => setDatos((d) => ({ ...d, [campo]: valor }));

    const esGrupo = datos.tipo === 'grupo';
    const requisitos: Requisitos | null = esGrupo
        ? (() => {
              const grupo = opciones?.grupos_abiertos.find((g) => String(g.id) === datos.grupo_id);
              return grupo ? { [grupo.modulo]: grupo.requisitos } : null;
          })()
        : (() => {
              const cohorte = opciones?.cohortes.find((c) => String(c.id) === datos.cohorte_id);
              return cohorte ? (Array.isArray(cohorte.requisitos) ? {} : cohorte.requisitos) : null;
          })();

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();

        const encontrados: ErroresInscripcion = validar(
            { name: datos.name, apellidos: datos.apellidos, email: datos.email, telefono: datos.telefono, grupo_id: datos.grupo_id, cohorte_id: datos.cohorte_id },
            {
                ...(persona
                    ? {}
                    : {
                          name: [reglas.requerido('El nombre'), reglas.maximo('El nombre', 255)],
                          apellidos: [reglas.requerido('Los apellidos'), reglas.maximo('Los apellidos', 255)],
                          email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
                          telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)],
                      }),
                ...(esGrupo ? { grupo_id: [(v: string) => (v === '' ? 'Elige el grupo.' : null)] } : { cohorte_id: [(v: string) => (v === '' ? 'Elige la cohorte.' : null)] }),
            },
        );
        if (!datos.acepto_requisitos) {
            encontrados.acepto_requisitos = 'La persona debe aceptar los requisitos del módulo para inscribirse.';
        }
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) {
            return;
        }

        setEnviando(true);
        try {
            const resultado = await matriculasApi.inscribir(datos, persona === null);
            navegar(`/matriculas?${new URLSearchParams({ buscar: resultado.estudiante.documento }).toString()}`, { state: { exito: resultado.message } });
        } catch (error) {
            const campos = erroresDeCampo(error);
            setErrores(Object.keys(campos).length > 0 ? campos : { general: mensajeDelServidor(error) });
            setEnviando(false);
        }
    };

    const listaErrores = Object.values(errores).filter(Boolean) as string[];
    const claseCampo = (campo: string, base: string) => `${base} ${errores[campo] ? 'is-invalid' : ''}`.trim();

    return (
        <div className="card shadow-sm">
            <div className="card-header bg-white">
                <h5 className="mb-0">2. Datos de la inscripción</h5>
            </div>
            <div className="card-body">
                {listaErrores.length > 0 && (
                    <div className="alert alert-danger" role="alert">
                        <ul className="mb-0">
                            {listaErrores.map((mensaje) => (
                                <li key={mensaje}>{mensaje}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={alEnviar} noValidate>
                    {persona ? (
                        <div className="alert alert-success">
                            <strong>{persona.nombre_completo}</strong> ya está registrado ({persona.email}). Se reutiliza su cuenta.
                            {!persona.es_estudiante && <div className="small">No tiene rol estudiante: se le asignara al inscribirse.</div>}
                            {!persona.activo && <div className="small text-danger">Está desactivado: reactívalo antes de inscribirlo.</div>}
                        </div>
                    ) : (
                        <>
                            <div className="alert alert-warning small">
                                No existe nadie con el documento <strong>{documento}</strong>. Completa sus datos para crearlo.
                            </div>
                            <div className="row">
                                {(
                                    [
                                        ['name', 'Nombres', 'text'],
                                        ['apellidos', 'Apellidos', 'text'],
                                        ['email', 'Correo', 'email'],
                                        ['telefono', 'Teléfono', 'text'],
                                    ] as const
                                ).map(([campo, etiqueta, tipo]) => (
                                    <div key={campo} className="col-md-6 mb-3">
                                        <label className="form-label" htmlFor={campo}>
                                            {etiqueta} <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            type={tipo}
                                            name={campo}
                                            id={campo}
                                            className={claseCampo(campo, 'form-control')}
                                            value={datos[campo]}
                                            onChange={(e) => cambiar(campo, e.target.value)}
                                            required
                                            maxLength={campo === 'telefono' ? 30 : 255}
                                        />
                                        {errores[campo] && <div className="invalid-feedback">{errores[campo]}</div>}
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    <div className="mb-3">
                        <span className="form-label d-block">Inscribir a</span>
                        <div className="form-check form-check-inline">
                            <input className="form-check-input" type="radio" name="tipo" id="tipo-grupo" value="grupo" checked={esGrupo} onChange={() => cambiar('tipo', 'grupo')} />
                            <label className="form-check-label" htmlFor="tipo-grupo">
                                Un módulo suelto
                            </label>
                        </div>
                        <div className="form-check form-check-inline">
                            <input className="form-check-input" type="radio" name="tipo" id="tipo-cohorte" value="cohorte" checked={!esGrupo} onChange={() => cambiar('tipo', 'cohorte')} />
                            <label className="form-check-label" htmlFor="tipo-cohorte">
                                El programa completo (todos los módulos de una cohorte)
                            </label>
                        </div>
                        <div className="form-text">
                            Programa completo: se inscribe a todos los módulos de la cohorte de una vez (si ya está en curso, solo a los que aun no terminaron). Un programa o módulo
                            finalizado ya no admite inscripciones.
                        </div>
                    </div>

                    <div className="mb-3" id="bloque-grupo" hidden={!esGrupo}>
                        <label className="form-label" htmlFor="grupo_id">
                            Grupo (en convocatoria, habilitado o en curso)
                        </label>
                        <select name="grupo_id" id="grupo_id" className={claseCampo('grupo_id', 'form-select')} value={datos.grupo_id} onChange={(e) => cambiar('grupo_id', e.target.value)}>
                            <option value="">-- Elige un grupo --</option>
                            {(opciones?.grupos_abiertos ?? []).map((grupo) => (
                                <option key={grupo.id} value={grupo.id}>
                                    {grupo.nombre} &middot; {fechaDmy(grupo.fecha_inicio, true)} &middot; {grupo.inscritos}/{grupo.cupo_maximo ?? '∞'}
                                </option>
                            ))}
                        </select>
                        {errores.grupo_id && <div className="invalid-feedback">{errores.grupo_id}</div>}
                    </div>

                    <div className="mb-3" id="bloque-cohorte" hidden={esGrupo}>
                        <label className="form-label" htmlFor="cohorte_id">
                            Cohorte
                        </label>
                        <select name="cohorte_id" id="cohorte_id" className={claseCampo('cohorte_id', 'form-select')} value={datos.cohorte_id} onChange={(e) => cambiar('cohorte_id', e.target.value)}>
                            <option value="">-- Elige una cohorte --</option>
                            {(opciones?.cohortes ?? []).map((cohorte) => (
                                <option key={cohorte.id} value={cohorte.id}>
                                    {cohorte.nombre} ({cohorte.cantidad_grupos} grupos)
                                </option>
                            ))}
                        </select>
                        {errores.cohorte_id && <div className="invalid-feedback">{errores.cohorte_id}</div>}
                        <div className="form-text">Se crean todas las matrículas o ninguna.</div>
                    </div>

                    {/* RN 2.9: los requisitos son informativos, nunca bloquean. */}
                    <div className="card bg-body-tertiary mb-3">
                        <div className="card-body small">
                            <div className="fw-semibold mb-1">Requisitos</div>
                            <ul className="mb-0" id="lista-requisitos">
                                {requisitos === null ? (
                                    <li className="text-secondary">Elige un grupo o cohorte para ver sus requisitos.</li>
                                ) : (
                                    Object.entries(requisitos).map(([modulo, requisito]) => <li key={modulo}>{`${modulo}: ${requisito || 'sin requisitos'}`}</li>)
                                )}
                            </ul>
                        </div>
                    </div>

                    <div className="form-check mb-3">
                        <input
                            className={claseCampo('acepto_requisitos', 'form-check-input')}
                            type="checkbox"
                            name="acepto_requisitos"
                            id="acepto_requisitos"
                            value="1"
                            checked={datos.acepto_requisitos}
                            onChange={(e) => cambiar('acepto_requisitos', e.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="acepto_requisitos">
                            La persona conoce y acepta los requisitos
                        </label>
                    </div>

                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-unexo" disabled={enviando}>
                            Inscribir
                        </button>
                        <Link to="/matriculas" className="btn btn-outline-secondary">
                            Cancelar
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
