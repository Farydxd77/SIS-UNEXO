import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Tarjeta } from '@/components';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';

/** Pantalla de bienvenida: accesos directos a lo que el rol puede usar. */
export function InicioPage() {
    const { usuario, menu } = useAuth();
    const accesos = menu.filter((item) => item.ruta !== '/');

    return (
        <>
            <EncabezadoPagina titulo={`¡Hola, ${usuario?.nombre ?? ''}!`} descripcion="¿Qué quieres hacer hoy?" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {accesos.map((item) => (
                    <Link key={item.ruta} to={item.ruta} className="group">
                        <Tarjeta className="h-full transition group-hover:border-primario">
                            <p className="text-3xl" aria-hidden>
                                {item.icono}
                            </p>
                            <p className="mt-2 font-bold text-texto group-hover:text-primario">{item.texto}</p>
                        </Tarjeta>
                    </Link>
                ))}
            </div>
        </>
    );
}
