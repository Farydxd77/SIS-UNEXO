import { useEffect, useId, type ReactNode } from 'react';

interface Props {
    abierto: boolean;
    titulo: string;
    alCerrar: () => void;
    children: ReactNode;
    pie?: ReactNode;
    ancho?: 'md' | 'lg' | 'xl';
}

const anchos = { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/** Dialogo modal accesible (Escape cierra, aria-modal, titulo asociado). */
export function Modal({ abierto, titulo, alCerrar, children, pie, ancho = 'md' }: Props) {
    const idTitulo = useId();

    useEffect(() => {
        if (!abierto) {
            return;
        }
        const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar();
        document.addEventListener('keydown', alPresionar);
        return () => document.removeEventListener('keydown', alPresionar);
    }, [abierto, alCerrar]);

    if (!abierto) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center" onMouseDown={alCerrar}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={idTitulo}
                onMouseDown={(e) => e.stopPropagation()}
                className={`w-full ${anchos[ancho]} rounded-tema border border-borde bg-superficie shadow-2xl`}
            >
                <header className="flex items-center justify-between border-b border-borde px-5 py-3">
                    <h2 id={idTitulo} className="text-lg font-bold">
                        {titulo}
                    </h2>
                    <button type="button" onClick={alCerrar} aria-label="Cerrar" className="rounded-tema px-2 py-1 text-xl text-texto-suave hover:bg-superficie-2">
                        ×
                    </button>
                </header>
                <div className="px-5 py-4">{children}</div>
                {pie && <footer className="flex justify-end gap-2 border-t border-borde px-5 py-3">{pie}</footer>}
            </div>
        </div>
    );
}
