import { useState } from 'react';
import { Boton, Modal } from '@/components';
import type { Transicion } from '@/cohortes/tipos';
import { mensajeDeError } from '@/lib/errores';

interface Props<E extends string> {
    nombre: string;
    transiciones: Transicion<E>[];
    cambiar: (estado: E) => Promise<string>;
    alTerminar: (mensaje: string, tipo: 'exito' | 'peligro') => void;
}

/**
 * Botones con los estados a los que se puede pasar. Cancelar pide
 * confirmacion porque anula las matriculas vigentes (RN 3.11).
 */
export function CambioDeEstado<E extends string>({ nombre, transiciones, cambiar, alTerminar }: Props<E>) {
    const [confirmar, setConfirmar] = useState<Transicion<E> | null>(null);
    const [enviando, setEnviando] = useState(false);

    if (transiciones.length === 0) {
        return null;
    }

    const ejecutar = async (transicion: Transicion<E>) => {
        setEnviando(true);
        try {
            alTerminar(await cambiar(transicion.valor), 'exito');
        } catch (error) {
            alTerminar(mensajeDeError(error), 'peligro');
        } finally {
            setEnviando(false);
            setConfirmar(null);
        }
    };

    return (
        <div className="flex flex-wrap gap-2">
            {transiciones.map((transicion) => (
                <Boton
                    key={transicion.valor}
                    type="button"
                    variante={transicion.valor === 'cancelado' ? 'peligro' : 'secundario'}
                    cargando={enviando && confirmar === null}
                    onClick={() => (transicion.valor === 'cancelado' ? setConfirmar(transicion) : ejecutar(transicion))}
                >
                    Pasar a {transicion.etiqueta.toLowerCase()}
                </Boton>
            ))}

            <Modal
                abierto={confirmar !== null}
                titulo="Confirmar cancelación"
                alCerrar={() => setConfirmar(null)}
                pie={
                    <>
                        <Boton type="button" variante="secundario" onClick={() => setConfirmar(null)}>
                            Volver
                        </Boton>
                        <Boton type="button" variante="peligro" cargando={enviando} onClick={() => confirmar && ejecutar(confirmar)}>
                            Sí, cancelar
                        </Boton>
                    </>
                }
            >
                <p>
                    ¿Seguro que quieres cancelar <strong>{nombre}</strong>? Las matrículas vigentes pasarán a anuladas. Esta acción no se puede deshacer.
                </p>
            </Modal>
        </div>
    );
}
