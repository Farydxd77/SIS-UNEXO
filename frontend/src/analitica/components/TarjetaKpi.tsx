import type { CSSProperties, ReactNode } from 'react';

type Tono = 'primario' | 'exito' | 'peligro' | 'aviso' | 'acento';

/**
 * Fondo de la cifra segun el tono, con los mismos degradados que
 * .tarjeta-cifra usa en el panel del administrador (public/css/unexo.css).
 */
const fondos: Record<Tono, string> = {
    primario: 'linear-gradient(135deg, var(--navy), var(--navy-3))',
    exito: 'linear-gradient(135deg, var(--turquesa-texto), var(--turquesa))',
    peligro: 'linear-gradient(135deg, var(--rojo-3), var(--rojo))',
    aviso: 'linear-gradient(135deg, var(--navy-3), var(--turquesa-texto))',
    acento: 'linear-gradient(135deg, var(--azul-2), var(--azul))',
};

/**
 * Indicador clave como las cifras del panel original (.tarjeta-cifra):
 * etiqueta en versalitas, icono de Bootstrap Icons, numero grande y detalle.
 * `icono` es una clase de Bootstrap Icons (p. ej. "bi-people").
 */
export function TarjetaKpi({ etiqueta, valor, detalle, icono, tono = 'primario' }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode; icono?: string; tono?: Tono }) {
    const estilo: CSSProperties = { background: fondos[tono] };

    return (
        <div className="tarjeta-cifra" style={estilo}>
            <div className="d-flex justify-content-between align-items-start gap-2">
                <span className="etiqueta">{etiqueta}</span>
                {icono?.startsWith('bi-') && <i className={`bi ${icono}`} aria-hidden />}
            </div>
            <div className="numero">{valor}</div>
            {detalle && <div className="detalle">{detalle}</div>}
        </div>
    );
}

/** Medidor de porcentaje (p. ej. ocupacion de cupos) con la barra de progreso de Bootstrap. */
export function Medidor({ etiqueta, porcentaje, detalle }: { etiqueta: string; porcentaje: number; detalle?: string }) {
    const acotado = Math.min(100, Math.max(0, porcentaje));

    return (
        <div>
            <div className="d-flex justify-content-between align-items-baseline gap-2 mb-2">
                <span className="fw-semibold">{etiqueta}</span>
                <span className="fs-4 fw-bold">{acotado.toLocaleString('es-BO')} %</span>
            </div>
            <div
                className="progress"
                role="progressbar"
                aria-label={etiqueta}
                aria-valuenow={acotado}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${acotado} %${detalle ? `, ${detalle}` : ''}`}
            >
                <div className="progress-bar" style={{ width: `${acotado}%` }} />
            </div>
            {detalle && <div className="small text-secondary mt-2">{detalle}</div>}
        </div>
    );
}
