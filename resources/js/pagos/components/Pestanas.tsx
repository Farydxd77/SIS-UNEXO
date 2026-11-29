import { useId, useRef, type KeyboardEvent } from 'react';

interface Props<T extends string> {
    pestanas: { id: T; texto: string }[];
    activa: T;
    alCambiar: (id: T) => void;
    etiqueta: string;
}

/** Pestanas accesibles (role tablist, flechas izquierda/derecha). */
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
        <div role="tablist" aria-label={etiqueta} className="mb-5 flex gap-1 overflow-x-auto border-b border-borde">
            {pestanas.map((pestana, indice) => {
                const seleccionada = pestana.id === activa;
                return (
                    <button
                        key={pestana.id}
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
                        className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2 font-semibold transition ${
                            seleccionada ? 'border-primario text-primario' : 'border-transparent text-texto-suave hover:text-texto'
                        }`}
                    >
                        {pestana.texto}
                    </button>
                );
            })}
        </div>
    );
}
