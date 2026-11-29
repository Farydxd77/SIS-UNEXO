import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { config } from '@/lib/config';
import { BuscadorGlobal } from '@/shared/components/BuscadorGlobal';
import { PanelPreferencias } from '@/shared/components/PanelPreferencias';

export function Header({ alAbrirMenu }: { alAbrirMenu: () => void }) {
    const { usuario, cerrarSesion } = useAuth();

    return (
        <header className="sticky top-0 z-20 border-b border-borde bg-superficie/95 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3">
                <button type="button" onClick={alAbrirMenu} aria-label="Abrir menú" className="rounded-tema p-2 text-texto hover:bg-superficie-2 lg:hidden">
                    ☰
                </button>

                <Link to="/" className="shrink-0 text-xl font-extrabold tracking-tight text-primario">
                    {config.nombreApp}
                </Link>

                <div className="flex flex-1 justify-center">
                    <BuscadorGlobal />
                </div>

                <PanelPreferencias />

                {usuario && (
                    <div className="flex items-center gap-2">
                        <Link to="/cuenta" className="hidden text-right text-sm leading-tight md:block" title="Mi cuenta">
                            <span className="block font-semibold text-texto">{usuario.nombre_completo}</span>
                            <span className="block text-texto-suave capitalize">{usuario.roles.join(', ') || 'Sin rol'}</span>
                        </Link>
                        <button type="button" onClick={() => void cerrarSesion()} className="rounded-tema px-3 py-2 text-sm font-semibold text-peligro hover:bg-superficie-2">
                            Salir
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
