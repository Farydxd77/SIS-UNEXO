import { Link } from 'react-router-dom';

export function PaginaNoEncontrada() {
    return (
        <div className="mx-auto max-w-lg py-16 text-center">
            <p className="text-5xl font-extrabold text-primario">404</p>
            <h1 className="mt-4 text-2xl font-bold">No encontramos esta página</h1>
            <p className="mt-2 text-texto-suave">Revisa la dirección o vuelve al inicio.</p>
            <Link to="/" className="mt-6 inline-block font-semibold text-primario underline">
                Volver al inicio
            </Link>
        </div>
    );
}
