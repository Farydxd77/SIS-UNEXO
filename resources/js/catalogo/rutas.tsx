import type { RouteObject } from 'react-router-dom';
import { CatalogoPage } from './pages/CatalogoPage';

/** Rutas de la feature "catalogo" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'catalogo', element: <CatalogoPage />, handle: { permisos: ['catalogo.gestionar'] } },
];
