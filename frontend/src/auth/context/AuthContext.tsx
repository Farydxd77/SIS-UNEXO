import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type Credenciales } from '@/api/auth';
import { api, EVENTO_SESION_EXPIRADA } from '@/api/cliente';
import type { ItemMenu, NombreRol, Usuario } from '@/api/tipos';
import { borrarToken, guardarToken, leerToken } from '@/lib/almacenamiento';
import { limpiarConsultas } from '@/shared/consultas/clienteConsultas';

export type EstadoSesion = 'verificando' | 'autenticado' | 'invitado';

export interface ValorAuth {
    usuario: Usuario | null;
    estado: EstadoSesion;
    /** Menu dinamico que arma la API desde la base segun los permisos del rol. */
    menu: ItemMenu[];
    iniciarSesion: (credenciales: Credenciales) => Promise<Usuario>;
    cerrarSesion: () => Promise<void>;
    /** Vuelve a pedir usuario y menu (tras editar el perfil o cambiar permisos). */
    refrescar: () => Promise<void>;
    tienePermiso: (...claves: string[]) => boolean;
    tieneAlgunRol: (roles: NombreRol[]) => boolean;
}

export const AuthContext = createContext<ValorAuth | null>(null);

async function cargarMenu(): Promise<ItemMenu[]> {
    const { data } = await api.get<{ data: ItemMenu[] }>('/menu');
    return data.data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [usuario, setUsuario] = useState<Usuario | null>(null);
    const [menu, setMenu] = useState<ItemMenu[]>([]);
    const [estado, setEstado] = useState<EstadoSesion>(() =>
        leerToken() ? 'verificando' : 'invitado',
    );

    const limpiar = useCallback(() => {
        borrarToken();
        limpiarConsultas();
        setUsuario(null);
        setMenu([]);
        setEstado('invitado');
    }, []);

    const refrescar = useCallback(async () => {
        const [datos, opciones] = await Promise.all([authApi.yo(), cargarMenu()]);
        setUsuario(datos);
        setMenu(opciones);
        setEstado('autenticado');
    }, []);

    // Al abrir la app con un token guardado, se confirma con la API que siga vigente.
    useEffect(() => {
        if (estado === 'verificando') {
            refrescar().catch(limpiar);
        }
    }, [estado, refrescar, limpiar]);

    // Si cualquier peticion recibe 401, la sesion se cierra en toda la app.
    useEffect(() => {
        window.addEventListener(EVENTO_SESION_EXPIRADA, limpiar);
        return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, limpiar);
    }, [limpiar]);

    const iniciarSesion = useCallback(
        async (credenciales: Credenciales) => {
            const { token, usuario: datos } = await authApi.login(credenciales);
            guardarToken(token, credenciales.recordarme ?? false);
            limpiarConsultas();
            setUsuario(datos);
            setMenu(await cargarMenu().catch(() => []));
            setEstado('autenticado');
            return datos;
        },
        [],
    );

    const cerrarSesion = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            limpiar();
        }
    }, [limpiar]);

    const tienePermiso = useCallback(
        (...claves: string[]) => claves.length === 0 || claves.some((clave) => usuario?.permisos.includes(clave)),
        [usuario],
    );

    const tieneAlgunRol = useCallback(
        (roles: NombreRol[]) => roles.length === 0 || usuario?.rol !== null && usuario?.rol !== undefined && roles.includes(usuario.rol),
        [usuario],
    );

    const valor = useMemo<ValorAuth>(
        () => ({ usuario, estado, menu, iniciarSesion, cerrarSesion, refrescar, tienePermiso, tieneAlgunRol }),
        [usuario, estado, menu, iniciarSesion, cerrarSesion, refrescar, tienePermiso, tieneAlgunRol],
    );

    return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
