import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Cargando } from '@/components';
import { SinPermiso } from '@/shared/components/SinPermiso';

/**
 * Guarda de rutas del lado del cliente segun la matriz RBAC.
 * Solo mejora la experiencia: la API vuelve a validar cada peticion (403).
 *
 *   <RutaProtegida />                                  cualquier usuario con sesion
 *   <RutaProtegida permisos={['usuarios.gestionar']} /> exige alguno de esos permisos
 */
export function RutaProtegida({ permisos = [] }: { permisos?: string[] }) {
    const { estado, usuario, tienePermiso } = useAuth();
    const ubicacion = useLocation();

    if (estado === 'verificando') {
        return <Cargando texto="Verificando sesión…" pantallaCompleta />;
    }

    if (estado === 'invitado') {
        // Con la consulta incluida: al volver de Stripe se conserva ?session_id=...
        return <Navigate to="/login" replace state={{ desde: `${ubicacion.pathname}${ubicacion.search}` }} />;
    }

    // RN 1.7: con el cambio de contraseña pendiente solo puede ir a cambiarla.
    if (usuario?.debe_cambiar_password && ubicacion.pathname !== '/password/cambio') {
        return <Navigate to="/password/cambio" replace />;
    }

    if (!tienePermiso(...permisos)) {
        return <SinPermiso />;
    }

    return <Outlet />;
}
