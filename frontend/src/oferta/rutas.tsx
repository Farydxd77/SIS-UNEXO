import type { RouteObject } from 'react-router-dom';
import { InscribirmePage } from './pages/InscribirmePage';
import { OfertaPage } from './pages/OfertaPage';
import { ResultadoInscripcionPage } from './pages/ResultadoInscripcionPage';

/** Rutas de la feature "oferta" (relativas al layout privado). */
export const rutas: RouteObject[] = [
    { path: 'oferta', element: <OfertaPage />, handle: { permisos: ['oferta.ver'] } },
    // Inscripcion en linea (el estudiante paga y queda matriculado).
    { path: 'oferta/inscribirme', element: <InscribirmePage />, handle: { permisos: ['pagos.propios'] } },
    { path: 'inscripcion/resultado', element: <ResultadoInscripcionPage />, handle: { permisos: ['pagos.propios'] } },
];
