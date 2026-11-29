import type { ReactNode } from 'react';

type Tono = 'primario' | 'exito' | 'peligro' | 'aviso' | 'acento';

const tonos: Record<Tono, string> = {
    primario: 'border-t-primario',
    exito: 'border-t-exito',
    peligro: 'border-t-peligro',
    aviso: 'border-t-aviso',
    acento: 'border-t-acento',
};

/** Indicador clave: un numero grande con su etiqueta (no necesita grafico). */
export function TarjetaKpi({ etiqueta, valor, detalle, icono, tono = 'primario' }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode; icono?: string; tono?: Tono }) {
    return (
        <div className={`rounded-tema border border-borde border-t-4 bg-superficie p-4 shadow-sm ${tonos[tono]}`}>
            <p className="flex items-center gap-2 text-sm font-semibold text-texto-suave">
                {icono && <span aria-hidden>{icono}</span>}
                {etiqueta}
            </p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-texto">{valor}</p>
            {detalle && <p className="mt-1 text-xs text-texto-suave">{detalle}</p>}
        </div>
    );
}

/** Medidor de porcentaje (p. ej. ocupacion de cupos). */
export function Medidor({ etiqueta, porcentaje, detalle }: { etiqueta: string; porcentaje: number; detalle?: string }) {
    const acotado = Math.min(100, Math.max(0, porcentaje));

    return (
        <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-texto">{etiqueta}</span>
                <span className="text-2xl font-extrabold tabular-nums text-texto">{acotado.toLocaleString('es-BO')} %</span>
            </div>
            <div
                role="progressbar"
                aria-label={etiqueta}
                aria-valuenow={acotado}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${acotado} %${detalle ? `, ${detalle}` : ''}`}
                className="h-3 overflow-hidden rounded-full bg-superficie-2"
            >
                <div className="h-full rounded-full bg-primario" style={{ width: `${acotado}%` }} />
            </div>
            {detalle && <p className="mt-1 text-xs text-texto-suave">{detalle}</p>}
        </div>
    );
}
