import { Tarjeta } from '@/components';
import { EncabezadoPagina } from './EncabezadoPagina';

/**
 * Marcador de las pantallas cuya API REST todavia no esta expuesta.
 * Se reemplaza feature por feature a medida que se migra desde Blade.
 */
export function EnConstruccion({ titulo, descripcion }: { titulo: string; descripcion: string }) {
    return (
        <>
            <EncabezadoPagina titulo={titulo} descripcion={descripcion} />
            <Tarjeta>
                <p className="text-texto-suave">Esta sección se está migrando a la nueva API. Muy pronto estará disponible aquí.</p>
            </Tarjeta>
        </>
    );
}
