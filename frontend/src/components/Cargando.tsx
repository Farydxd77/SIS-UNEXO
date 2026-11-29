export function Cargando({ texto = 'Cargando…', pantallaCompleta = false }: { texto?: string; pantallaCompleta?: boolean }) {
    return (
        <div
            role="status"
            className={`flex items-center justify-center gap-3 text-texto-suave ${pantallaCompleta ? 'min-h-screen' : 'py-10'}`}
        >
            <span className="size-6 animate-spin rounded-full border-4 border-primario border-t-transparent" aria-hidden />
            <span>{texto}</span>
        </div>
    );
}
