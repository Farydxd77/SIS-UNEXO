import { useEffect, useId, type ReactNode } from 'react';

interface Props {
    abierto: boolean;
    titulo: string;
    alCerrar: () => void;
    children: ReactNode;
    pie?: ReactNode;
    ancho?: 'md' | 'lg' | 'xl';
}

const anchos = { md: '', lg: 'modal-lg', xl: 'modal-xl' };

/** Modal de Bootstrap controlado por React (Escape cierra, aria-modal). */
export function Modal({ abierto, titulo, alCerrar, children, pie, ancho = 'md' }: Props) {
    const idTitulo = useId();

    useEffect(() => {
        if (!abierto) {
            return;
        }
        const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar();
        document.addEventListener('keydown', alPresionar);
        document.body.classList.add('modal-open');

        return () => {
            document.removeEventListener('keydown', alPresionar);
            document.body.classList.remove('modal-open');
        };
    }, [abierto, alCerrar]);

    if (!abierto) {
        return null;
    }

    return (
        <>
            <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={idTitulo} onMouseDown={alCerrar}>
                <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${anchos[ancho]}`} onMouseDown={(e) => e.stopPropagation()}>
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 id={idTitulo} className="modal-title">
                                {titulo}
                            </h5>
                            <button type="button" className="btn-close" aria-label="Cerrar" onClick={alCerrar} />
                        </div>
                        <div className="modal-body">{children}</div>
                        {pie && <div className="modal-footer">{pie}</div>}
                    </div>
                </div>
            </div>
            <div className="modal-backdrop show" />
        </>
    );
}
