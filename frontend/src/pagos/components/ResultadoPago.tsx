import { formatearMoneda } from '@/lib/formato';
import type { Pago } from '../tipos';

/** Comprobante de la transaccion devuelto por la pasarela (aprobada o rechazada). */
export function ResultadoPago({ pago }: { pago: Pago }) {
    const aprobado = pago.estado === 'aprobado';

    return (
        <div role="status" aria-live="polite" className={`alert ${aprobado ? 'alert-success' : 'alert-danger'}`}>
            <div className="fw-semibold mb-1">
                <i className={`bi ${aprobado ? 'bi-check-circle' : 'bi-x-circle'} me-2`} aria-hidden />
                {aprobado ? 'Pago aprobado' : 'Pago rechazado'}
            </div>
            {!aprobado && pago.mensaje && <div className="mb-2">{pago.mensaje}</div>}
            <dl className="row small mb-0">
                <dt className="col-sm-3 fw-normal">Concepto</dt>
                <dd className="col-sm-9 mb-1">{pago.concepto}</dd>
                <dt className="col-sm-3 fw-normal">Monto</dt>
                <dd className="col-sm-9 mb-1 fw-semibold">{formatearMoneda(pago.monto)}</dd>
                <dt className="col-sm-3 fw-normal">Método</dt>
                <dd className="col-sm-9 mb-1">{pago.metodo?.descripcion ?? '--'}</dd>
                <dt className="col-sm-3 fw-normal">Código</dt>
                <dd className="col-sm-9 mb-0 font-monospace">{pago.codigo_transaccion}</dd>
            </dl>
        </div>
    );
}
