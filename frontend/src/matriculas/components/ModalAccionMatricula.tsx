import { useEffect, useState } from 'react';
import { Alerta, Boton, Campo, Cargando, Modal, Selector } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { formatearFecha } from '@/lib/formato';
import { matriculasApi, mensajeDelServidor } from '@/matriculas/api';
import type { AccionMatricula, GrupoAlternativo, MatriculaGestion } from '@/matriculas/tipos';

interface Props {
    accion: AccionMatricula | null;
    matricula: MatriculaGestion | null;
    alCerrar: () => void;
    alCompletar: (mensaje: string) => void;
}

const TEXTOS: Record<AccionMatricula, { titulo: string; boton: string; descripcion: string }> = {
    activar: {
        titulo: 'Activar matrícula',
        boton: 'Activar',
        descripcion: 'Confirma el pago: desde ahora el estudiante verá el enlace de Meet.',
    },
    anular: {
        titulo: 'Anular matrícula',
        boton: 'Anular',
        descripcion: 'La matrícula nunca se concretó. Se conserva el registro, pero deja de contar para el cupo.',
    },
    retirar: {
        titulo: 'Retirar estudiante',
        boton: 'Retirar',
        descripcion: 'El estudiante abandona después de empezar. El retiro exige un motivo.',
    },
    reubicar: {
        titulo: 'Reubicar estudiante',
        boton: 'Reubicar',
        descripcion: 'Su grupo se canceló: se le crea una matrícula nueva en otro grupo del mismo módulo.',
    },
};

/** Confirmacion de un cambio de estado de la matricula (con motivo o grupo destino si hace falta). */
export function ModalAccionMatricula({ accion, matricula, alCerrar, alCompletar }: Props) {
    const [motivo, setMotivo] = useState('');
    const [grupoDestino, setGrupoDestino] = useState('');
    const [alternativas, setAlternativas] = useState<GrupoAlternativo[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorCampo, setErrorCampo] = useState<string | undefined>();
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setMotivo('');
        setGrupoDestino('');
        setAlternativas(null);
        setError(null);
        setErrorCampo(undefined);

        if (accion === 'reubicar' && matricula) {
            matriculasApi
                .alternativas(matricula.id)
                .then(setAlternativas)
                .catch((e) => setError(mensajeDelServidor(e)));
        }
    }, [accion, matricula]);

    if (!accion || !matricula) {
        return null;
    }

    const textos = TEXTOS[accion];

    const confirmar = async () => {
        setError(null);
        setErrorCampo(undefined);

        if (accion === 'retirar') {
            if (motivo.trim() === '') {
                setErrorCampo('El retiro exige un motivo.');
                return;
            }
            if (motivo.trim().length < 5) {
                setErrorCampo('Describe el motivo del retiro con un poco más de detalle.');
                return;
            }
        }
        if (accion === 'reubicar' && grupoDestino === '') {
            setErrorCampo('Elige el grupo destino.');
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await {
                activar: () => matriculasApi.activar(matricula.id),
                anular: () => matriculasApi.anular(matricula.id),
                retirar: () => matriculasApi.retirar(matricula.id, motivo.trim()),
                reubicar: () => matriculasApi.reubicar(matricula.id, Number(grupoDestino)),
            }[accion]();
            alCompletar(respuesta.message);
        } catch (e) {
            const campos = erroresDeCampo(e);
            const deCampo = campos.motivo_retiro ?? campos.grupo_id;
            if (deCampo) {
                setErrorCampo(deCampo);
            } else {
                setError(mensajeDelServidor(e));
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Modal
            abierto
            titulo={textos.titulo}
            alCerrar={alCerrar}
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={alCerrar}>
                        Cancelar
                    </Boton>
                    <Boton
                        type="button"
                        variante={accion === 'anular' || accion === 'retirar' ? 'peligro' : 'primario'}
                        cargando={enviando}
                        disabled={accion === 'reubicar' && alternativas?.length === 0}
                        onClick={confirmar}
                    >
                        {textos.boton}
                    </Boton>
                </>
            }
        >
            <div className="space-y-4">
                <p>
                    <strong>{matricula.estudiante.nombre_completo}</strong> en <strong>{matricula.grupo.nombre}</strong>
                </p>
                <p className="text-texto-suave">{textos.descripcion}</p>

                {error && <Alerta tipo="peligro">{error}</Alerta>}

                {accion === 'retirar' && (
                    <Campo etiqueta="Motivo del retiro" required maxLength={1000} value={motivo} error={errorCampo} onChange={(e) => setMotivo(e.target.value)} autoFocus />
                )}

                {accion === 'reubicar' && alternativas === null && !error && <Cargando texto="Buscando grupos del mismo módulo…" />}
                {accion === 'reubicar' && alternativas?.length === 0 && <Alerta tipo="aviso">No hay otro grupo del mismo módulo con inscripciones abiertas.</Alerta>}
                {accion === 'reubicar' && alternativas && alternativas.length > 0 && (
                    <Selector
                        etiqueta="Grupo destino"
                        required
                        vacio="Elige el grupo"
                        value={grupoDestino}
                        error={errorCampo}
                        onChange={(e) => setGrupoDestino(e.target.value)}
                        opciones={alternativas.map((g) => ({
                            valor: g.id,
                            texto: `${g.nombre} · inicia ${formatearFecha(g.fecha_inicio)}${g.cupos_disponibles !== null ? ` · ${g.cupos_disponibles} cupos` : ''}`,
                        }))}
                    />
                )}
            </div>
        </Modal>
    );
}
