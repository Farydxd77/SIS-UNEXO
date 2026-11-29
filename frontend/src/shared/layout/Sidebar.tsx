import { NavLink } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';

const TITULOS: Record<string, string> = {
    principal: 'Mi espacio',
    administracion: 'Administración',
};

/** Menu lateral renderizado con lo que devuelve GET /api/v1/menu (desde la base). */
export function Sidebar({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
    const { menu } = useAuth();
    const secciones = [...new Set(menu.map((item) => item.seccion))].sort((a, b) => (a === 'principal' ? -1 : b === 'principal' ? 1 : 0));

    return (
        <>
            {abierto && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={alCerrar} aria-hidden />}

            <aside
                className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-borde bg-superficie p-4 transition-transform lg:sticky lg:top-0 lg:z-0 lg:h-screen lg:translate-x-0 ${
                    abierto ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <nav aria-label="Menú principal" className="space-y-6">
                    {secciones.map((seccion) => (
                        <div key={seccion}>
                            <p className="mb-2 px-3 text-xs font-bold tracking-wider text-texto-suave uppercase">{TITULOS[seccion] ?? seccion}</p>
                            <ul className="space-y-1">
                                {menu
                                    .filter((item) => item.seccion === seccion)
                                    .map((item) => (
                                        <li key={item.ruta}>
                                            <NavLink
                                                to={item.ruta}
                                                end={item.ruta === '/' || item.ruta === '/pagos'}
                                                onClick={alCerrar}
                                                className={({ isActive }) =>
                                                    `flex items-center gap-3 rounded-tema px-3 py-2 font-medium ${
                                                        isActive ? 'bg-primario text-primario-texto' : 'text-texto hover:bg-superficie-2'
                                                    }`
                                                }
                                            >
                                                <span aria-hidden>{item.icono}</span>
                                                {item.texto}
                                            </NavLink>
                                        </li>
                                    ))}
                            </ul>
                        </div>
                    ))}
                </nav>
            </aside>
        </>
    );
}
