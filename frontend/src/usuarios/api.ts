import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';
import type { DatosRol, DatosUsuario, FiltrosUsuarios, Matriz, OpcionRol, Rol, UsuarioAdmin } from './tipos';

interface ConMensaje<T> {
    data: T;
    message: string;
}

/** Convierte el formulario (un solo rol en un select) al formato del Form Request. */
function cuerpoUsuario(datos: DatosUsuario) {
    return {
        name: datos.name,
        apellidos: datos.apellidos,
        documento: datos.documento,
        email: datos.email,
        correo_institucional: datos.correo_institucional || null,
        telefono: datos.telefono,
        password: datos.password,
        password_confirmation: datos.password_confirmation,
        activo: datos.activo === '1',
        rol_id: datos.rol ? Number(datos.rol) : null,
    };
}

export const usuariosApi = {
    async listar(filtros: FiltrosUsuarios): Promise<Paginado<UsuarioAdmin>> {
        const params = Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== ''));
        const { data } = await api.get<Paginado<UsuarioAdmin>>('/usuarios', { params });
        return data;
    },

    async crear(datos: DatosUsuario): Promise<ConMensaje<UsuarioAdmin>> {
        const { data } = await api.post<ConMensaje<UsuarioAdmin>>('/usuarios', cuerpoUsuario(datos));
        return data;
    },

    async actualizar(id: number, datos: DatosUsuario): Promise<ConMensaje<UsuarioAdmin>> {
        const { data } = await api.put<ConMensaje<UsuarioAdmin>>(`/usuarios/${id}`, cuerpoUsuario(datos));
        return data;
    },

    async cambiarEstado(id: number, activar: boolean): Promise<ConMensaje<UsuarioAdmin>> {
        const { data } = await api.post<ConMensaje<UsuarioAdmin>>(`/usuarios/${id}/${activar ? 'activar' : 'desactivar'}`);
        return data;
    },

    async restablecerPassword(id: number): Promise<{ message: string; password_temporal: string }> {
        const { data } = await api.post<{ message: string; password_temporal: string }>(`/usuarios/${id}/restablecer-password`);
        return data;
    },
};

export const rolesApi = {
    async opciones(): Promise<OpcionRol[]> {
        const { data } = await api.get<{ data: OpcionRol[] }>('/roles/opciones');
        return data.data;
    },

    async matriz(): Promise<Matriz> {
        const { data } = await api.get<Matriz>('/roles/matriz');
        return data;
    },

    async crear(datos: DatosRol): Promise<ConMensaje<Rol>> {
        const { data } = await api.post<ConMensaje<Rol>>('/roles', { nombre: datos.nombre, descripcion: datos.descripcion || null });
        return data;
    },

    async actualizar(id: number, datos: DatosRol): Promise<ConMensaje<Rol>> {
        const { data } = await api.put<ConMensaje<Rol>>(`/roles/${id}`, { nombre: datos.nombre, descripcion: datos.descripcion || null });
        return data;
    },

    async eliminar(id: number): Promise<{ message: string }> {
        const { data } = await api.delete<{ message: string }>(`/roles/${id}`);
        return data;
    },

    async sincronizarPermisos(id: number, permisos: number[]): Promise<ConMensaje<Rol>> {
        const { data } = await api.put<ConMensaje<Rol>>(`/roles/${id}/permisos`, { permisos });
        return data;
    },
};
