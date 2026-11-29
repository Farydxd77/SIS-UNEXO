import type { RouteObject } from 'react-router-dom';
import { ModuloDetallePage } from './pages/ModuloDetallePage';
import { ModuloEditarPage } from './pages/ModuloEditarPage';
import { ModuloNuevoPage } from './pages/ModuloNuevoPage';
import { ModulosPage } from './pages/ModulosPage';
import { ProgramaDetallePage } from './pages/ProgramaDetallePage';
import { ProgramaEditarPage } from './pages/ProgramaEditarPage';
import { ProgramaNuevoPage } from './pages/ProgramaNuevoPage';
import { ProgramasPage } from './pages/ProgramasPage';

const handle = { permisos: ['catalogo.gestionar'] };

/** Rutas de la feature "catalogo" (relativas al layout privado), con las URLs del original. */
export const rutas: RouteObject[] = [
    { path: 'programas', element: <ProgramasPage />, handle },
    { path: 'programas/nuevo', element: <ProgramaNuevoPage />, handle },
    { path: 'programas/:id', element: <ProgramaDetallePage />, handle },
    { path: 'programas/:id/editar', element: <ProgramaEditarPage />, handle },
    { path: 'modulos', element: <ModulosPage />, handle },
    { path: 'modulos/nuevo', element: <ModuloNuevoPage />, handle },
    { path: 'modulos/:id', element: <ModuloDetallePage />, handle },
    { path: 'modulos/:id/editar', element: <ModuloEditarPage />, handle },
];
