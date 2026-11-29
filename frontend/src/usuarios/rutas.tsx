import type { RouteObject } from 'react-router-dom';
import { RolesPage } from './pages/RolesPage';
import { RolFormularioPage } from './pages/RolFormularioPage';
import { UsuarioDetallePage } from './pages/UsuarioDetallePage';
import { UsuarioFormularioPage } from './pages/UsuarioFormularioPage';
import { UsuariosPage } from './pages/UsuariosPage';

const usuarios = { permisos: ['usuarios.gestionar'] };
const roles = { permisos: ['roles.gestionar'] };

/** Rutas de la feature "usuarios" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'usuarios', element: <UsuariosPage />, handle: usuarios },
    { path: 'usuarios/nuevo', element: <UsuarioFormularioPage />, handle: usuarios },
    { path: 'usuarios/:id', element: <UsuarioDetallePage />, handle: usuarios },
    { path: 'usuarios/:id/editar', element: <UsuarioFormularioPage key="editar" />, handle: usuarios },
    { path: 'roles', element: <RolesPage />, handle: roles },
    { path: 'roles/nuevo', element: <RolFormularioPage />, handle: roles },
    { path: 'roles/:id/editar', element: <RolFormularioPage key="editar" />, handle: roles },
];
