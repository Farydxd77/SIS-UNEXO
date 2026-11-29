import type { RouteObject } from 'react-router-dom';
import { GrupoPage } from './pages/GrupoPage';
import { MisCursosPage } from './pages/MisCursosPage';
import { NotasPage } from './pages/NotasPage';

/**
 * Rutas de la feature "mis-cursos" (relativas al layout privado).
 * El detalle del grupo lo decide la API (GrupoPolicy): 403 si no es suyo.
 */
export const rutas: RouteObject[] = [
    { path: 'mis-cursos', element: <MisCursosPage /> },
    { path: 'grupos/:id', element: <GrupoPage /> },
    { path: 'grupos/:id/notas', element: <NotasPage />, handle: { permisos: ['notas.registrar'] } },
];
