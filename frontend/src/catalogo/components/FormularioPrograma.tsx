import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, validar } from '@/lib/validacion';
import type { DatosPrograma, ElementoEstructura, Modulo, ModuloNuevo, Programa } from '../tipos';
import { esquemaPrograma, normalizarMonto } from '../validacion';

type ErroresPrograma = Partial<Record<keyof DatosPrograma, string>>;

interface Props {
    /** null al crear. */
    programa: Programa | null;
    /** Catalogo de modulos existentes para elegirlos sin salir del formulario. */
    catalogo: Modulo[];
    alGuardar: (datos: DatosPrograma, modulos: ElementoEstructura[]) => Promise<void>;
}

const nuevoVacio: ModuloNuevo = { codigo: '', nombre: '', horas: '', precio: '' };

const esExistente = (item: ElementoEstructura): item is { id: number } => 'id' in item;

const precio = (valor: number | string | null) => 'Bs ' + Number(valor ?? 0).toFixed(2);

/** Precio al contado del programa: la suma de los precios de sus modulos ('' si no tiene). */
function sumaDePrecios(lista: ElementoEstructura[], porId: Map<number, Modulo>): string {
    if (lista.length === 0) {
        return '';
    }

    const total = lista.reduce((suma, item) => suma + Number((esExistente(item) ? porId.get(item.id)?.precio : item.precio) || 0), 0);

    return total.toFixed(2);
}

/**
 * La unica pantalla del programa (programas/formulario): sus datos a la
 * izquierda y sus modulos a la derecha, para crear y para editar.
 */
export function FormularioPrograma({ programa, catalogo, alGuardar }: Props) {
    const porId = new Map(catalogo.map((m) => [m.id, m]));

    const [datos, setDatos] = useState<DatosPrograma>({
        codigo: programa?.codigo ?? '',
        nombre: programa?.nombre ?? '',
        descripcion: programa?.descripcion ?? '',
        precio_contado: programa?.precio_contado === null || programa?.precio_contado === undefined ? '' : String(programa.precio_contado),
    });
    const [elegidos, setElegidos] = useState<ElementoEstructura[]>(() =>
        (programa?.modulos ?? []).map((m) => ({ id: m.id })).filter((m) => porId.has(m.id)),
    );
    const [filtro, setFiltro] = useState('');
    const [nuevo, setNuevo] = useState<ModuloNuevo>(nuevoVacio);
    const [errorNuevo, setErrorNuevo] = useState('');
    const [errores, setErrores] = useState<ErroresPrograma>({});
    const [erroresModulos, setErroresModulos] = useState<string[]>([]);
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const codigoNuevo = useRef<HTMLInputElement>(null);

    const cambiar = (campo: keyof DatosPrograma, valor: string) => {
        setDatos((actual) => ({ ...actual, [campo]: valor }));
        setErrores((actual) => ({ ...actual, [campo]: undefined }));
    };

    const texto = filtro.trim().toLowerCase();
    const usados = new Set(elegidos.filter(esExistente).map((m) => m.id));
    const disponibles = catalogo.filter((m) => !usados.has(m.id) && (texto === '' || `${m.codigo} ${m.nombre}`.toLowerCase().includes(texto)));

    const mover = (i: number, paso: number) => {
        const destino = i + paso;
        if (destino < 0 || destino >= elegidos.length) {
            return;
        }
        const copia = [...elegidos];
        [copia[i], copia[destino]] = [copia[destino], copia[i]];
        setElegidos(copia);
    };

    /** Cambia los modulos del programa y deja como precio al contado la suma de sus precios. */
    const cambiarModulos = (lista: ElementoEstructura[]) => {
        setElegidos(lista);
        cambiar('precio_contado', sumaDePrecios(lista, porId));
    };

    const quitar = (i: number) => cambiarModulos(elegidos.filter((_, j) => j !== i));

    const hayNuevoAMedias = () => Object.values(nuevo).some((valor) => valor.trim() !== '');

    /** Devuelve la lista con el modulo nuevo agregado, o null si tiene un problema. */
    const agregarNuevo = (lista: ElementoEstructura[]): ElementoEstructura[] | null => {
        const item: ModuloNuevo = {
            codigo: nuevo.codigo.trim().toUpperCase(),
            nombre: nuevo.nombre.trim(),
            horas: nuevo.horas.trim(),
            precio: nuevo.precio.trim(),
        };

        let problema = '';
        if (!item.codigo || !item.nombre || !item.horas || item.precio === '') {
            problema = 'Completa código, nombre, horas y precio del módulo.';
        } else if (!(Number(item.horas) >= 1) || !Number.isInteger(Number(item.horas))) {
            problema = 'Las horas deben ser un número entero mayor que cero.';
        } else if (!(Number(item.precio) >= 0)) {
            problema = 'El precio no puede ser negativo.';
        } else if (catalogo.some((m) => m.codigo.toUpperCase() === item.codigo)) {
            problema = `Ya existe un módulo con el código ${item.codigo}. Búscalo en "Módulos disponibles".`;
        } else if (lista.some((m) => !esExistente(m) && m.codigo === item.codigo)) {
            problema = `Ya agregaste un módulo nuevo con el código ${item.codigo}.`;
        }

        setErrorNuevo(problema);
        if (problema) {
            return null;
        }

        const siguiente = [...lista, item];
        cambiarModulos(siguiente);
        setNuevo(nuevoVacio);
        codigoNuevo.current?.focus();

        return siguiente;
    };

    /** Enter dentro del mini formulario agrega el modulo; no envia el programa. */
    const enterAgrega = (evento: KeyboardEvent<HTMLInputElement>) => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            agregarNuevo(elegidos);
        }
    };

    const enviar = async (evento: FormEvent) => {
        evento.preventDefault();

        // Si quedo un modulo nuevo escrito sin pulsar "Crear y agregar", se suma solo;
        // si esta incompleto, se avisa en vez de perderlo en silencio.
        let lista = elegidos;
        let datosAEnviar = datos;
        if (hayNuevoAMedias()) {
            const conNuevo = agregarNuevo(elegidos);
            if (!conNuevo) {
                codigoNuevo.current?.scrollIntoView({ block: 'center' });
                return;
            }
            lista = conNuevo;
            datosAEnviar = { ...datos, precio_contado: sumaDePrecios(conNuevo, porId) };
        }

        const encontrados = validar(datosAEnviar, esquemaPrograma());
        setErrores(encontrados);
        setErroresModulos([]);
        setErrorGeneral(null);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            await alGuardar(
                { ...datosAEnviar, codigo: datosAEnviar.codigo.trim().toUpperCase(), precio_contado: normalizarMonto(datosAEnviar.precio_contado) },
                lista.map((m) => (esExistente(m) ? { id: m.id } : { ...m, precio: normalizarMonto(m.precio) })),
            );
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            const deModulos = Object.entries(delServidor)
                .filter(([campo]) => campo === 'modulos' || campo.startsWith('modulos.'))
                .map(([, mensaje]) => mensaje);
            setErrores(delServidor as ErroresPrograma);
            setErroresModulos([...new Set(deModulos)]);
            setErrorGeneral(Object.keys(delServidor).length > 0 ? null : mensajeDeError(error));
            setEnviando(false);
        }
    };

    const clase = (campo: keyof DatosPrograma, base = 'form-control') => `${base}${errores[campo] ? ' is-invalid' : ''}`;
    const error = (campo: keyof DatosPrograma) => (errores[campo] ? <div className="invalid-feedback">{errores[campo]}</div> : null);

    return (
        <form onSubmit={enviar} id="form-programa" noValidate>
            {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

            <div className="row g-3">
                {/* Izquierda: datos del programa */}
                <div className="col-xl-4 col-lg-5">
                    <div className="card shadow-sm h-100">
                        <div className="card-header bg-white fw-semibold">Datos del programa</div>
                        <div className="card-body">
                            <div className="row">
                                <div className="col-md-4 mb-3">
                                    <label htmlFor="codigo" className="form-label">
                                        Código <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="codigo"
                                        id="codigo"
                                        required
                                        value={datos.codigo}
                                        onChange={(e) => cambiar('codigo', e.target.value)}
                                        className={clase('codigo', 'form-control text-uppercase')}
                                    />
                                    {error('codigo')}
                                    <div className="form-text">Ej: DAE-2025</div>
                                </div>

                                <div className="col-md-8 mb-3">
                                    <label htmlFor="nombre" className="form-label">
                                        Nombre <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="nombre"
                                        id="nombre"
                                        required
                                        value={datos.nombre}
                                        onChange={(e) => cambiar('nombre', e.target.value)}
                                        className={clase('nombre')}
                                    />
                                    {error('nombre')}
                                </div>
                            </div>

                            <div className="mb-3">
                                <label htmlFor="descripcion" className="form-label">
                                    Descripción
                                </label>
                                <textarea
                                    name="descripcion"
                                    id="descripcion"
                                    rows={3}
                                    value={datos.descripcion}
                                    onChange={(e) => cambiar('descripcion', e.target.value)}
                                    className={clase('descripcion')}
                                />
                                {error('descripcion')}
                                <div className="form-text">Opcional. Es el texto que verán los interesados en la oferta.</div>
                            </div>

                            <div className="row">
                                <div className="col-md-8 mb-3">
                                    <label htmlFor="precio_contado" className="form-label">
                                        Precio al contado <span className="text-danger">*</span>
                                    </label>
                                    <div className="input-group has-validation">
                                        <span className="input-group-text">Bs</span>
                                        <input
                                            type="number"
                                            name="precio_contado"
                                            id="precio_contado"
                                            step="0.01"
                                            min={0}
                                            required
                                            value={datos.precio_contado}
                                            onChange={(e) => cambiar('precio_contado', e.target.value)}
                                            className={clase('precio_contado')}
                                        />
                                        {error('precio_contado')}
                                    </div>
                                    <div className="form-text">Se calcula solo: es la suma de los precios de sus módulos.</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Derecha: todos los modulos a la vista; un clic los pasa al programa */}
                <div className="col-xl-8 col-lg-7">
                    <div className="card shadow-sm h-100">
                        <div className="card-header bg-white fw-semibold">Módulos del programa</div>
                        <div className="card-body">
                            {erroresModulos.length > 0 && (
                                <div className="alert alert-danger small">
                                    <ul className="mb-0 ps-3">
                                        {erroresModulos.map((mensaje) => (
                                            <li key={mensaje}>{mensaje}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="fw-semibold mb-1">Módulos disponibles</div>
                                    <div className="small text-secondary mb-2">Haz clic en un módulo para agregarlo al programa.</div>
                                    <input
                                        type="search"
                                        id="existente-filtro"
                                        className="form-control mb-2"
                                        placeholder="Buscar por nombre o código..."
                                        aria-label="Buscar módulos disponibles"
                                        value={filtro}
                                        onChange={(e) => setFiltro(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                                    />
                                    <div className="list-group overflow-auto" id="existente-lista" style={{ maxHeight: 360 }}>
                                        {disponibles.map((m) => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                className="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2"
                                                onClick={() => cambiarModulos([...elegidos, { id: m.id }])}
                                            >
                                                <span className="min-w-0">
                                                    <span className="fw-semibold small d-block text-truncate">
                                                        {m.codigo} · {m.nombre}
                                                    </span>
                                                    <span className="small text-secondary">
                                                        {m.horas}h · {precio(m.precio)}
                                                    </span>
                                                </span>
                                                <span className="badge text-bg-primary">+ Agregar</span>
                                            </button>
                                        ))}
                                    </div>
                                    {disponibles.length === 0 && (
                                        <div className="text-secondary small text-center border py-3" id="existente-vacio">
                                            No hay módulos disponibles con ese nombre. Créalo aquí abajo.
                                        </div>
                                    )}
                                </div>

                                <div className="col-md-6">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="fw-semibold">En este programa</span>
                                        <span className="badge text-bg-dark" id="modulos-contador">
                                            {elegidos.length} {elegidos.length === 1 ? 'módulo' : 'módulos'}
                                        </span>
                                    </div>
                                    <div className="small text-secondary mb-2">En el orden en que se dictan. Usa las flechas para ordenar.</div>
                                    <ol className="list-group overflow-auto" id="modulos-lista" style={{ maxHeight: 410 }}>
                                        {elegidos.map((item, i) => {
                                            const datosModulo = esExistente(item) ? porId.get(item.id) : item;
                                            if (!datosModulo) {
                                                return null;
                                            }

                                            return (
                                                <li key={esExistente(item) ? `id-${item.id}` : `nuevo-${item.codigo}`} className="list-group-item d-flex align-items-center gap-2">
                                                    <span className="badge text-bg-dark">{i + 1}</span>
                                                    <div className="flex-grow-1 min-w-0">
                                                        <div className="fw-semibold text-truncate">
                                                            {datosModulo.codigo} · {datosModulo.nombre}
                                                        </div>
                                                        <div className="small text-secondary">
                                                            {datosModulo.horas}h · {precio(datosModulo.precio)}
                                                            {!esExistente(item) && (
                                                                <>
                                                                    {' '}
                                                                    <span className="badge text-bg-info">Nuevo</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-secondary"
                                                        title="Subir"
                                                        aria-label="Subir"
                                                        disabled={i === 0}
                                                        onClick={() => mover(i, -1)}
                                                    >
                                                        ↑
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-secondary"
                                                        title="Bajar"
                                                        aria-label="Bajar"
                                                        disabled={i === elegidos.length - 1}
                                                        onClick={() => mover(i, 1)}
                                                    >
                                                        ↓
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        title="Quitar de la lista"
                                                        aria-label="Quitar de la lista"
                                                        onClick={() => quitar(i)}
                                                    >
                                                        ×
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                    {elegidos.length === 0 && (
                                        <div className="text-secondary small text-center border py-4" id="modulos-vacio">
                                            <i className="bi bi-arrow-left me-1" />
                                            Todavía no tiene módulos.
                                            <br />
                                            Haz clic en los de la izquierda para agregarlos.
                                        </div>
                                    )}
                                </div>

                                <div className="col-12 border-top pt-3">
                                    <div className="fw-semibold mb-2">
                                        <i className="bi bi-plus-circle me-1" />
                                        ¿El módulo no existe todavía? Créalo aquí mismo
                                    </div>
                                    <div className="row g-2 align-items-end">
                                        <div className="col-md-2 col-sm-4">
                                            <label htmlFor="nuevo-codigo" className="form-label small mb-1">
                                                Código
                                            </label>
                                            <input
                                                ref={codigoNuevo}
                                                type="text"
                                                id="nuevo-codigo"
                                                className="form-control text-uppercase"
                                                maxLength={50}
                                                placeholder="SQL-01"
                                                value={nuevo.codigo}
                                                onChange={(e) => setNuevo({ ...nuevo, codigo: e.target.value })}
                                                onKeyDown={enterAgrega}
                                            />
                                        </div>
                                        <div className="col-md-4 col-sm-8">
                                            <label htmlFor="nuevo-nombre" className="form-label small mb-1">
                                                Nombre
                                            </label>
                                            <input
                                                type="text"
                                                id="nuevo-nombre"
                                                className="form-control"
                                                maxLength={255}
                                                placeholder="SQL para análisis de datos"
                                                value={nuevo.nombre}
                                                onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
                                                onKeyDown={enterAgrega}
                                            />
                                        </div>
                                        <div className="col-md-2 col-sm-4">
                                            <label htmlFor="nuevo-horas" className="form-label small mb-1">
                                                Horas
                                            </label>
                                            <input
                                                type="number"
                                                id="nuevo-horas"
                                                className="form-control"
                                                min={1}
                                                placeholder="24"
                                                value={nuevo.horas}
                                                onChange={(e) => setNuevo({ ...nuevo, horas: e.target.value })}
                                                onKeyDown={enterAgrega}
                                            />
                                        </div>
                                        <div className="col-md-2 col-sm-4">
                                            <label htmlFor="nuevo-precio" className="form-label small mb-1">
                                                Precio (Bs)
                                            </label>
                                            <input
                                                type="number"
                                                id="nuevo-precio"
                                                className="form-control"
                                                min={0}
                                                step="0.01"
                                                placeholder="700"
                                                value={nuevo.precio}
                                                onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })}
                                                onKeyDown={enterAgrega}
                                            />
                                        </div>
                                        <div className="col-md-2 col-sm-4">
                                            <button type="button" className="btn btn-primary w-100 text-nowrap" id="nuevo-agregar" onClick={() => agregarNuevo(elegidos)}>
                                                <i className="bi bi-plus-lg me-1" />
                                                Crear y agregar
                                            </button>
                                        </div>
                                    </div>
                                    {errorNuevo && (
                                        <div className="text-danger small mt-2" id="nuevo-error" role="alert">
                                            {errorNuevo}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="d-flex gap-2 mt-3">
                <button type="submit" className="btn btn-unexo" disabled={enviando}>
                    <i className="bi bi-check-lg me-1" />
                    Guardar programa y módulos
                </button>
                <Link to="/programas" className="btn btn-outline-secondary">
                    {programa ? 'Volver a la lista' : 'Cancelar'}
                </Link>
            </div>
        </form>
    );
}
