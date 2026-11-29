import type { RouteObject } from 'react-router-dom';
import { OfertaPage } from './pages/OfertaPage';

/** Rutas de la feature "oferta" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'oferta', element: <OfertaPage />, handle: { permisos: ['oferta.ver'] } },
];
