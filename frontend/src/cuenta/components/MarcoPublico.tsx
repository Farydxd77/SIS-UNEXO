import type { ReactNode } from 'react';
import { config } from '@/lib/config';
import { PanelPreferencias } from '@/shared/components/PanelPreferencias';
import { Footer } from '@/shared/layout/Footer';

/** Marco de las pantallas sin sesion (mismo aspecto que el login). */
export function MarcoPublico({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-fondo font-tema text-texto">
            <div className="flex justify-end p-4">
                <PanelPreferencias />
            </div>

            <main className="flex flex-1 items-center justify-center px-4 pb-16">
                <div className="w-full max-w-sm space-y-5 rounded-tema border border-borde bg-superficie p-8 shadow-lg">
                    <div className="text-center">
                        <p className="text-3xl font-extrabold text-primario">{config.nombreApp}</p>
                        <h1 className="mt-2 text-lg font-semibold">{titulo}</h1>
                    </div>
                    {children}
                </div>
            </main>

            <Footer />
        </div>
    );
}
