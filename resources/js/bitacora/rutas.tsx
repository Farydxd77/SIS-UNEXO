import type { RouteObject } from 'react-router-dom';
import { BitacoraPage } from './pages/BitacoraPage';

/** Rutas de la feature "bitacora" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'bitacora', element: <BitacoraPage />, handle: { permisos: ['bitacora.ver'] } },
];
