import { useId, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal, Selector } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { formatearFecha } from '@/lib/formato';
import { hayErrores, reglas, validar, type Errores, type Regla } from '@/lib/validacion';
import { matriculasApi, mensajeDelServidor } from '@/matriculas/api';
import type { DatosInscripcion, OpcionesInscripcion, PersonaEncontrada, ResultadoInscripcion } from '@/matriculas/tipos';

interface Props {
    abierto: boolean;
    opciones: OpcionesInscripcion | null;
    alCerrar: () => void;
    alInscribir: (resultado: ResultadoInscripcion) => void;
}

type Campos = Omit<DatosInscripcion, 'acepto_requisitos' | 'tipo'> & { tipo: string; acepto_requisitos: string };

const VACIO: DatosInscripcion = {
    documento: '',
    tipo: 'grupo',
    grupo_id: '',
    cohorte_id: '',
    acepto_requisitos: false,
    name: '',
    apellidos: '',
    email: '',
    telefono: '',
};

/**
 * Inscripcion manual: 1) se busca a la persona (o se registra una nueva por
 * documento) y 2) se elige un modulo suelto o el programa completo de una cohorte.
 */
export function FormularioInscripcion({ abierto, opciones, alCerrar, alInscribir }: Props) {
    const idAcepto = useId();
    const [datos, setDatos] = useState<DatosInscripcion>(VACIO);
    const [persona, setPersona] = useState<PersonaEncontrada | null>(null);
    const [esNueva, setEsNueva] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [candidatos, setCandidatos] = useState<PersonaEncontrada[] | null>(null);
    const [buscando, setBuscando] = useState(false);
    const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
    const [errores, setErrores] = useState<Errores<Campos>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const cambiar = <K extends keyof DatosInscripcion>(campo: K, valor: DatosInscripcion[K]) => setDatos((d) => ({ ...d, [campo]: valor }));

    const reiniciar = () => {
        setDatos(VACIO);
        setPersona(null);
        setEsNueva(false);
        setBusqueda('');
        setCandidatos(null);
        setErrores({});
        setErrorGeneral(null);
        setErrorBusqueda(null);
    };

    const cerrar = () => {
        reiniciar();
        alCerrar();
    };

    const buscar = async () => {
        setErrorBusqueda(null);
        if (busqueda.trim().length < 2) {
            setErrorBusqueda('Escribe al menos 2 caracteres para buscar.');
            return;
        }
        setBuscando(true);
        try {
            setCandidatos(await matriculasApi.buscarPersonas(busqueda.trim()));
        } catch (error) {
            setErrorBusqueda(erroresDeCampo(error).buscar ?? mensajeDelServidor(error));
        } finally {
            setBuscando(false);
        }
    };

    const elegir = (candidato: PersonaEncontrada) => {
        setPersona(candidato);
        setEsNueva(false);
        cambiar('documento', candidato.documento ?? '');
    };

    const registrarNueva = () => {
        setPersona(null);
        setEsNueva(true);
        cambiar('documento', /^\S+$/.test(busqueda.trim()) ? busqueda.trim() : '');
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        if (!persona && !esNueva) {
            setErrorGeneral('Primero busca y elige a la persona, o registra una persona nueva.');
            return;
        }

        const esquema: Partial<Record<keyof Campos, Regla[]>> = {
            documento: [reglas.requerido('El documento'), reglas.maximo('El documento', 30)],
            grupo_id: datos.tipo === 'grupo' ? [(v) => (v === '' ? 'Elige el grupo.' : null)] : [],
            cohorte_id: datos.tipo === 'cohorte' ? [(v) => (v === '' ? 'Elige la cohorte.' : null)] : [],
            acepto_requisitos: [(v) => (v !== 'si' ? 'La persona debe aceptar los requisitos del módulo para inscribirse.' : null)],
        };
        if (esNueva) {
            Object.assign(esquema, {
                name: [reglas.requerido('El nombre'), reglas.maximo('El nombre', 255)],
                apellidos: [reglas.requerido('Los apellidos'), reglas.maximo('Los apellidos', 255)],
                email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
                telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)],
            });
        }

        const encontrados = validar<Campos>({ ...datos, acepto_requisitos: datos.acepto_requisitos ? 'si' : '' }, esquema);
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const resultado = await matriculasApi.inscribir(datos, esNueva);
            reiniciar();
            alInscribir(resultado);
        } catch (error) {
            const delServidor = erroresDeCampo(error) as Errores<Campos>;
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDelServidor(error));
            } else if (esNueva === false && (delServidor.name || delServidor.email)) {
                // El documento no existe en el sistema: hay que cargar sus datos.
                setEsNueva(true);
                setPersona(null);
            }
        } finally {
            setEnviando(false);
        }
    };

    const grupoElegido = opciones?.grupos_abiertos.find((g) => String(g.id) === datos.grupo_id);
    const cohorteElegida = opciones?.cohortes.find((c) => String(c.id) === datos.cohorte_id);

    return (
        <Modal
            abierto={abierto}
            titulo="Inscribir estudiante"
            alCerrar={cerrar}
            ancho="lg"
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={cerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="form-inscripcion" cargando={enviando}>
                        Inscribir
                    </Boton>
                </>
            }
        >
            <form id="form-inscripcion" onSubmit={alEnviar} noValidate className="space-y-5">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <fieldset className="space-y-3">
                    <legend className="mb-2 font-bold">1. Persona</legend>

                    {persona ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-tema border border-borde bg-superficie-2 px-3 py-2">
                            <div>
                                <p className="font-semibold">{persona.nombre_completo}</p>
                                <p className="text-sm text-texto-suave">
                                    Documento {persona.documento ?? '—'} · {persona.email}
                                </p>
                            </div>
                            <Boton type="button" variante="fantasma" onClick={() => setPersona(null)}>
                                Cambiar
                            </Boton>
                        </div>
                    ) : (
                        !esNueva && (
                            <>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                                    <Campo
                                        etiqueta="Buscar por nombre o documento"
                                        className="flex-1"
                                        value={busqueda}
                                        error={errorBusqueda ?? undefined}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                void buscar();
                                            }
                                        }}
                                    />
                                    <Boton type="button" variante="secundario" cargando={buscando} onClick={buscar}>
                                        Buscar
                                    </Boton>
                                </div>

                                {candidatos && (
                                    <ul className="divide-y divide-borde rounded-tema border border-borde" aria-label="Personas encontradas">
                                        {candidatos.length === 0 && <li className="px-3 py-2 text-sm text-texto-suave">No se encontró a nadie con esa búsqueda.</li>}
                                        {candidatos.map((c) => (
                                            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                                                <div>
                                                    <p className="font-semibold">{c.nombre_completo}</p>
                                                    <p className="text-sm text-texto-suave">
                                                        Documento {c.documento ?? '—'} · {c.rol ?? 'sin rol'}
                                                        {!c.activo && ' · desactivado'}
                                                    </p>
                                                </div>
                                                <Boton type="button" variante="secundario" disabled={!c.documento} onClick={() => elegir(c)}>
                                                    Elegir
                                                </Boton>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <Boton type="button" variante="fantasma" onClick={registrarNueva}>
                                    + Registrar una persona nueva
                                </Boton>
                            </>
                        )
                    )}

                    {esNueva && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-texto-suave">Persona nueva: se creará su cuenta con una contraseña temporal.</p>
                                <Boton type="button" variante="fantasma" onClick={() => setEsNueva(false)}>
                                    Volver a buscar
                                </Boton>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Campo etiqueta="Documento" required maxLength={30} value={datos.documento} error={errores.documento} onChange={(e) => cambiar('documento', e.target.value)} />
                                <Campo etiqueta="Teléfono" required maxLength={30} value={datos.telefono} error={errores.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
                                <Campo etiqueta="Nombre" required value={datos.name} error={errores.name} onChange={(e) => cambiar('name', e.target.value)} />
                                <Campo etiqueta="Apellidos" required value={datos.apellidos} error={errores.apellidos} onChange={(e) => cambiar('apellidos', e.target.value)} />
                                <Campo etiqueta="Correo" type="email" required className="sm:col-span-2" value={datos.email} error={errores.email} onChange={(e) => cambiar('email', e.target.value)} />
                            </div>
                        </div>
                    )}
                    {!esNueva && errores.documento && <p className="text-sm text-peligro" role="alert">{errores.documento}</p>}
                </fieldset>

                <fieldset className="space-y-3">
                    <legend className="mb-2 font-bold">2. Inscripción</legend>

                    <div className="flex flex-wrap gap-4" role="radiogroup" aria-label="Tipo de inscripción">
                        {(
                            [
                                ['grupo', 'Módulo suelto'],
                                ['cohorte', 'Programa completo (cohorte)'],
                            ] as const
                        ).map(([valor, texto]) => (
                            <label key={valor} className="flex items-center gap-2">
                                <input type="radio" name="tipo" value={valor} checked={datos.tipo === valor} onChange={() => cambiar('tipo', valor)} className="accent-primario" />
                                {texto}
                            </label>
                        ))}
                    </div>

                    {datos.tipo === 'grupo' ? (
                        <Selector
                            etiqueta="Grupo"
                            required
                            vacio="Elige un grupo con inscripciones abiertas"
                            value={datos.grupo_id}
                            error={errores.grupo_id}
                            onChange={(e) => cambiar('grupo_id', e.target.value)}
                            opciones={(opciones?.grupos_abiertos ?? []).map((g) => ({
                                valor: g.id,
                                texto: `${g.nombre} · ${g.estado_etiqueta} · ${g.inscritos}${g.cupo_maximo ? `/${g.cupo_maximo}` : ''} inscritos`,
                            }))}
                        />
                    ) : (
                        <Selector
                            etiqueta="Cohorte"
                            required
                            vacio="Elige una cohorte vigente"
                            value={datos.cohorte_id}
                            error={errores.cohorte_id}
                            onChange={(e) => cambiar('cohorte_id', e.target.value)}
                            opciones={(opciones?.cohortes ?? []).map((c) => ({ valor: c.id, texto: `${c.programa} · ${c.nombre}` }))}
                        />
                    )}

                    {grupoElegido && datos.tipo === 'grupo' && (
                        <div className="rounded-tema bg-superficie-2 px-3 py-2 text-sm">
                            <p>
                                Inicia {formatearFecha(grupoElegido.fecha_inicio)} · {grupoElegido.horario || 'Sin horario'} · {grupoElegido.cohorte ?? 'Módulo suelto'}
                            </p>
                            <p className="text-texto-suave">Requisitos: {grupoElegido.requisitos || 'Ninguno'}</p>
                        </div>
                    )}
                    {cohorteElegida && datos.tipo === 'cohorte' && (
                        <div className="rounded-tema bg-superficie-2 px-3 py-2 text-sm">
                            <p>Inicia {formatearFecha(cohorteElegida.fecha_inicio)}. Se inscribe en todos sus módulos que siguen en pie:</p>
                            <p className="text-texto-suave">{cohorteElegida.modulos.join(', ') || 'Sin módulos disponibles'}</p>
                        </div>
                    )}

                    <div>
                        <label htmlFor={idAcepto} className="flex items-start gap-2">
                            <input
                                id={idAcepto}
                                type="checkbox"
                                checked={datos.acepto_requisitos}
                                aria-invalid={Boolean(errores.acepto_requisitos)}
                                onChange={(e) => cambiar('acepto_requisitos', e.target.checked)}
                                className="mt-1 accent-primario"
                            />
                            <span>La persona acepta los requisitos del módulo.</span>
                        </label>
                        {errores.acepto_requisitos && (
                            <p role="alert" className="text-sm text-peligro">
                                {errores.acepto_requisitos}
                            </p>
                        )}
                    </div>
                </fieldset>
            </form>
        </Modal>
    );
}
