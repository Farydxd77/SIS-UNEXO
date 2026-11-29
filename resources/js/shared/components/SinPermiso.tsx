import { Link } from 'react-router-dom';

export function SinPermiso() {
    return (
        <div className="mx-auto max-w-lg py-16 text-center">
            <p className="text-5xl" aria-hidden>
                🔒
            </p>
            <h1 className="mt-4 text-2xl font-bold">No tienes permiso para ver esta sección</h1>
            <p className="mt-2 text-texto-suave">Si crees que es un error, comunícate con el administrador.</p>
            <Link to="/" className="mt-6 inline-block font-semibold text-primario underline">
                Volver al inicio
            </Link>
        </div>
    );
}
