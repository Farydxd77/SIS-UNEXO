import { Alerta, Cargando } from '@/components';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { TarjetaPrograma } from '@/oferta/components/TarjetaPrograma';
import { useCatalogo } from '@/oferta/hooks/useCatalogo';

export function OfertaPage() {
    const { catalogo, error, cargando } = useCatalogo();

    return (
        <>
            <EncabezadoPagina titulo="Oferta académica" descripcion="Programas con inscripciones abiertas." />

            {cargando && <Cargando />}
            {error && <Alerta tipo="peligro">{error}</Alerta>}

            {catalogo && catalogo.programas.length === 0 && <Alerta>Por ahora no hay programas abiertos.</Alerta>}

            {catalogo && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {catalogo.programas.map((programa) => (
                        <TarjetaPrograma key={programa.id} programa={programa} />
                    ))}
                </div>
            )}
        </>
    );
}
