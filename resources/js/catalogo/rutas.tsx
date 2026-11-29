import type { RouteObject } from 'react-router-dom';
import { CatalogoPage } from './pages/CatalogoPage';
import { ModuloPage } from './pages/ModuloPage';
import { ProgramaPage } from './pages/ProgramaPage';

const handle = { permisos: ['catalogo.gestionar'] };

/** Rutas de la feature "catalogo" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'catalogo', element: <CatalogoPage />, handle },
    { path: 'catalogo/programas/:id', element: <ProgramaPage />, handle },
    { path: 'catalogo/modulos/:id', element: <ModuloPage />, handle },
];
