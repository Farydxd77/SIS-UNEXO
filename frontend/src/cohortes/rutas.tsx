import type { RouteObject } from 'react-router-dom';
import { AsignarCohortePage } from './pages/AsignarCohortePage';
import { CohorteDetallePage } from './pages/CohorteDetallePage';
import { CohorteEditarPage } from './pages/CohorteEditarPage';
import { CohorteNuevaPage } from './pages/CohorteNuevaPage';
import { CohortesPage } from './pages/CohortesPage';
import { GrupoFormPage } from './pages/GrupoFormPage';
import { GruposPage } from './pages/GruposPage';

const permisos = { permisos: ['cohortes.gestionar'] };

/**
 * Rutas de la feature "cohortes" (relativas al layout privado), con las URLs
 * de las vistas Blade. /grupos/:id (detalle) y sus notas son de otra feature.
 */
export const rutas: RouteObject[] = [
    { path: 'cohortes', element: <CohortesPage />, handle: permisos },
    { path: 'cohortes/nueva', element: <CohorteNuevaPage />, handle: permisos },
    { path: 'cohortes/:id', element: <CohorteDetallePage />, handle: permisos },
    { path: 'cohortes/:id/editar', element: <CohorteEditarPage />, handle: permisos },
    { path: 'cohortes/:id/asignar', element: <AsignarCohortePage />, handle: permisos },
    { path: 'grupos', element: <GruposPage />, handle: permisos },
    { path: 'grupos/nuevo', element: <GrupoFormPage />, handle: permisos },
    { path: 'grupos/:id/editar', element: <GrupoFormPage />, handle: permisos },
];
