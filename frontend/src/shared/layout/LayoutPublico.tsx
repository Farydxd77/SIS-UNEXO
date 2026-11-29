import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Logo } from '@/components';
import { MensajesFlash } from '@/shared/components/MensajesFlash';
import { PanelPreferencias } from '@/shared/components/PanelPreferencias';
import { Footer } from './Footer';

/**
 * Layout para visitantes (login, recuperar contrasena, pagina principal),
 * igual que la rama @else de layouts/app.blade.php.
 */
export function LayoutPublico() {
    const { pathname } = useLocation();
    const { estado } = useAuth();
    const esLogin = pathname === '/login';

    return (
        <>
            <div className="franja-marca" />

            {esLogin ? (
                <div className="d-flex justify-content-end px-3 pt-3">
                    <PanelPreferencias />
                </div>
            ) : (
                <header className="superior-publica">
                    <Link to="/" className="marca">
                        <Logo alto={44} />
                    </Link>
                    <div className="d-flex align-items-center gap-2">
                        <PanelPreferencias />
                        {estado === 'autenticado' ? (
                            <Link to="/area-personal" className="btn btn-primary">
                                <i className="bi bi-person-workspace me-1" />
                                Mi área personal
                            </Link>
                        ) : (
                            <Link to="/login" className="btn btn-primary">
                                <i className="bi bi-box-arrow-in-right me-1" />
                                Iniciar sesión
                            </Link>
                        )}
                    </div>
                </header>
            )}

            <main id="contenido" className="contenido mx-auto">
                <MensajesFlash />
                <Outlet />
            </main>

            <Footer />
        </>
    );
}
