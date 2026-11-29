import type { RouteObject } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';

/** Rutas de la feature "analitica" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'analitica', element: <DashboardPage />, handle: { permisos: ['analitica.ver'] } },
];
