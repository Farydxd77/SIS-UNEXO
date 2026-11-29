import type { ButtonHTMLAttributes } from 'react';

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma' | 'exito' | 'contorno' | 'contorno-peligro';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
    variante?: Variante;
    cargando?: boolean;
    /** Clase de Bootstrap Icons, p. ej. "bi-plus-lg". */
    icono?: string;
    tamano?: 'sm' | 'lg';
}

const clases: Record<Variante, string> = {
    primario: 'btn-primary',
    secundario: 'btn-secondary',
    peligro: 'btn-danger',
    fantasma: 'btn-link',
    exito: 'btn-success',
    contorno: 'btn-outline-secondary',
    'contorno-peligro': 'btn-outline-danger',
};

/** Boton de Bootstrap con el estilo de UNEXO. */
export function Boton({ variante = 'primario', cargando = false, icono, tamano, disabled, className = '', children, type = 'button', ...resto }: Props) {
    return (
        <button
            {...resto}
            type={type}
            disabled={disabled || cargando}
            aria-busy={cargando}
            className={`btn ${clases[variante]} ${tamano ? `btn-${tamano}` : ''} ${className}`}
        >
            {cargando ? (
                <span className="spinner-border spinner-border-sm me-1" aria-hidden />
            ) : (
                icono && <i className={`bi ${icono} me-1`} aria-hidden />
            )}
            {children}
        </button>
    );
}
