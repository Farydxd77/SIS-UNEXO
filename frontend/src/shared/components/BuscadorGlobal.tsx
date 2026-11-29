import { useEffect, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/cliente';
import { useAuth } from '@/auth/hooks/useAuth';
import { mensajeDeError } from '@/lib/errores';

/** Contrato de GET /api/v1/buscar?q= */
interface ResultadoBusqueda {
    tipo: string;
    titulo: string;
    subtitulo: string | null;
    ruta: string;
}

interface GrupoBusqueda {
    tipo: string;
    etiqueta: string;
    resultados: ResultadoBusqueda[];
}

interface Opcion extends ResultadoBusqueda {
    icono: string;
}

interface Seccion {
    etiqueta: string;
    opciones: Opcion[];
}

const ICONOS: Record<string, string> = {
    programa: 'bi-mortarboard',
    modulo: 'bi-journal-bookmark',
    usuario: 'bi-person',
    cohorte: 'bi-calendar3',
    grupo: 'bi-people',
    matricula: 'bi-person-check',
};

const ESPERA_MS = 300;
const MINIMO = 2;

/**
 * Busqueda predictiva del header: secciones del menu + resultados de la API
 * (agrupados por tipo y filtrados por permisos en el servidor).
 * Combobox accesible: flechas, Enter, Escape y aria-activedescendant.
 */
export function BuscadorGlobal() {
    const { menu } = useAuth();
    const navegar = useNavigate();
    const idBase = useId();
    const idLista = `${idBase}-lista`;
    const [texto, setTexto] = useState('');
    const [abierto, setAbierto] = useState(false);
    const [resaltado, setResaltado] = useState(0);
    const [grupos, setGrupos] = useState<GrupoBusqueda[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const consulta = texto.trim();
    const suficiente = consulta.length >= MINIMO;

    // Debounce: solo se consulta la API cuando el usuario deja de escribir.
    useEffect(() => {
        setGrupos([]);
        setError(null);

        if (!suficiente) {
            setBuscando(false);
            return;
        }

        setBuscando(true);
        const controlador = new AbortController();
        const temporizador = window.setTimeout(() => {
            api.get<{ grupos: GrupoBusqueda[] }>('/buscar', { params: { q: consulta }, signal: controlador.signal })
                .then(({ data }) => setGrupos(data.grupos))
                .catch((e) => {
                    if (!controlador.signal.aborted) {
                        const errores = (e?.response?.data?.errors?.q as string[] | undefined) ?? [];
                        setError(errores[0] ?? mensajeDeError(e));
                    }
                })
                .finally(() => {
                    if (!controlador.signal.aborted) {
                        setBuscando(false);
                    }
                });
        }, ESPERA_MS);

        return () => {
            window.clearTimeout(temporizador);
            controlador.abort();
        };
    }, [consulta, suficiente]);

    const secciones = useMemo<Seccion[]>(() => {
        if (!suficiente) {
            return [];
        }

        const buscado = normalizar(consulta);
        const delMenu: Opcion[] = menu
            .filter((item) => normalizar(item.texto).includes(buscado))
            .slice(0, 5)
            .map((item) => ({ tipo: 'seccion', titulo: item.texto, subtitulo: 'Ir a la sección', ruta: item.ruta, icono: item.icono ?? 'bi-signpost' }));

        return [
            ...(delMenu.length ? [{ etiqueta: 'Secciones', opciones: delMenu }] : []),
            ...grupos.map((grupo) => ({
                etiqueta: grupo.etiqueta,
                opciones: grupo.resultados.map((r) => ({ ...r, icono: ICONOS[r.tipo] ?? 'bi-search' })),
            })),
        ];
    }, [menu, consulta, suficiente, grupos]);

    const opciones = useMemo(() => secciones.flatMap((s) => s.opciones), [secciones]);
    const mostrarPanel = abierto && suficiente;
    const idOpcion = (indice: number) => `${idBase}-opcion-${indice}`;

    useEffect(() => {
        setResaltado((i) => Math.min(i, Math.max(0, opciones.length - 1)));
    }, [opciones.length]);

    const ir = (ruta: string) => {
        setTexto('');
        setAbierto(false);
        navegar(ruta);
    };

    let indiceGlobal = -1;

    return (
        <div className="buscador">
            <i className="bi bi-search" aria-hidden />
            <label htmlFor={`${idBase}-campo`} className="visually-hidden">
                Buscar en el sistema
            </label>
            <input
                id={`${idBase}-campo`}
                type="search"
                role="combobox"
                aria-expanded={mostrarPanel}
                aria-controls={idLista}
                aria-autocomplete="list"
                aria-activedescendant={mostrarPanel && opciones[resaltado] ? idOpcion(resaltado) : undefined}
                autoComplete="off"
                placeholder="Buscar programas, módulos, secciones…"
                value={texto}
                maxLength={100}
                onFocus={() => setAbierto(true)}
                onBlur={() => setAbierto(false)}
                onChange={(evento) => {
                    setTexto(evento.target.value);
                    setResaltado(0);
                    setAbierto(true);
                }}
                onKeyDown={(evento) => {
                    if (evento.key === 'ArrowDown') {
                        evento.preventDefault();
                        setAbierto(true);
                        setResaltado((i) => (opciones.length ? (i + 1) % opciones.length : 0));
                    } else if (evento.key === 'ArrowUp') {
                        evento.preventDefault();
                        setResaltado((i) => (opciones.length ? (i - 1 + opciones.length) % opciones.length : 0));
                    } else if (evento.key === 'Enter' && mostrarPanel && opciones[resaltado]) {
                        evento.preventDefault();
                        ir(opciones[resaltado].ruta);
                    } else if (evento.key === 'Escape') {
                        if (abierto && texto) {
                            evento.preventDefault();
                        }
                        setAbierto(false);
                    }
                }}
                className="form-control"
            />

            <p className="visually-hidden" role="status" aria-live="polite">
                {mostrarPanel ? (buscando && opciones.length === 0 ? 'Buscando…' : error ?? (opciones.length ? `${opciones.length} resultados.` : buscando ? '' : 'Sin resultados.')) : ''}
            </p>

            {mostrarPanel && (
                <div
                    className="buscador-resultados"
                    // Evita que el clic quite el foco del campo antes de navegar.
                    onMouseDown={(e) => e.preventDefault()}
                >
                    <ul id={idLista} role="listbox" aria-label="Resultados de búsqueda" className="list-unstyled mb-0">
                        {secciones.map((seccion) => (
                            <li key={seccion.etiqueta} role="presentation">
                                <p id={`${idBase}-${seccion.etiqueta}`} className="grupo-titulo mb-0">
                                    {seccion.etiqueta}
                                </p>
                                <ul role="group" aria-labelledby={`${idBase}-${seccion.etiqueta}`} className="list-unstyled mb-0">
                                    {seccion.opciones.map((opcion) => {
                                        indiceGlobal += 1;
                                        const indice = indiceGlobal;
                                        const activo = indice === resaltado;

                                        return (
                                            <li
                                                key={`${opcion.tipo}-${opcion.ruta}-${opcion.titulo}`}
                                                id={idOpcion(indice)}
                                                role="option"
                                                aria-selected={activo}
                                                onClick={() => ir(opcion.ruta)}
                                                onMouseEnter={() => setResaltado(indice)}
                                                className={`opcion d-flex align-items-start gap-2 ${activo ? 'activa' : ''}`}
                                            >
                                                <i className={`bi ${opcion.icono} mt-1`} aria-hidden />
                                                <span className="min-w-0 text-truncate">
                                                    <span className="d-block text-truncate fw-medium">{opcion.titulo}</span>
                                                    {opcion.subtitulo && (
                                                        <small className="text-truncate">{opcion.subtitulo}</small>
                                                    )}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </li>
                        ))}
                    </ul>

                    {buscando && (
                        <p className="d-flex align-items-center gap-2 px-3 py-2 mb-0 small text-secondary" aria-hidden>
                            <span className="spinner-border spinner-border-sm text-primary" />
                            Buscando…
                        </p>
                    )}
                    {!buscando && error && (
                        <p className="px-3 py-2 mb-0 small text-danger" aria-hidden>
                            {error}
                        </p>
                    )}
                    {!buscando && !error && opciones.length === 0 && (
                        <p className="px-3 py-2 mb-0 small text-secondary" aria-hidden>
                            Sin resultados para «{consulta}».
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

function normalizar(valor: string): string {
    return valor
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
}
