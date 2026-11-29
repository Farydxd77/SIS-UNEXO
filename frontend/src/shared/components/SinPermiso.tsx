import { Link } from 'react-router-dom';

export function SinPermiso() {
    return (
        <div className="text-center py-5">
            <i className="bi bi-shield-lock display-4 text-secondary" aria-hidden />
            <h2 className="mt-3">No tienes permiso para ver esta sección</h2>
            <p className="text-secondary">Si crees que es un error, comunícate con el administrador.</p>
            <Link to="/area-personal" className="btn btn-primary">
                Volver a mi área personal
            </Link>
        </div>
    );
}
