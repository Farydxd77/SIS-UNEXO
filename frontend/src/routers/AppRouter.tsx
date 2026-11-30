import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { rutas as rutasAnalitica } from '@/analitica/rutas';
import { RutaProtegida } from '@/auth/components/RutaProtegida';
import { SoloInvitados } from '@/auth/components/SoloInvitados';
import { LoginPage } from '@/auth/pages/LoginPage';
import { rutas as rutasBitacora } from '@/bitacora/rutas';
import { rutas as rutasCatalogo } from '@/catalogo/rutas';
import { rutas as rutasCohortes } from '@/cohortes/rutas';
import { rutas as rutasCuenta, rutasPublicas as rutasPublicasCuenta } from '@/cuenta/rutas';
import { rutas as rutasInicio, rutasPublicas as rutasPublicasInicio } from '@/inicio/rutas';
import { config } from '@/lib/config';
import { rutas as rutasMatriculas } from '@/matriculas/rutas';
import { rutas as rutasMisCursos } from '@/mis-cursos/rutas';
import { rutas as rutasOferta } from '@/oferta/rutas';
import { rutas as rutasPagos } from '@/pagos/rutas';
import { rutas as rutasReportes } from '@/reportes/rutas';
import { PaginaNoEncontrada } from '@/shared/components/PaginaNoEncontrada';
import { AppLayout } from '@/shared/layout/AppLayout';
import { LayoutPublico } from '@/shared/layout/LayoutPublico';
import { rutas as rutasUsuarios } from '@/usuarios/rutas';

/**
 * Matriz de acceso en el cliente: una ruta con handle.permisos queda
 * envuelta en una guarda que exige alguno de esos permisos.
 */
function proteger(rutas: RouteObject[]): RouteObject[] {
    return rutas.map((ruta) => {
        const permisos = (ruta.handle as { permisos?: string[] } | undefined)?.permisos;

        return permisos?.length ? { element: <RutaProtegida permisos={permisos} />, children: [ruta] } : ruta;
    });
}

const rutasPrivadas: RouteObject[] = proteger([
    ...rutasInicio,
    ...rutasOferta,
    ...rutasMisCursos,
    ...rutasCuenta,
    ...rutasPagos,
    ...rutasAnalitica,
    ...rutasReportes,
    ...rutasUsuarios,
    ...rutasCatalogo,
    ...rutasCohortes,
    ...rutasMatriculas,
    ...rutasBitacora,
]);

const enrutador = createBrowserRouter(
    [
        {
            // Visitantes: mismo layout publico que el diseno original.
            element: <LayoutPublico />,
            children: [
                ...rutasPublicasInicio,
                {
                    element: <SoloInvitados />,
                    children: [{ path: '/login', element: <LoginPage /> }, ...rutasPublicasCuenta],
                },
            ],
        },
        {
            element: <RutaProtegida />,
            children: [
                {
                    element: <AppLayout />,
                    children: [...rutasPrivadas, { path: '*', element: <PaginaNoEncontrada /> }],
                },
            ],
        },
    ],
    { basename: config.rutaBase },
);

export function AppRouter() {
    return <RouterProvider router={enrutador} />;
}
