import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { MensajesFlash } from '@/shared/components/MensajesFlash';
import { useNavegacion } from '@/shared/hooks/useNavegacion';
import { Footer } from './Footer';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

/**
 * Layout de la zona privada, igual que layouts/app.blade.php:
 * lateral + principal (superior, contenido con pestanas del area, pie).
 */
export function AppLayout() {
    const [menuAbierto, setMenuAbierto] = useState(false);
    const { areaActual, subActual } = useNavegacion();
    const { pathname, search } = useLocation();

    return (
        <>
            <a href="#contenido" className="visually-hidden-focusable position-absolute top-0 start-0 m-2 btn btn-primary" style={{ zIndex: 2000 }}>
                Saltar al contenido
            </a>

            <Sidebar abierto={menuAbierto} alCerrar={() => setMenuAbierto(false)} />

            <div className="principal">
                <Header alAbrirMenu={() => setMenuAbierto(true)} />

                <main id="contenido" className="contenido">
                    {areaActual && areaActual.hijos.length > 1 && (
                        <nav className="pestanas" aria-label="Páginas del área">
                            {areaActual.hijos.map((sub) => (
                                <NavLink key={sub.ruta} to={sub.ruta} className={() => (subActual?.ruta === sub.ruta ? 'active' : '')} aria-current={subActual?.ruta === sub.ruta && `${pathname}${search}` === sub.ruta ? 'page' : undefined}>
                                    {sub.texto}
                                </NavLink>
                            ))}
                        </nav>
                    )}

                    <MensajesFlash />

                    <Outlet />
                </main>

                <Footer />
            </div>
        </>
    );
}
