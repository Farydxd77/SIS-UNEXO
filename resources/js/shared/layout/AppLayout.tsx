import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

/** Esqueleto de la zona privada: header con buscador, menu lateral, contenido y footer. */
export function AppLayout() {
    const [menuAbierto, setMenuAbierto] = useState(false);

    return (
        <div className="flex min-h-screen bg-fondo font-tema text-texto">
            <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-tema focus:bg-primario focus:px-4 focus:py-2 focus:text-primario-texto">
                Saltar al contenido
            </a>

            <Sidebar abierto={menuAbierto} alCerrar={() => setMenuAbierto(false)} />

            <div className="flex min-w-0 flex-1 flex-col">
                <Header alAbrirMenu={() => setMenuAbierto(true)} />
                <main id="contenido" className="flex-1 p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
                <Footer />
            </div>
        </div>
    );
}
