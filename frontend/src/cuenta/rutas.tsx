import type { RouteObject } from 'react-router-dom';
import { CambiarPasswordPage } from './pages/CambiarPasswordPage';
import { CuentaPage } from './pages/CuentaPage';
import { OlvideMiPasswordPage } from './pages/OlvideMiPasswordPage';
import { RestablecerPasswordPage } from './pages/RestablecerPasswordPage';

/** Rutas de la feature "cuenta" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'perfil', element: <CuentaPage />, handle: { permisos: ['cuenta.gestionar'] } },
    { path: 'password/cambio', element: <CambiarPasswordPage /> },
];

/**
 * Rutas SIN sesion ("¿Olvidaste tu contraseña?"). Van dentro de <SoloInvitados />
 * junto a /login en AppRouter.tsx.
 */
export const rutasPublicas: RouteObject[] = [
    { path: '/password/olvidada', element: <OlvideMiPasswordPage /> },
    { path: '/password/restablecer/:token', element: <RestablecerPasswordPage /> },
];
