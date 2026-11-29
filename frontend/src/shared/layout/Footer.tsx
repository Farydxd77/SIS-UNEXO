import { useVisitasPagina } from '@/shared/hooks/useVisitasPagina';

/** Pie de TODAS las vistas (igual al original) con el contador de visitas de la pagina. */
export function Footer() {
    const visitas = useVisitasPagina();

    return (
        <footer className="pie">
            <span>
                <strong>UNEXO</strong> &middot; Unidad de Emprendimiento y Tecnología Avanzada
            </span>
            <span className="visitas" aria-live="polite">
                <i className="bi bi-eye me-1" aria-hidden />
                Visitas a esta página: <strong>{visitas === null ? '—' : visitas.toLocaleString('es-BO')}</strong>
            </span>
            <span>Formación continua &middot; {new Date().getFullYear()}</span>
        </footer>
    );
}
