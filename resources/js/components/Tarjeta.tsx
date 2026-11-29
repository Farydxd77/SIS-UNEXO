import type { ReactNode } from 'react';

interface Props {
    titulo?: ReactNode;
    acciones?: ReactNode;
    className?: string;
    children: ReactNode;
}

export function Tarjeta({ titulo, acciones, className = '', children }: Props) {
    return (
        <section className={`rounded-tema border border-borde bg-superficie p-5 shadow-sm ${className}`}>
            {(titulo || acciones) && (
                <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    {titulo && <h2 className="text-lg font-bold text-texto">{titulo}</h2>}
                    {acciones}
                </header>
            )}
            {children}
        </section>
    );
}
