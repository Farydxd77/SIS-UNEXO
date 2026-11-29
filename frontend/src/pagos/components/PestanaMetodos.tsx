import { useState } from 'react';
import { Alerta, Boton, Cargando, Tarjeta } from '@/components';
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

type Aviso = { tipo: 'exito' | 'peligro'; texto: string; clave: number };

export function PestanaMetodos({ metodos, cargando, error, recargar }: Props) {
    const [registrando, setRegistrando] = useState(false);
    const [aviso, setAviso] = useState<Aviso | null>(null);
    const [procesando, setProcesando] = useState<number | null>(null);

    const avisar = (tipo: Aviso['tipo'], texto: string) => setAviso({ tipo, texto, clave: Date.now() });

    const accion = async (metodo: MetodoPago, tarea: () => Promise<unknown>, exito: string) => {
        setProcesando(metodo.id);
        try {
            await tarea();
            avisar('exito', exito);
            recargar();
        } catch (e) {
            avisar('peligro', mensajeDeError(e));
        } finally {
            setProcesando(null);
        }
    };

    const eliminar = (metodo: MetodoPago) => {
        if (window.confirm(`¿Eliminar ${metodo.descripcion}? Tu historial de pagos se conserva.`)) {
            void accion(metodo, () => misPagosApi.eliminarMetodo(metodo.id), 'Método de pago eliminado.');
        }
    };

    return (
        <>
            {aviso && (
                <Alerta key={aviso.clave} tipo={aviso.tipo} cerrable>
                    {aviso.texto}
                </Alerta>
            )}
            {error && <Alerta tipo="peligro">{error}</Alerta>}

            <Tarjeta
                titulo="Mis métodos de pago"
                acciones={
                    <Boton tamano="sm" icono="bi-plus-lg" onClick={() => setRegistrando(true)}>
                        Registrar método
                    </Boton>
                }
            >
                {cargando && !metodos && <Cargando />}

                {metodos && metodos.length === 0 && (
                    <div className="text-center text-secondary py-4">
                        <i className="bi bi-credit-card fs-2 d-block mb-2" aria-hidden />
                        Aún no registraste ningún método de pago.
                    </div>
                )}

                {metodos && metodos.length > 0 && (
                    <div className="row g-3">
                        {metodos.map((metodo) => (
                            <div key={metodo.id} className="col-sm-6 col-xl-4">
                                <TarjetaMetodo
                                    metodo={metodo}
                                    acciones={
                                        <>
                                            {!metodo.predeterminado && (
                                                <button
                                                    type="button"
                                                    className="btn-accion exito"
                                                    title="Usar como predeterminado"
                                                    disabled={procesando !== null}
                                                    onClick={() => accion(metodo, () => misPagosApi.marcarPredeterminado(metodo.id), 'Método predeterminado actualizado.')}
                                                >
                                                    <i className="bi bi-star" aria-hidden />
                                                    <span className="visually-hidden">Predeterminar</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="btn-accion peligro"
                                                title="Eliminar"
                                                aria-label={`Eliminar ${metodo.descripcion}`}
                                                disabled={procesando !== null}
                                                onClick={() => eliminar(metodo)}
                                            >
                                                <i className="bi bi-trash" aria-hidden />
                                                <span className="visually-hidden">Eliminar</span>
                                            </button>
                                        </>
                                    }
                                />
                            </div>
                        ))}
                    </div>
                )}
            </Tarjeta>

            <ModalRegistrarMetodo
                abierto={registrando}
                alCerrar={() => setRegistrando(false)}
                alGuardar={(mensaje) => {
                    setRegistrando(false);
                    avisar('exito', mensaje);
                    recargar();
                }}
            />
        </>
    );
}
