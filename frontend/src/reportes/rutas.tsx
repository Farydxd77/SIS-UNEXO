import type { RouteObject } from 'react-router-dom';
import { ReportesPage } from './pages/ReportesPage';

/** Rutas de la feature "reportes" (relativas al layout privado). */
export const rutas: RouteObject[] = [{ path: 'reportes', element: <ReportesPage />, handle: { permisos: ['analitica.ver'] } }];
