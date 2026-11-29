export function Cargando({ texto = 'Cargando…', pantallaCompleta = false }: { texto?: string; pantallaCompleta?: boolean }) {
    return (
        <div role="status" className={`d-flex align-items-center justify-content-center gap-2 text-secondary ${pantallaCompleta ? 'min-vh-100' : 'py-5'}`}>
            <span className="spinner-border spinner-border-sm text-primary" aria-hidden />
            <span>{texto}</span>
        </div>
    );
}
