import type { Paginado } from '@/api/tipos';

/** Paginacion de Bootstrap, como los links() de Laravel en las vistas Blade. */
export function Paginacion({ meta, alCambiar }: { meta: Paginado<unknown>['meta']; alCambiar: (pagina: number) => void }) {
    if (meta.last_page <= 1) {
        return null;
    }

    const paginas = Array.from({ length: meta.last_page }, (_, i) => i + 1).filter(
        (n) => n === 1 || n === meta.last_page || Math.abs(n - meta.current_page) <= 2,
    );

    return (
        <nav aria-label="Paginación" className="mt-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <small className="text-secondary">
                Mostrando {meta.from} a {meta.to} de {meta.total} resultados
            </small>
            <ul className="pagination mb-0">
                <li className={`page-item ${meta.current_page <= 1 ? 'disabled' : ''}`}>
                    <button type="button" className="page-link" onClick={() => alCambiar(meta.current_page - 1)} aria-label="Anterior">
                        &laquo;
                    </button>
                </li>
                {paginas.map((n, i) => (
                    <li key={n} className={`page-item ${n === meta.current_page ? 'active' : ''}`}>
                        {i > 0 && n - paginas[i - 1] > 1 && <span className="page-link disabled">…</span>}
                        <button type="button" className="page-link" aria-current={n === meta.current_page ? 'page' : undefined} onClick={() => alCambiar(n)}>
                            {n}
                        </button>
                    </li>
                ))}
                <li className={`page-item ${meta.current_page >= meta.last_page ? 'disabled' : ''}`}>
                    <button type="button" className="page-link" onClick={() => alCambiar(meta.current_page + 1)} aria-label="Siguiente">
                        &raquo;
                    </button>
                </li>
            </ul>
        </nav>
    );
}
