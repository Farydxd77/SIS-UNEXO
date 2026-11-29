import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { rolesApi } from '@/usuarios/api';
import type { DatosRol, Rol } from '@/usuarios/tipos';

interface Props {
    abierto: boolean;
    /** null = crear; un rol = editar. */
    rol: Rol | null;
    alCerrar: () => void;
    alGuardar: (mensaje: string) => void;
}

export function ModalRol({ abierto, rol, alCerrar, alGuardar }: Props) {
    const editando = rol !== null;
    const [datos, setDatos] = useState<DatosRol>({ nombre: '', descripcion: '' });
    const [errores, setErrores] = useState<Errores<DatosRol>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (abierto) {
            setDatos({ nombre: rol?.nombre ?? '', descripcion: rol?.descripcion ?? '' });
            setErrores({});
            setErrorGeneral(null);
        }
    }, [abierto, rol]);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(datos, {
            nombre: [reglas.requerido('El nombre del rol'), reglas.maximo('El nombre del rol', 50)],
            descripcion: [reglas.maximo('La descripción', 255)],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = editando ? await rolesApi.actualizar(rol.id, datos) : await rolesApi.crear(datos);
            alGuardar(respuesta.message);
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
            titulo={editando ? `Editar rol "${rol.etiqueta}"` : 'Nuevo rol'}
            alCerrar={alCerrar}
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={alCerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="formulario-rol" cargando={enviando}>
                        {editando ? 'Guardar cambios' : 'Crear rol'}
                    </Boton>
                </>
            }
        >
            <form id="formulario-rol" onSubmit={alEnviar} noValidate className="space-y-4">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                <Campo
                    etiqueta="Nombre"
                    required
                    maxLength={50}
                    value={datos.nombre}
                    error={errores.nombre}
                    disabled={rol?.es_sistema}
                    ayuda={rol?.es_sistema ? 'Los roles del sistema no se pueden renombrar.' : undefined}
                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                    autoComplete="off"
                />
                <Campo
                    etiqueta="Descripción"
                    maxLength={255}
                    value={datos.descripcion}
                    error={errores.descripcion}
                    onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
                    autoComplete="off"
                />
            </form>
        </Modal>
    );
}
