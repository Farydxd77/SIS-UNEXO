import type { RouteObject } from 'react-router-dom';
import { MisCursosPage } from './pages/MisCursosPage';

/** Rutas de la feature "mis-cursos" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'mis-cursos', element: <MisCursosPage /> },
];
