import type { ReactNode } from 'react';
import { Insignia } from '@/components';
import { nombresMarca } from '../tarjetas';
import type { MetodoPago } from '../tipos';

const iconos: Record<MetodoPago['tipo'], string> = {
    tarjeta: 'bi-credit-card-2-front',
    qr_simple: 'bi-qr-code',
    transferencia: 'bi-bank',
};

/** Un metodo de pago como card: marca, •••• ultimos 4, titular y vencimiento (o QR / transferencia). */
export function TarjetaMetodo({ metodo, acciones }: { metodo: MetodoPago; acciones?: ReactNode }) {
    const esTarjeta = metodo.tipo === 'tarjeta';

    return (
        <article aria-label={metodo.descripcion} className="card h-100">
            <div className="card-body">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div className="min-w-0">
                        <div className="curso-categoria text-truncate">{metodo.alias || metodo.tipo_etiqueta}</div>
                        <div className="fw-semibold text-unexo fs-5">{esTarjeta && metodo.marca ? nombresMarca[metodo.marca] : metodo.tipo_etiqueta}</div>
                    </div>
                    <i className={`bi ${iconos[metodo.tipo]} fs-2 text-unexo`} aria-hidden />
                </div>

                {esTarjeta ? (
                    <>
                        <div className="font-monospace fs-5 mb-2" aria-label={`Terminada en ${metodo.ultimos_digitos}`}>
                            •••• •••• •••• {metodo.ultimos_digitos}
                        </div>
                        <div className="d-flex justify-content-between gap-2 small text-secondary">
                            <span className="text-truncate">{metodo.titular}</span>
                            <span className="text-nowrap">
                                Vence {String(metodo.mes_vencimiento).padStart(2, '0')}/{String(metodo.anio_vencimiento).slice(-2)}
                            </span>
                        </div>
                    </>
                ) : (
                    <p className="small text-secondary mb-0">Pago simulado: se aprueba al confirmar.</p>
                )}
            </div>

            <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
                {metodo.predeterminado ? (
                    <Insignia tono="primario">
                        <i className="bi bi-star-fill me-1" aria-hidden />
                        Predeterminado
                    </Insignia>
                ) : (
                    <span />
                )}
                {acciones && <div className="acciones">{acciones}</div>}
            </div>
        </article>
    );
}
