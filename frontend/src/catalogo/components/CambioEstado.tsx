import { useState } from 'react';
import { Alerta, Boton } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import type { EstadoComercial, Transicion } from '../tipos';
import { InsigniaEstado } from './InsigniaEstado';

interface Props {
    estado: EstadoComercial;
    etiqueta: string;
    transiciones: Transicion[];
    /** Llama a la API y devuelve el mensaje de exito. */
    alCambiar: (destino: EstadoComercial) => Promise<string>;
}

const verbos: Record<EstadoComercial, string> = {
    abierto: 'Abrir',
    cerrado: 'Cerrar',
    borrador: 'Volver a borrador',
};

/**
 * Estado actual y botones de las transiciones permitidas
 * (borrador -> abierto <-> cerrado). Las reglas las aplica el servidor.
 */
export function CambioEstado({ estado, etiqueta, transiciones, alCambiar }: Props) {
    const [enCurso, setEnCurso] = useState<EstadoComercial | null>(null);
    const [aviso, setAviso] = useState<{ tipo: 'exito' | 'peligro'; texto: string } | null>(null);

    const cambiar = async (destino: EstadoComercial) => {
        setEnCurso(destino);
        setAviso(null);
        try {
            setAviso({ tipo: 'exito', texto: await alCambiar(destino) });
        } catch (error) {
            setAviso({ tipo: 'peligro', texto: erroresDeCampo(error).estado_comercial ?? mensajeDeError(error) });
        } finally {
            setEnCurso(null);
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-texto-suave">Estado:</span>
                <InsigniaEstado estado={estado} etiqueta={etiqueta} />
                {transiciones.map((transicion) => (
                    <Boton
                        key={transicion.valor}
                        type="button"
                        variante={transicion.valor === 'abierto' ? 'primario' : 'secundario'}
                        cargando={enCurso === transicion.valor}
                        disabled={enCurso !== null}
                        onClick={() => cambiar(transicion.valor)}
                        className="px-3 py-1 text-sm"
                    >
                        {verbos[transicion.valor]}
                    </Boton>
                ))}
            </div>
            {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
        </div>
    );
}
