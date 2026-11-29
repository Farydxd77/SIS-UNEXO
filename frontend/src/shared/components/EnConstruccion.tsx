import { EncabezadoPagina } from './EncabezadoPagina';

/** Marcador temporal mientras se migra una pantalla. */
export function EnConstruccion({ titulo, descripcion }: { titulo: string; descripcion: string }) {
    return (
        <>
            <EncabezadoPagina titulo={titulo} descripcion={descripcion} />
            <div className="alert alert-info">Esta sección se está migrando. Muy pronto estará disponible aquí.</div>
        </>
    );
}
