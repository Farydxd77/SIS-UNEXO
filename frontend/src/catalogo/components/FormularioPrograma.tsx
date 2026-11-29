import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, validar, type Errores } from '@/lib/validacion';
import { programasApi } from '../api';
import type { DatosPrograma, Programa } from '../tipos';
import { esquemaPrograma, normalizarMonto } from '../validacion';
import { AreaTexto } from './AreaTexto';

interface Props {
    abierto: boolean;
    /** Sin programa se crea uno nuevo. */
    programa?: Programa | null;
    alCerrar: () => void;
    alGuardar: (programa: Programa, mensaje: string) => void;
}

const vacio: DatosPrograma = { codigo: '', nombre: '', descripcion: '', precio_contado: '' };

function desdePrograma(programa?: Programa | null): DatosPrograma {
    if (!programa) {
        return vacio;
    }

    return {
        codigo: programa.codigo,
        nombre: programa.nombre,
        descripcion: programa.descripcion ?? '',
        precio_contado: programa.precio_contado === null ? '' : String(programa.precio_contado),
    };
}

/** Crear o editar los datos de un programa (los modulos se arman en su detalle). */
export function FormularioPrograma({ abierto, programa, alCerrar, alGuardar }: Props) {
    const [datos, setDatos] = useState<DatosPrograma>(vacio);
    const [errores, setErrores] = useState<Errores<DatosPrograma>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (abierto) {
            setDatos(desdePrograma(programa));
            setErrores({});
            setErrorGeneral(null);
        }
    }, [abierto, programa]);

    const cambiar = (campo: keyof DatosPrograma, valor: string) => setDatos((actual) => ({ ...actual, [campo]: valor }));

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(datos, esquemaPrograma());
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const enviar = { ...datos, precio_contado: normalizarMonto(datos.precio_contado) };
            const respuesta = programa ? await programasApi.actualizar(programa.id, enviar) : await programasApi.crear(enviar);
            alGuardar(respuesta.data, respuesta.message);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(error));
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Modal
            abierto={abierto}
            titulo={programa ? `Editar ${programa.codigo}` : 'Nuevo programa'}
            alCerrar={alCerrar}
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={alCerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="formulario-programa" cargando={enviando}>
                        {programa ? 'Guardar cambios' : 'Crear programa'}
                    </Boton>
                </>
            }
        >
            <form id="formulario-programa" onSubmit={alEnviar} noValidate className="space-y-4">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                {!programa && <p className="text-sm text-texto-suave">El programa nace en borrador. Después podrás agregarle sus módulos en orden.</p>}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo
                        etiqueta="Código"
                        required
                        maxLength={50}
                        value={datos.codigo}
                        error={errores.codigo}
                        onChange={(e) => cambiar('codigo', e.target.value.toUpperCase())}
                    />
                    <Campo
                        etiqueta="Precio al contado (Bs)"
                        required
                        inputMode="decimal"
                        value={datos.precio_contado}
                        error={errores.precio_contado}
                        onChange={(e) => cambiar('precio_contado', e.target.value)}
                    />
                </div>
                <Campo etiqueta="Nombre" required maxLength={255} value={datos.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
                <AreaTexto etiqueta="Descripción" value={datos.descripcion} error={errores.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} />
            </form>
        </Modal>
    );
}
