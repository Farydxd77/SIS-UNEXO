import type { ReactNode } from 'react';
import type { EstadoComercial, Transicion } from '../tipos';

interface Props {
    etiqueta: string;
    transiciones: Transicion[];
    /** Texto despues de "Actual: <strong>…</strong>" (el modulo agrega una explicacion). */
    complemento?: ReactNode;
    enviando: boolean;
    alCambiar: (destino: EstadoComercial) => void;
}

/** La tarjeta "Estado comercial" de programas/show y modulos/show. */
export function TarjetaEstadoComercial({ etiqueta, transiciones, complemento, enviando, alCambiar }: Props) {
    return (
        <div className="card shadow-sm mb-3">
            <div className="card-header bg-white fw-semibold">Estado comercial</div>
            <div className="card-body">
                <p className="small text-secondary">
                    Actual: <strong>{etiqueta}</strong>
                    {complemento}
                </p>
                {transiciones.length > 0 ? (
                    transiciones.map((destino) => (
                        <form
                            key={destino.valor}
                            className="d-inline"
                            onSubmit={(evento) => {
                                evento.preventDefault();
                                alCambiar(destino.valor);
                            }}
                        >
                            <button type="submit" className={`btn btn-sm btn-outline-${destino.color} mb-1`} disabled={enviando}>
                                Pasar a {destino.etiqueta}
                            </button>{' '}
                        </form>
                    ))
                ) : (
                    <span className="text-secondary small">No hay transiciones disponibles.</span>
                )}
            </div>
        </div>
    );
}
