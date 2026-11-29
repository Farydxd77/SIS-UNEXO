import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CursoImagen } from './CursoImagen';

interface Props {
    semilla?: number;
    categoria?: string;
    nombre: string;
    url?: string | null;
    progreso?: number | null;
    textoProgreso?: string;
    /** Opciones del menu de los tres puntos (cada una un <li>). */
    menu?: ReactNode;
    children?: ReactNode;
}

/**
 * Tarjeta de curso de Moodle 4 (components/curso-tarjeta): imagen, categoria,
 * nombre, menu de acciones (los tres puntos) y, si aplica, la barra de progreso.
 */
export function CursoTarjeta({ semilla = 0, categoria = '', nombre, url = null, progreso = null, textoProgreso = 'completado', menu, children }: Props) {
    return (
        <div className="card curso-tarjeta h-100">
            {url ? (
                <Link to={url} tabIndex={-1} aria-hidden="true">
                    <CursoImagen semilla={semilla} alto={120} />
                </Link>
            ) : (
                <CursoImagen semilla={semilla} alto={120} />
            )}

            <div className="card-body d-flex flex-column pb-2">
                <div className="d-flex align-items-start gap-2">
                    <div className="flex-grow-1 min-w-0">
                        <div className="curso-categoria text-truncate mb-1">{categoria}</div>
                        {url ? (
                            <Link to={url} className="curso-nombre d-block">
                                {nombre}
                            </Link>
                        ) : (
                            <span className="curso-nombre d-block">{nombre}</span>
                        )}
                    </div>
                    {menu && (
                        <div className="dropdown">
                            <button className="btn-accion" type="button" data-bs-toggle="dropdown" aria-label="Acciones del curso">
                                <i className="bi bi-three-dots-vertical" />
                            </button>
                            <ul className="dropdown-menu dropdown-menu-end shadow-sm small">{menu}</ul>
                        </div>
                    )}
                </div>

                {children && <div className="small text-secondary mt-2">{children}</div>}
            </div>

            {progreso !== null && (
                <div className="px-3 pb-3 mt-auto">
                    <div className="progress mb-1" role="progressbar" aria-valuenow={progreso} aria-valuemin={0} aria-valuemax={100} style={{ height: '.35rem' }}>
                        <div className="progress-bar" style={{ width: `${progreso}%`, background: 'var(--unexo)' }} />
                    </div>
                    <div className="small">
                        <strong>{progreso}%</strong> {textoProgreso}
                    </div>
                </div>
            )}
        </div>
    );
}
