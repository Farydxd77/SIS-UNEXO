import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, validar, type Errores } from '@/lib/validacion';
import { modulosApi } from '../api';
import type { DatosModulo, Modulo } from '../tipos';
import { esquemaModulo, normalizarMonto } from '../validacion';
import { AreaTexto } from './AreaTexto';

interface Props {
    abierto: boolean;
    /** Sin modulo se crea uno nuevo. */
    modulo?: Modulo | null;
    alCerrar: () => void;
    alGuardar: (modulo: Modulo, mensaje: string) => void;
}

const vacio: DatosModulo = {
    codigo: '',
    nombre: '',
    descripcion: '',
    requisitos: '',
    temario: '',
    horas: '',
    precio: '',
    se_oferta_por_separado: false,
};

function desdeModulo(modulo?: Modulo | null): DatosModulo {
    if (!modulo) {
        return vacio;
    }

    return {
        codigo: modulo.codigo,
        nombre: modulo.nombre,
        descripcion: modulo.descripcion ?? '',
        requisitos: modulo.requisitos ?? '',
        temario: modulo.temario ?? '',
        horas: String(modulo.horas ?? ''),
        precio: modulo.precio === null ? '' : String(modulo.precio),
        se_oferta_por_separado: modulo.se_oferta_por_separado,
    };
}

/** Crear o editar un modulo del catalogo. */
export function FormularioModulo({ abierto, modulo, alCerrar, alGuardar }: Props) {
    const [datos, setDatos] = useState<DatosModulo>(vacio);
    const [errores, setErrores] = useState<Errores<DatosModulo>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (abierto) {
            setDatos(desdeModulo(modulo));
            setErrores({});
            setErrorGeneral(null);
        }
    }, [abierto, modulo]);

    const cambiar = (campo: keyof DatosModulo, valor: string | boolean) => setDatos((actual) => ({ ...actual, [campo]: valor }));

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const { se_oferta_por_separado: _separado, ...textos } = datos;
        const encontrados = validar(textos, esquemaModulo());
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const enviar = { ...datos, precio: normalizarMonto(datos.precio), horas: datos.horas.trim() };
            const respuesta = modulo ? await modulosApi.actualizar(modulo.id, enviar) : await modulosApi.crear(enviar);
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
            titulo={modulo ? `Editar ${modulo.codigo}` : 'Nuevo módulo'}
            alCerrar={alCerrar}
            ancho="lg"
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={alCerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="formulario-modulo" cargando={enviando}>
                        {modulo ? 'Guardar cambios' : 'Crear módulo'}
                    </Boton>
                </>
            }
        >
            <form id="formulario-modulo" onSubmit={alEnviar} noValidate className="space-y-4">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                {!modulo && <p className="text-sm text-texto-suave">El módulo nace en borrador.</p>}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo
                        etiqueta="Código"
                        required
                        maxLength={50}
                        value={datos.codigo}
                        error={errores.codigo}
                        onChange={(e) => cambiar('codigo', e.target.value.toUpperCase())}
                    />
                    <Campo etiqueta="Nombre" required maxLength={255} value={datos.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
                    <Campo etiqueta="Horas" required inputMode="numeric" value={datos.horas} error={errores.horas} onChange={(e) => cambiar('horas', e.target.value)} />
                    <Campo etiqueta="Precio (Bs)" required inputMode="decimal" value={datos.precio} error={errores.precio} onChange={(e) => cambiar('precio', e.target.value)} />
                </div>
                <AreaTexto etiqueta="Descripción" value={datos.descripcion} error={errores.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} />
                <AreaTexto etiqueta="Requisitos" value={datos.requisitos} error={errores.requisitos} onChange={(e) => cambiar('requisitos', e.target.value)} />
                <AreaTexto etiqueta="Temario" rows={5} value={datos.temario} error={errores.temario} onChange={(e) => cambiar('temario', e.target.value)} />
                <label className="flex items-center gap-2 text-sm text-texto">
                    <input
                        type="checkbox"
                        checked={datos.se_oferta_por_separado}
                        onChange={(e) => cambiar('se_oferta_por_separado', e.target.checked)}
                        className="size-4 accent-primario"
                    />
                    Se oferta también por separado (fuera de un programa)
                </label>
            </form>
        </Modal>
    );
}
