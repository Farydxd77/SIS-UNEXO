import { useState } from 'react';
import { Alerta, Boton, Cargando, Insignia, Modal, Tabla, Tarjeta, type Columna } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi } from '@/usuarios/api';
import { MatrizPermisos } from '@/usuarios/components/MatrizPermisos';
import { ModalRol } from '@/usuarios/components/ModalRol';
import type { Rol } from '@/usuarios/tipos';

export function RolesPage() {
    const { datos: matriz, cargando, error, recargar } = useConsulta(() => rolesApi.matriz(), []);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState<Rol | null>(null);
    const [aBorrar, setABorrar] = useState<Rol | null>(null);
    const [borrando, setBorrando] = useState(false);
    const [aviso, setAviso] = useState<{ tipo: 'exito' | 'peligro'; texto: string } | null>(null);

    const abrirFormulario = (rol: Rol | null) => {
        setEditando(rol);
        setModalAbierto(true);
    };

    const alGuardar = (mensaje: string) => {
        setModalAbierto(false);
        setAviso({ tipo: 'exito', texto: mensaje });
        recargar();
    };

    const confirmarBorrado = async () => {
        if (!aBorrar) {
            return;
        }
        setBorrando(true);
        try {
            const respuesta = await rolesApi.eliminar(aBorrar.id);
            setAviso({ tipo: 'exito', texto: respuesta.message });
            recargar();
        } catch (e) {
            setAviso({ tipo: 'peligro', texto: mensajeDeError(e) });
        } finally {
            setBorrando(false);
            setABorrar(null);
        }
    };

    const columnas: Columna<Rol>[] = [
        {
            titulo: 'Rol',
            celda: (rol) => (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-texto">{rol.etiqueta}</span>
                    {rol.es_sistema && <Insignia>Sistema</Insignia>}
                </div>
            ),
        },
        { titulo: 'Descripción', celda: (rol) => rol.descripcion ?? '—' },
        { titulo: 'Usuarios', celda: (rol) => rol.usuarios_count ?? 0 },
        { titulo: 'Permisos', celda: (rol) => rol.permisos?.length ?? 0 },
        {
            titulo: 'Acciones',
            className: 'text-right',
            celda: (rol) => {
                const bloqueado = rol.es_sistema || (rol.usuarios_count ?? 0) > 0;
                return (
                    <div className="flex justify-end gap-1">
                        <Boton variante="secundario" className="px-3 py-1 text-sm" onClick={() => abrirFormulario(rol)} aria-label={`Editar el rol ${rol.etiqueta}`}>
                            Editar
                        </Boton>
                        <Boton
                            variante="peligro"
                            className="px-3 py-1 text-sm"
                            disabled={bloqueado}
                            title={bloqueado ? 'No se puede borrar un rol del sistema o asignado a usuarios.' : undefined}
                            onClick={() => setABorrar(rol)}
                            aria-label={`Eliminar el rol ${rol.etiqueta}`}
                        >
                            Eliminar
                        </Boton>
                    </div>
                );
            },
        },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Roles y permisos"
                descripcion="Roles del sistema y matriz de control de acceso."
                acciones={<Boton onClick={() => abrirFormulario(null)}>Nuevo rol</Boton>}
            />

            <div className="mb-4 space-y-3" aria-live="polite">
                {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
                {error && <Alerta tipo="peligro">{error}</Alerta>}
            </div>

            {cargando && !matriz && <Cargando />}

            {matriz && (
                <div className="space-y-6" aria-busy={cargando}>
                    <Tarjeta titulo="Roles">
                        <Tabla columnas={columnas} filas={matriz.roles} clave={(rol) => rol.id} vacio="No hay roles registrados." />
                    </Tarjeta>

                    <MatrizPermisos matriz={matriz} alGuardar={recargar} />
                </div>
            )}

            <ModalRol abierto={modalAbierto} rol={editando} alCerrar={() => setModalAbierto(false)} alGuardar={alGuardar} />

            <Modal
                abierto={aBorrar !== null}
                titulo="Eliminar rol"
                alCerrar={() => setABorrar(null)}
                pie={
                    <>
                        <Boton variante="secundario" onClick={() => setABorrar(null)}>
                            Cancelar
                        </Boton>
                        <Boton variante="peligro" cargando={borrando} onClick={confirmarBorrado}>
                            Eliminar
                        </Boton>
                    </>
                }
            >
                <p>
                    ¿Seguro que quieres eliminar el rol <strong>{aBorrar?.etiqueta}</strong>? Esta acción no se puede deshacer.
                </p>
            </Modal>
        </>
    );
}
