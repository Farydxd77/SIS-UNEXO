import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Cargando } from '@/components';

/** El login no tiene sentido con sesion abierta: manda al panel. */
export function SoloInvitados() {
    const { estado } = useAuth();

    if (estado === 'verificando') {
        return <Cargando texto="Verificando sesión…" pantallaCompleta />;
    }

    return estado === 'autenticado' ? <Navigate to="/area-personal" replace /> : <Outlet />;
}
