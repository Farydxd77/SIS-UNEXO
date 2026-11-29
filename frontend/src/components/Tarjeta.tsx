import type { ReactNode } from 'react';

interface Props {
    titulo?: ReactNode;
    acciones?: ReactNode;
    className?: string;
    /** Sin padding interno (para tablas o listas dentro de la tarjeta). */
    sinRelleno?: boolean;
    children: ReactNode;
}

/** Tarjeta de Bootstrap (card), con encabezado opcional. */
export function Tarjeta({ titulo, acciones, className = '', sinRelleno = false, children }: Props) {
    return (
        <div className={`card ${className}`}>
            {(titulo || acciones) && (
                <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
                    {titulo && <h5 className="mb-0">{titulo}</h5>}
                    {acciones}
                </div>
            )}
            {sinRelleno ? children : <div className="card-body">{children}</div>}
        </div>
    );
}
