import { useState, type FormEvent } from 'react';
import { erroresDeCampo } from '@/lib/errores';
import { matriculasApi, mensajeDelServidor } from '@/matriculas/api';
import type { AccionMatricula, RespuestaAccion } from '@/matriculas/tipos';
import type { EstadoFlash } from '@/shared/components/MensajesFlash';

interface Props {
    matriculaId: number;
    acciones: Record<AccionMatricula, boolean>;
    /** RN 4.12: grupos del mismo modulo donde reubicar (solo en el detalle del grupo cancelado). */
    alternativas?: { id: number; nombre: string }[];
    alTerminar: (flash: EstadoFlash) => void;
}

/** Botones de cambio de estado de una matricula (solo admin), como matriculas/acciones. */
export function AccionesMatricula({ matriculaId, acciones, alternativas = [], alTerminar }: Props) {
    const [motivo, setMotivo] = useState('');
    const [destino, setDestino] = useState(alternativas[0] ? String(alternativas[0].id) : '');
    const [enviando, setEnviando] = useState(false);

    const ejecutar = async (accion: () => Promise<RespuestaAccion>) => {
        setEnviando(true);
        try {
            const { message } = await accion();
            alTerminar({ exito: message });
        } catch (error) {
            const campos = Object.values(erroresDeCampo(error));
            alTerminar({ error: campos[0] ?? mensajeDelServidor(error) });
        } finally {
            setEnviando(false);
        }
    };

    const alRetirar = (evento: FormEvent) => {
        evento.preventDefault();
        void ejecutar(() => matriculasApi.retirar(matriculaId, motivo.trim()));
    };

    const alReubicar = (evento: FormEvent) => {
        evento.preventDefault();
        void ejecutar(() => matriculasApi.reubicar(matriculaId, Number(destino)));
    };

    return (
        <div className="d-flex flex-wrap gap-1 justify-content-end">
            {acciones.activar && (
                <button type="button" className="btn btn-sm btn-outline-success" title="Pago confirmado" disabled={enviando} onClick={() => void ejecutar(() => matriculasApi.activar(matriculaId))}>
                    Activar
                </button>
            )}

            {acciones.anular && (
                <button type="button" className="btn btn-sm btn-outline-danger" disabled={enviando} onClick={() => void ejecutar(() => matriculasApi.anular(matriculaId))}>
                    Anular
                </button>
            )}

            {acciones.retirar && (
                /* RN 4.9: el retiro exige un motivo. */
                <form onSubmit={alRetirar} className="d-flex gap-1">
                    <input
                        type="text"
                        name="motivo_retiro"
                        className="form-control form-control-sm"
                        placeholder="Motivo del retiro"
                        required
                        minLength={5}
                        maxLength={1000}
                        style={{ maxWidth: '11rem' }}
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                    />
                    <button type="submit" className="btn btn-sm btn-outline-secondary" disabled={enviando}>
                        Retirar
                    </button>
                </form>
            )}

            {/* RN 4.12: reubicar al alumno de un grupo cancelado. */}
            {acciones.reubicar && alternativas.length > 0 && (
                <form onSubmit={alReubicar} className="d-flex gap-1">
                    <select name="grupo_id" className="form-select form-select-sm" required style={{ maxWidth: '11rem' }} value={destino} onChange={(e) => setDestino(e.target.value)}>
                        {alternativas.map((alternativa) => (
                            <option key={alternativa.id} value={alternativa.id}>
                                {alternativa.nombre}
                            </option>
                        ))}
                    </select>
                    <button type="submit" className="btn btn-sm btn-outline-primary" disabled={enviando}>
                        Reubicar
                    </button>
                </form>
            )}
        </div>
    );
}
