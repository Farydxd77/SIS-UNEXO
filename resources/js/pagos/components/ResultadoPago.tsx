import { formatearMoneda } from '@/lib/formato';
import type { Pago } from '../tipos';

/** Comprobante de la transaccion devuelto por la pasarela (aprobada o rechazada). */
export function ResultadoPago({ pago }: { pago: Pago }) {
    const aprobado = pago.estado === 'aprobado';

    return (
        <div
            role="status"
            aria-live="polite"
            className={`rounded-tema border-l-4 bg-superficie-2 p-4 ${aprobado ? 'border-exito' : 'border-peligro'}`}
        >
            <p className={`text-lg font-bold ${aprobado ? 'text-exito' : 'text-peligro'}`}>
                {aprobado ? '✓ Pago aprobado' : '✕ Pago rechazado'}
            </p>
            {!aprobado && pago.mensaje && <p className="text-texto">{pago.mensaje}</p>}
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div>
                    <dt className="inline text-texto-suave">Concepto: </dt>
                    <dd className="inline">{pago.concepto}</dd>
                </div>
                <div>
                    <dt className="inline text-texto-suave">Monto: </dt>
                    <dd className="inline font-semibold">{formatearMoneda(pago.monto)}</dd>
                </div>
                <div>
                    <dt className="inline text-texto-suave">Método: </dt>
                    <dd className="inline">{pago.metodo?.descripcion}</dd>
                </div>
                <div>
                    <dt className="inline text-texto-suave">Código: </dt>
                    <dd className="inline font-mono">{pago.codigo_transaccion}</dd>
                </div>
            </dl>
        </div>
    );
}
