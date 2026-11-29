import { useId, useRef, type KeyboardEvent } from 'react';

interface Props<T extends string> {
    pestanas: { id: T; texto: string; icono?: string }[];
    activa: T;
    alCambiar: (id: T) => void;
    etiqueta: string;
}

/** Pestanas de Bootstrap (nav-pills) accesibles: role tablist y flechas izquierda/derecha. */
export function Pestanas<T extends string>({ pestanas, activa, alCambiar, etiqueta }: Props<T>) {
    const base = useId();
    const botones = useRef<(HTMLButtonElement | null)[]>([]);

    const alTeclear = (evento: KeyboardEvent, indice: number) => {
        const paso = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0;
        if (paso === 0) {
            return;
        }
        evento.preventDefault();
        const siguiente = (indice + paso + pestanas.length) % pestanas.length;
        alCambiar(pestanas[siguiente].id);
        botones.current[siguiente]?.focus();
    };

    return (
        <ul role="tablist" aria-label={etiqueta} className="nav nav-pills mb-4 gap-1">
            {pestanas.map((pestana, indice) => {
                const seleccionada = pestana.id === activa;
                return (
                    <li key={pestana.id} className="nav-item" role="presentation">
                        <button
                            ref={(el) => {
                                botones.current[indice] = el;
                            }}
                            type="button"
                            role="tab"
                            id={`${base}-${pestana.id}`}
                            aria-selected={seleccionada}
                            tabIndex={seleccionada ? 0 : -1}
                            onClick={() => alCambiar(pestana.id)}
                            onKeyDown={(e) => alTeclear(e, indice)}
                            className={`nav-link ${seleccionada ? 'active' : ''}`}
                        >
                            {pestana.icono && <i className={`bi ${pestana.icono} me-1`} aria-hidden />}
                            {pestana.texto}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
