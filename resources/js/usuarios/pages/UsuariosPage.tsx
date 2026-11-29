import { useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Cargando, Insignia, Modal, Paginacion, Selector, Tabla, type Columna } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi, usuariosApi } from '@/usuarios/api';
import { ModalUsuario } from '@/usuarios/components/ModalUsuario';
import type { FiltrosUsuarios, UsuarioAdmin } from '@/usuarios/tipos';

type Accion = { tipo: 'estado' | 'password'; usuario: UsuarioAdmin };

const FILTROS_INICIALES: FiltrosUsuarios = { buscar: '', rol: '', estado: '', page: 1 };

export function UsuariosPage() {
    const [filtros, setFiltros] = useState<FiltrosUsuarios>(FILTROS_INICIALES);
    const [busqueda, setBusqueda] = useState('');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState<UsuarioAdmin | null>(null);
    const [accion, setAccion] = useState<Accion | null>(null);
    const [procesando, setProcesando] = useState(false);
    const [aviso, setAviso] = useState<{ tipo: 'exito' | 'peligro'; texto: string } | null>(null);
    const [passwordTemporal, setPasswordTemporal] = useState<{ usuario: string; clave: string } | null>(null);

    const { datos, cargando, error, recargar } = useConsulta(() => usuariosApi.listar(filtros), [filtros]);
    const { datos: roles } = useConsulta(() => rolesApi.opciones(), []);

    const alBuscar = (evento: FormEvent) => {
        evento.preventDefault();
        setFiltros((previo) => ({ ...previo, buscar: busqueda.trim(), page: 1 }));
    };

    const abrirFormulario = (usuario: UsuarioAdmin | null) => {
        setEditando(usuario);
        setModalAbierto(true);
    };

    const alGuardar = (mensaje: string) => {
        setModalAbierto(false);
        setAviso({ tipo: 'exito', texto: mensaje });
        recargar();
    };

    const confirmarAccion = async () => {
        if (!accion) {
            return;
        }
        setProcesando(true);
        try {
            if (accion.tipo === 'estado') {
                const respuesta = await usuariosApi.cambiarEstado(accion.usuario.id, !accion.usuario.activo);
                setAviso({ tipo: 'exito', texto: respuesta.message });
            } else {
                const respuesta = await usuariosApi.restablecerPassword(accion.usuario.id);
                setPasswordTemporal({ usuario: accion.usuario.nombre_completo, clave: respuesta.password_temporal });
                setAviso(null);
            }
            recargar();
        } catch (e) {
            setAviso({ tipo: 'peligro', texto: mensajeDeError(e) });
        } finally {
            setProcesando(false);
            setAccion(null);
        }
    };

    const columnas: Columna<UsuarioAdmin>[] = [
        {
            titulo: 'Nombre completo',
            celda: (u) => (
                <div>
                    <p className="font-semibold text-texto">{u.nombre_completo}</p>
                    <p className="text-xs text-texto-suave">{u.email}</p>
                </div>
            ),
        },
        { titulo: 'Documento', celda: (u) => u.documento },
        { titulo: 'Teléfono', celda: (u) => u.telefono ?? '—' },
        {
            titulo: 'Rol',
            celda: (u) => (
                <div className="flex flex-wrap gap-1">
                    {u.roles.map((rol) => (
                        <Insignia key={rol.id} tono="primario">
                            {rol.nombre}
                        </Insignia>
                    ))}
                </div>
            ),
        },
        {
            titulo: 'Estado',
            celda: (u) => (
                <div className="flex flex-wrap gap-1">
                    <Insignia tono={u.activo ? 'exito' : 'peligro'}>{u.activo ? 'Activo' : 'Inactivo'}</Insignia>
                    {u.debe_cambiar_password && <Insignia tono="aviso">Clave temporal</Insignia>}
                </div>
            ),
        },
        {
            titulo: 'Acciones',
            className: 'text-right',
            celda: (u) => (
                <div className="flex flex-wrap justify-end gap-1">
                    <Boton variante="secundario" className="px-3 py-1 text-sm" onClick={() => abrirFormulario(u)} aria-label={`Editar a ${u.nombre_completo}`}>
                        Editar
                    </Boton>
                    <Boton
                        variante="fantasma"
                        className="px-3 py-1 text-sm"
                        onClick={() => setAccion({ tipo: 'password', usuario: u })}
                        aria-label={`Restablecer la contraseña de ${u.nombre_completo}`}
                    >
                        Restablecer clave
                    </Boton>
                    <Boton
                        variante={u.activo ? 'peligro' : 'primario'}
                        className="px-3 py-1 text-sm"
                        onClick={() => setAccion({ tipo: 'estado', usuario: u })}
                        aria-label={`${u.activo ? 'Desactivar' : 'Activar'} a ${u.nombre_completo}`}
                    >
                        {u.activo ? 'Desactivar' : 'Activar'}
                    </Boton>
                </div>
            ),
        },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Usuarios"
                descripcion="Cuentas del sistema, su rol y su estado de acceso."
                acciones={<Boton onClick={() => abrirFormulario(null)}>Nuevo usuario</Boton>}
            />

            <form onSubmit={alBuscar} role="search" aria-label="Filtrar usuarios" className="mb-4 grid gap-3 rounded-tema border border-borde bg-superficie p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end">
                <Campo
                    etiqueta="Buscar"
                    type="search"
                    placeholder="Nombre, documento o correo"
                    value={busqueda}
                    maxLength={100}
                    onChange={(e) => setBusqueda(e.target.value)}
                />
                <Selector
                    etiqueta="Rol"
                    vacio="Todos"
                    opciones={(roles ?? []).map((rol) => ({ valor: rol.id, texto: rol.etiqueta }))}
                    value={filtros.rol}
                    onChange={(e) => setFiltros({ ...filtros, rol: e.target.value, page: 1 })}
                />
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    opciones={[
                        { valor: '1', texto: 'Activos' },
                        { valor: '0', texto: 'Inactivos' },
                    ]}
                    value={filtros.estado}
                    onChange={(e) => setFiltros({ ...filtros, estado: e.target.value as FiltrosUsuarios['estado'], page: 1 })}
                />
                <div className="flex gap-2">
                    <Boton type="submit">Buscar</Boton>
                    <Boton
                        type="button"
                        variante="secundario"
                        onClick={() => {
                            setBusqueda('');
                            setFiltros(FILTROS_INICIALES);
                        }}
                    >
                        Limpiar
                    </Boton>
                </div>
            </form>

            <div className="mb-4 space-y-3" aria-live="polite">
                {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
                {passwordTemporal && (
                    <Alerta tipo="aviso">
                        Contraseña temporal de <strong>{passwordTemporal.usuario}</strong>:{' '}
                        <code className="rounded-tema bg-superficie px-2 py-0.5 font-mono text-texto">{passwordTemporal.clave}</code>. Comunícasela: solo se muestra esta
                        vez y deberá cambiarla al ingresar.
                    </Alerta>
                )}
                {error && <Alerta tipo="peligro">{error}</Alerta>}
            </div>

            {cargando && !datos && <Cargando />}
            {datos && (
                <div aria-busy={cargando}>
                    <Tabla columnas={columnas} filas={datos.data} clave={(u) => u.id} vacio="No hay usuarios que coincidan con los filtros." />
                    <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                </div>
            )}

            <ModalUsuario abierto={modalAbierto} usuario={editando} roles={roles ?? []} alCerrar={() => setModalAbierto(false)} alGuardar={alGuardar} />

            <Modal
                abierto={accion !== null}
                titulo={accion?.tipo === 'password' ? 'Restablecer contraseña' : accion?.usuario.activo ? 'Desactivar usuario' : 'Activar usuario'}
                alCerrar={() => setAccion(null)}
                pie={
                    <>
                        <Boton variante="secundario" onClick={() => setAccion(null)}>
                            Cancelar
                        </Boton>
                        <Boton variante={accion?.tipo === 'estado' && accion.usuario.activo ? 'peligro' : 'primario'} cargando={procesando} onClick={confirmarAccion}>
                            Confirmar
                        </Boton>
                    </>
                }
            >
                {accion?.tipo === 'password' && (
                    <p>
                        Se generará una contraseña temporal para <strong>{accion.usuario.nombre_completo}</strong> y deberá cambiarla en su próximo ingreso.
                    </p>
                )}
                {accion?.tipo === 'estado' && accion.usuario.activo && (
                    <p>
                        <strong>{accion.usuario.nombre_completo}</strong> no podrá iniciar sesión y se cerrarán sus sesiones abiertas. Su historial se conserva.
                    </p>
                )}
                {accion?.tipo === 'estado' && !accion.usuario.activo && (
                    <p>
                        <strong>{accion.usuario.nombre_completo}</strong> podrá volver a iniciar sesión.
                    </p>
                )}
            </Modal>
        </>
    );
}
