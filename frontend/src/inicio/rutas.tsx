import type { RouteObject } from 'react-router-dom';
import { InicioPage } from './pages/InicioPage';
import { PaginaPrincipalPage } from './pages/PaginaPrincipalPage';
import { PanelGeneralPage } from './pages/PanelGeneralPage';

/** Rutas privadas: area personal (todos) y panel general (administracion). */
export const rutas: RouteObject[] = [
    { path: 'area-personal', element: <InicioPage /> },
    { path: 'dashboard', element: <PanelGeneralPage />, handle: { permisos: ['analitica.ver'] } },
];

/** Pagina principal publica (inicio.blade.php): la ven visitantes y usuarios. */
export const rutasPublicas: RouteObject[] = [{ index: true, element: <PaginaPrincipalPage /> }];
