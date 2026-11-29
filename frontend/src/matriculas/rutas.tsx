import type { RouteObject } from 'react-router-dom';
import { InscribirPage } from './pages/InscribirPage';
import { MatriculasPage } from './pages/MatriculasPage';

/** Rutas de la feature "matriculas" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'matriculas', element: <MatriculasPage />, handle: { permisos: ['matriculas.gestionar'] } },
    { path: 'matriculas/nueva', element: <InscribirPage />, handle: { permisos: ['matriculas.gestionar'] } },
];
