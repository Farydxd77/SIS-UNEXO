import { useEffect, useRef, useState } from 'react';
import { ESCALA_MAXIMA, ESCALA_MINIMA, type ModoPreferido, type Tema } from '@/shared/context/PreferenciasContext';
import { usePreferencias } from '@/shared/hooks/usePreferencias';

const TEMAS: { valor: Tema; texto: string; icono: string }[] = [
    { valor: 'ninos', texto: 'Niños', icono: 'bi-balloon' },
    { valor: 'jovenes', texto: 'Jóvenes', icono: 'bi-headphones' },
    { valor: 'adultos', texto: 'Adultos', icono: 'bi-briefcase' },
];

const MODOS: { valor: ModoPreferido; texto: string; icono: string }[] = [
    { valor: 'claro', texto: 'Día', icono: 'bi-sun' },
    { valor: 'oscuro', texto: 'Noche', icono: 'bi-moon-stars' },
    { valor: 'auto', texto: 'Auto', icono: 'bi-clock' },
];

/**
 * Tema por segmento (Niños, Jóvenes, Adultos), modo día/noche y
 * accesibilidad (tamaño de letra y alto contraste) en un solo menú.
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

    return (
        <div ref={contenedor} className="position-relative">
            <button
                type="button"
                onClick={() => setAbierto((valor) => !valor)}
                aria-expanded={abierto}
                aria-haspopup="dialog"
                className="btn btn-outline-secondary btn-sm rounded-pill"
                title="Apariencia y accesibilidad"
            >
                <i className={`bi ${modoEfectivo === 'oscuro' ? 'bi-moon-stars' : 'bi-sun'}`} aria-hidden />
                <span className="d-none d-xl-inline ms-1">Apariencia</span>
                <span className="visually-hidden">Apariencia y accesibilidad</span>
            </button>

            {abierto && (
                <div role="dialog" aria-label="Apariencia y accesibilidad" className="panel-preferencias">
                    <fieldset className="mb-3">
                        <legend className="form-label fw-semibold fs-6">Tema</legend>
                        <div className="btn-group w-100" role="group">
                            {TEMAS.map((item) => (
                                <button key={item.valor} type="button" aria-pressed={tema === item.valor} className={`btn ${tema === item.valor ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => cambiar({ tema: item.valor })}>
                                    <i className={`bi ${item.icono} d-block`} aria-hidden />
                                    {item.texto}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset className="mb-3">
                        <legend className="form-label fw-semibold fs-6">Modo</legend>
                        <div className="btn-group w-100" role="group">
                            {MODOS.map((item) => (
                                <button key={item.valor} type="button" aria-pressed={modo === item.valor} className={`btn ${modo === item.valor ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => cambiar({ modo: item.valor })}>
                                    <i className={`bi ${item.icono} d-block`} aria-hidden />
                                    {item.texto}
                                </button>
                            ))}
                        </div>
                        {modo === 'auto' && <div className="form-text">Día de 07:00 a 19:00; noche el resto del tiempo.</div>}
                    </fieldset>

                    <fieldset className="mb-3">
                        <legend className="form-label fw-semibold fs-6">Tamaño de letra: {escalaFuente}%</legend>
                        <div className="d-flex align-items-center gap-2">
                            <button type="button" aria-label="Reducir letra" className="btn btn-outline-secondary btn-sm" onClick={() => cambiar({ escalaFuente: escalaFuente - 10 })} disabled={escalaFuente <= ESCALA_MINIMA}>
                                A−
                            </button>
                            <input
                                type="range"
                                className="form-range flex-grow-1"
                                min={ESCALA_MINIMA}
                                max={ESCALA_MAXIMA}
                                step={10}
                                value={escalaFuente}
                                onChange={(evento) => cambiar({ escalaFuente: Number(evento.target.value) })}
                                aria-label="Tamaño de letra"
                            />
                            <button type="button" aria-label="Aumentar letra" className="btn btn-outline-secondary btn-sm" onClick={() => cambiar({ escalaFuente: escalaFuente + 10 })} disabled={escalaFuente >= ESCALA_MAXIMA}>
                                A+
                            </button>
                        </div>
                    </fieldset>

                    <div className="form-check form-switch mb-3">
                        <input className="form-check-input" type="checkbox" role="switch" id="alto-contraste" checked={altoContraste} onChange={(evento) => cambiar({ altoContraste: evento.target.checked })} />
                        <label className="form-check-label fw-semibold" htmlFor="alto-contraste">
                            Alto contraste
                        </label>
                    </div>

                    <button type="button" onClick={restablecer} className="btn btn-link btn-sm p-0">
                        Restablecer valores
                    </button>
                </div>
            )}
        </div>
    );
}
