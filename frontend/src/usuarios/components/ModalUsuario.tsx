import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal, Selector } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores, type Regla } from '@/lib/validacion';
import { usuariosApi } from '@/usuarios/api';
import type { DatosUsuario, OpcionRol, UsuarioAdmin } from '@/usuarios/tipos';

interface Props {
    abierto: boolean;
    /** null = crear; un usuario = editar. */
    usuario: UsuarioAdmin | null;
    roles: OpcionRol[];
    alCerrar: () => void;
    alGuardar: (mensaje: string) => void;
}

const VACIO: DatosUsuario = {
    name: '',
    apellidos: '',
    documento: '',
    email: '',
    correo_institucional: '',
    telefono: '',
    password: '',
    password_confirmation: '',
    rol: '',
    activo: '1',
};

function desdeUsuario(usuario: UsuarioAdmin): DatosUsuario {
    return {
        name: usuario.nombre,
        apellidos: usuario.apellidos ?? '',
        documento: usuario.documento,
        email: usuario.email,
        correo_institucional: usuario.correo_institucional ?? '',
        telefono: usuario.telefono ?? '',
        password: '',
        password_confirmation: '',
        rol: usuario.roles[0] ? String(usuario.roles[0].id) : '',
        activo: usuario.activo ? '1' : '0',
    };
}

/** El servidor responde "roles" o "roles.0"; en el formulario es un solo select "rol". */
function adaptarErroresServidor(errores: Record<string, string>): Errores<DatosUsuario> {
    const adaptados: Record<string, string> = {};
    for (const [campo, mensaje] of Object.entries(errores)) {
        const destino = campo.startsWith('roles') ? 'rol' : campo;
        adaptados[destino] ??= mensaje;
    }
    return adaptados as Errores<DatosUsuario>;
}

const coincide =
    (otra: () => string): Regla =>
    (valor) =>
        valor !== otra() ? 'Las contraseñas no coinciden.' : null;

export function ModalUsuario({ abierto, usuario, roles, alCerrar, alGuardar }: Props) {
    const editando = usuario !== null;
    const [datos, setDatos] = useState<DatosUsuario>(VACIO);
    const [errores, setErrores] = useState<Errores<DatosUsuario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (abierto) {
            setDatos(usuario ? desdeUsuario(usuario) : VACIO);
            setErrores({});
            setErrorGeneral(null);
        }
    }, [abierto, usuario]);

    const cambiar = (campo: keyof DatosUsuario) => (e: { target: { value: string } }) =>
        setDatos((previo) => ({ ...previo, [campo]: e.target.value }));

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const passwordObligatoria = !editando || datos.password !== '';
        const encontrados = validar(datos, {
            name: [reglas.requerido('El nombre'), reglas.maximo('El nombre', 255)],
            apellidos: [reglas.requerido('Los apellidos'), reglas.maximo('Los apellidos', 255)],
            documento: [reglas.requerido('El número de documento'), reglas.maximo('El documento', 30)],
            email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
            correo_institucional: [reglas.correo(), reglas.maximo('El correo institucional', 255)],
            telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)],
            password: passwordObligatoria ? [reglas.requerido('La contraseña'), reglas.minimo('La contraseña', 8)] : [],
            password_confirmation: passwordObligatoria ? [coincide(() => datos.password)] : [],
            rol: [reglas.requerido('El rol')],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = editando ? await usuariosApi.actualizar(usuario.id, datos) : await usuariosApi.crear(datos);
            alGuardar(respuesta.message);
        } catch (error) {
            const delServidor = adaptarErroresServidor(erroresDeCampo(error));
            setErrores(delServidor);
            setErrorGeneral(hayErrores(delServidor) ? 'Revisa los datos marcados en el formulario.' : mensajeDeError(error));
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Modal
            abierto={abierto}
            titulo={editando ? `Editar a ${usuario.nombre_completo}` : 'Nuevo usuario'}
            alCerrar={alCerrar}
            ancho="lg"
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={alCerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="formulario-usuario" cargando={enviando}>
                        {editando ? 'Guardar cambios' : 'Crear usuario'}
                    </Boton>
                </>
            }
        >
            <form id="formulario-usuario" onSubmit={alEnviar} noValidate className="space-y-4">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo etiqueta="Nombre" required value={datos.name} error={errores.name} onChange={cambiar('name')} autoComplete="off" />
                    <Campo etiqueta="Apellidos" required value={datos.apellidos} error={errores.apellidos} onChange={cambiar('apellidos')} autoComplete="off" />
                    <Campo etiqueta="Documento" required value={datos.documento} error={errores.documento} onChange={cambiar('documento')} autoComplete="off" />
                    <Campo etiqueta="Teléfono" type="tel" required value={datos.telefono} error={errores.telefono} onChange={cambiar('telefono')} autoComplete="off" />
                    <Campo etiqueta="Correo" type="email" required value={datos.email} error={errores.email} onChange={cambiar('email')} autoComplete="off" />
                    <Campo
                        etiqueta="Correo institucional"
                        type="email"
                        value={datos.correo_institucional}
                        error={errores.correo_institucional}
                        onChange={cambiar('correo_institucional')}
                        autoComplete="off"
                    />
                    <Selector
                        etiqueta="Rol"
                        required
                        vacio="Selecciona un rol"
                        opciones={roles.map((rol) => ({ valor: rol.id, texto: rol.etiqueta }))}
                        value={datos.rol}
                        error={errores.rol}
                        onChange={cambiar('rol')}
                    />
                    <Selector
                        etiqueta="Estado"
                        opciones={[
                            { valor: '1', texto: 'Activo' },
                            { valor: '0', texto: 'Inactivo' },
                        ]}
                        value={datos.activo}
                        error={errores.activo}
                        onChange={cambiar('activo')}
                    />
                    <Campo
                        etiqueta={editando ? 'Nueva contraseña' : 'Contraseña'}
                        type="password"
                        required={!editando}
                        autoComplete="new-password"
                        value={datos.password}
                        error={errores.password}
                        ayuda={editando ? 'Déjala vacía para conservar la actual.' : 'Mínimo 8 caracteres. Será temporal: deberá cambiarla al ingresar.'}
                        onChange={cambiar('password')}
                    />
                    <Campo
                        etiqueta="Confirmar contraseña"
                        type="password"
                        required={!editando}
                        autoComplete="new-password"
                        value={datos.password_confirmation}
                        error={errores.password_confirmation}
                        onChange={cambiar('password_confirmation')}
                    />
                </div>
            </form>
        </Modal>
    );
}
