import { useEffect, useRef, useState } from 'react';
import { ESCALA_MAXIMA, ESCALA_MINIMA, type ModoPreferido, type Tema } from '@/shared/context/PreferenciasContext';
import { usePreferencias } from '@/shared/hooks/usePreferencias';

const TEMAS: { valor: Tema; texto: string; icono: string }[] = [
    { valor: 'ninos', texto: 'Niños', icono: '🧸' },
    { valor: 'jovenes', texto: 'Jóvenes', icono: '🎧' },
    { valor: 'adultos', texto: 'Adultos', icono: '💼' },
];

const MODOS: { valor: ModoPreferido; texto: string; icono: string }[] = [
    { valor: 'claro', texto: 'Día', icono: '☀️' },
    { valor: 'oscuro', texto: 'Noche', icono: '🌙' },
    { valor: 'auto', texto: 'Automático', icono: '🕒' },
];

/**
 * Tema por segmento, modo dia/noche y herramientas de accesibilidad
 * (tamaño de letra y alto contraste) en un solo panel del header.
 */
export function PanelPreferencias() {
    const { tema, modo, modoEfectivo, altoContraste, escalaFuente, cambiar, restablecer } = usePreferencias();
    const [abierto, setAbierto] = useState(false);
    const contenedor = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!abierto) {
            return;
        }

        const alHacerClicFuera = (evento: MouseEvent) => {
            if (!contenedor.current?.contains(evento.target as Node)) {
                setAbierto(false);
            }
        };
        const alPresionarEscape = (evento: KeyboardEvent) => evento.key === 'Escape' && setAbierto(false);

        document.addEventListener('mousedown', alHacerClicFuera);
        document.addEventListener('keydown', alPresionarEscape);
        return () => {
            document.removeEventListener('mousedown', alHacerClicFuera);
            document.removeEventListener('keydown', alPresionarEscape);
        };
    }, [abierto]);

    const opcion = (activa: boolean) =>
        `flex flex-1 flex-col items-center gap-1 rounded-tema border px-2 py-2 text-sm ${
            activa ? 'border-primario bg-primario text-primario-texto' : 'border-borde bg-superficie-2 text-texto'
        }`;

    return (
        <div ref={contenedor} className="relative">
            <button
                type="button"
                onClick={() => setAbierto((valor) => !valor)}
                aria-expanded={abierto}
                aria-haspopup="dialog"
                aria-label="Apariencia y accesibilidad"
                className="rounded-tema border border-borde bg-superficie-2 px-3 py-2 text-texto hover:bg-borde/60"
            >
                {modoEfectivo === 'oscuro' ? '🌙' : '☀️'} <span className="hidden sm:inline">Apariencia</span>
            </button>

            {abierto && (
                <div
                    role="dialog"
                    aria-label="Apariencia y accesibilidad"
                    className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] space-y-4 rounded-tema border border-borde bg-superficie p-4 shadow-xl"
                >
                    <fieldset>
                        <legend className="mb-2 text-sm font-bold">Tema</legend>
                        <div className="flex gap-2">
                            {TEMAS.map((item) => (
                                <button key={item.valor} type="button" aria-pressed={tema === item.valor} className={opcion(tema === item.valor)} onClick={() => cambiar({ tema: item.valor })}>
                                    <span aria-hidden>{item.icono}</span>
                                    {item.texto}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend className="mb-2 text-sm font-bold">Modo</legend>
                        <div className="flex gap-2">
                            {MODOS.map((item) => (
                                <button key={item.valor} type="button" aria-pressed={modo === item.valor} className={opcion(modo === item.valor)} onClick={() => cambiar({ modo: item.valor })}>
                                    <span aria-hidden>{item.icono}</span>
                                    {item.texto}
                                </button>
                            ))}
                        </div>
                        {modo === 'auto' && (
                            <p className="mt-2 text-xs text-texto-suave">Día de 07:00 a 19:00; noche el resto del tiempo.</p>
                        )}
                    </fieldset>

                    <fieldset>
                        <legend className="mb-2 text-sm font-bold">Tamaño de letra: {escalaFuente}%</legend>
                        <div className="flex items-center gap-2">
                            <button type="button" aria-label="Reducir letra" className="rounded-tema border border-borde px-3 py-1" onClick={() => cambiar({ escalaFuente: escalaFuente - 10 })} disabled={escalaFuente <= ESCALA_MINIMA}>
                                A−
                            </button>
                            <input
                                type="range"
                                min={ESCALA_MINIMA}
                                max={ESCALA_MAXIMA}
                                step={10}
                                value={escalaFuente}
                                onChange={(evento) => cambiar({ escalaFuente: Number(evento.target.value) })}
                                aria-label="Tamaño de letra"
                                className="flex-1 accent-(--primario)"
                            />
                            <button type="button" aria-label="Aumentar letra" className="rounded-tema border border-borde px-3 py-1" onClick={() => cambiar({ escalaFuente: escalaFuente + 10 })} disabled={escalaFuente >= ESCALA_MAXIMA}>
                                A+
                            </button>
                        </div>
                    </fieldset>

                    <label className="flex items-center justify-between gap-2 text-sm font-bold">
                        Alto contraste
                        <input type="checkbox" role="switch" checked={altoContraste} onChange={(evento) => cambiar({ altoContraste: evento.target.checked })} className="size-5 accent-(--primario)" />
                    </label>

                    <button type="button" onClick={restablecer} className="w-full text-sm text-texto-suave underline">
                        Restablecer valores
                    </button>
                </div>
            )}
        </div>
    );
}
