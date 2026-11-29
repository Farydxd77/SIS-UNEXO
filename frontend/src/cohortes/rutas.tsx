import type { RouteObject } from 'react-router-dom';
import { AsignarCohortePage } from './pages/AsignarCohortePage';
import { CohorteDetallePage } from './pages/CohorteDetallePage';
import { CohortesPage } from './pages/CohortesPage';
import { GrupoFormPage } from './pages/GrupoFormPage';

const permisos = { permisos: ['cohortes.gestionar'] };

/** Rutas de la feature "cohortes" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'cohortes', element: <CohortesPage />, handle: permisos },
    { path: 'cohortes/:id', element: <CohorteDetallePage />, handle: permisos },
    { path: 'cohortes/:id/asignar', element: <AsignarCohortePage />, handle: permisos },
    { path: 'grupos/nuevo', element: <GrupoFormPage />, handle: permisos },
    { path: 'grupos/:id/editar', element: <GrupoFormPage />, handle: permisos },
];
