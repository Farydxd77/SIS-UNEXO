import type { ReactNode } from 'react';
import { Insignia } from '@/components';
import { nombresMarca } from '../tarjetas';
import type { MetodoPago } from '../tipos';

const iconos: Record<MetodoPago['tipo'], string> = {
    tarjeta: '💳',
    qr_simple: '🔳',
    transferencia: '🏦',
};

/** Representacion visual de un metodo de pago (tarjeta con •••• 1234, QR o transferencia). */
export function TarjetaMetodo({ metodo, acciones }: { metodo: MetodoPago; acciones?: ReactNode }) {
    const esTarjeta = metodo.tipo === 'tarjeta';

    return (
        <article
            aria-label={metodo.descripcion}
            className="flex flex-col justify-between gap-4 rounded-tema border border-borde bg-superficie-2 p-5 shadow-sm"
        >
            <div className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-sm text-texto-suave">{metodo.alias}</p>
                    <p className="text-lg font-bold text-texto">
                        {esTarjeta && metodo.marca ? nombresMarca[metodo.marca] : metodo.tipo_etiqueta}
                    </p>
                </div>
                <span aria-hidden className="text-3xl">
                    {iconos[metodo.tipo]}
                </span>
            </div>

            {esTarjeta ? (
                <div>
                    <p className="font-mono text-xl tracking-widest text-texto" aria-label={`Terminada en ${metodo.ultimos_digitos}`}>
                        •••• •••• •••• {metodo.ultimos_digitos}
                    </p>
                    <div className="mt-2 flex justify-between text-sm text-texto-suave">
                        <span className="truncate">{metodo.titular}</span>
                        <span>
                            Vence {String(metodo.mes_vencimiento).padStart(2, '0')}/{String(metodo.anio_vencimiento).slice(-2)}
                        </span>
                    </div>
                </div>
            ) : (
                <p className="text-sm text-texto-suave">Pago simulado: se aprueba al confirmar.</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
                {metodo.predeterminado ? <Insignia tono="primario">Predeterminado</Insignia> : <span />}
                {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
            </div>
        </article>
    );
}
