import type { ButtonHTMLAttributes } from 'react';

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
    variante?: Variante;
    cargando?: boolean;
}

const estilos: Record<Variante, string> = {
    primario: 'bg-primario text-primario-texto hover:opacity-90',
    secundario: 'bg-superficie-2 text-texto border border-borde hover:bg-borde/60',
    peligro: 'bg-peligro text-white hover:opacity-90',
    fantasma: 'bg-transparent text-texto hover:bg-superficie-2',
};

export function Boton({ variante = 'primario', cargando = false, disabled, className = '', children, ...resto }: Props) {
    return (
        <button
            {...resto}
            disabled={disabled || cargando}
            aria-busy={cargando}
            className={`inline-flex items-center justify-center gap-2 rounded-tema px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${estilos[variante]} ${className}`}
        >
            {cargando && (
                <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            )}
            {children}
        </button>
    );
}
