import type { RouteObject } from 'react-router-dom';
import { CambiarPasswordPage } from './pages/CambiarPasswordPage';
import { CuentaPage } from './pages/CuentaPage';

/** Rutas de la feature "cuenta" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'cuenta', element: <CuentaPage /> },
    { path: 'cuenta/password', element: <CambiarPasswordPage /> },
];
