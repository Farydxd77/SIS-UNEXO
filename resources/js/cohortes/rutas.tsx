import type { RouteObject } from 'react-router-dom';
import { CohortesPage } from './pages/CohortesPage';

/** Rutas de la feature "cohortes" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'cohortes', element: <CohortesPage />, handle: { permisos: ['cohortes.gestionar'] } },
];
