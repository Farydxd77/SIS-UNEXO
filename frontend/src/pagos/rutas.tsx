import type { RouteObject } from 'react-router-dom';
import { AdministrarPagosPage } from './pages/AdministrarPagosPage';
import { PagosPage } from './pages/PagosPage';

/** Rutas de la feature "pagos" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'pagos', element: <PagosPage />, handle: { permisos: ['pagos.propios'] } },
    { path: 'pagos/administrar', element: <AdministrarPagosPage />, handle: { permisos: ['pagos.gestionar'] } },
];
