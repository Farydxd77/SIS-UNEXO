import type { RouteObject } from 'react-router-dom';
import { RolesPage } from './pages/RolesPage';
import { UsuariosPage } from './pages/UsuariosPage';

/** Rutas de la feature "usuarios" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'usuarios', element: <UsuariosPage />, handle: { permisos: ['usuarios.gestionar'] } },
    { path: 'roles', element: <RolesPage />, handle: { permisos: ['roles.gestionar'] } },
];
