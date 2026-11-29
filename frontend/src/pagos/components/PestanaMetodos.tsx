import { useState } from 'react';
import { Alerta, Boton, Cargando, Modal, Tarjeta } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { misPagosApi } from '../api';
import type { MetodoPago } from '../tipos';
import { ModalRegistrarMetodo } from './ModalRegistrarMetodo';
import { TarjetaMetodo } from './TarjetaMetodo';

interface Props {
    metodos: MetodoPago[] | null;
    cargando: boolean;
    error: string | null;
    recargar: () => void;
}

export function PestanaMetodos({ metodos, cargando, error, recargar }: Props) {
    const [registrando, setRegistrando] = useState(false);
    const [aEliminar, setAEliminar] = useState<MetodoPago | null>(null);
    const [aviso, setAviso] = useState<{ tipo: 'exito' | 'peligro'; texto: string } | null>(null);
    const [procesando, setProcesando] = useState(false);

    const accion = async (tarea: () => Promise<unknown>, exito: string) => {
        setProcesando(true);
        try {
            await tarea();
            setAviso({ tipo: 'exito', texto: exito });
            recargar();
        } catch (e) {
            setAviso({ tipo: 'peligro', texto: mensajeDeError(e) });
        } finally {
            setProcesando(false);
        }
    };

    return (
        <Tarjeta
            titulo="Mis métodos de pago"
            acciones={<Boton onClick={() => setRegistrando(true)}>+ Registrar método</Boton>}
        >
            <div className="space-y-4">
                {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
                {error && <Alerta tipo="peligro">{error}</Alerta>}
                {cargando && !metodos && <Cargando />}

                {metodos && metodos.length === 0 && (
                    <p className="py-6 text-center text-texto-suave">Aún no registraste ningún método de pago.</p>
                )}

                {metodos && metodos.length > 0 && (
                    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {metodos.map((metodo) => (
                            <li key={metodo.id}>
                                <TarjetaMetodo
                                    metodo={metodo}
                                    acciones={
                                        <>
                                            {!metodo.predeterminado && (
                                                <Boton
                                                    variante="secundario"
                                                    className="px-3 py-1 text-sm"
                                                    disabled={procesando}
                                                    onClick={() => accion(() => misPagosApi.marcarPredeterminado(metodo.id), 'Método predeterminado actualizado.')}
                                                >
                                                    Predeterminar
                                                </Boton>
                                            )}
                                            <Boton
                                                variante="fantasma"
                                                className="px-3 py-1 text-sm text-peligro"
                                                aria-label={`Eliminar ${metodo.descripcion}`}
                                                onClick={() => setAEliminar(metodo)}
                                            >
                                                Eliminar
                                            </Boton>
                                        </>
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <ModalRegistrarMetodo
                abierto={registrando}
                alCerrar={() => setRegistrando(false)}
                alGuardar={(mensaje) => {
                    setRegistrando(false);
                    setAviso({ tipo: 'exito', texto: mensaje });
                    recargar();
                }}
            />

            <Modal
                abierto={aEliminar !== null}
                titulo="Eliminar método de pago"
                alCerrar={() => setAEliminar(null)}
                pie={
                    <>
                        <Boton variante="secundario" onClick={() => setAEliminar(null)}>
                            Cancelar
                        </Boton>
                        <Boton
                            variante="peligro"
                            cargando={procesando}
                            onClick={async () => {
                                const metodo = aEliminar;
                                if (metodo) {
                                    await accion(() => misPagosApi.eliminarMetodo(metodo.id), 'Método de pago eliminado.');
                                }
                                setAEliminar(null);
                            }}
                        >
                            Eliminar
                        </Boton>
                    </>
                }
            >
                <p>
                    ¿Eliminar <strong>{aEliminar?.descripcion}</strong>? Tu historial de pagos se conserva.
                </p>
            </Modal>
        </Tarjeta>
    );
}
