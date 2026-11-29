import { Link } from 'react-router-dom';

export function PaginaNoEncontrada() {
    return (
        <div className="text-center py-5">
            <p className="display-4 fw-bold text-unexo mb-0">404</p>
            <h2 className="mt-2">No encontramos esta página</h2>
            <p className="text-secondary">Revisa la dirección o vuelve a tu área personal.</p>
            <Link to="/area-personal" className="btn btn-primary">
                Ir a mi área personal
            </Link>
        </div>
    );
}
