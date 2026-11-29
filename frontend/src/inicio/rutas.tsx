import type { RouteObject } from 'react-router-dom';
import { InicioPage } from './pages/InicioPage';

/** Rutas de la feature "inicio" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { index: true, element: <InicioPage /> },
];
