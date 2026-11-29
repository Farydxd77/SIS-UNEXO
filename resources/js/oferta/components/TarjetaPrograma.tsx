import type { ProgramaCatalogo } from '@/api/tipos';
import { Tarjeta } from '@/components';
import { formatearFecha, formatearMoneda } from '@/lib/formato';

export function TarjetaPrograma({ programa }: { programa: ProgramaCatalogo }) {
    const proximaCohorte = programa.cohortes[0];

    return (
        <Tarjeta
            titulo={programa.nombre}
            acciones={<span className="rounded-tema bg-superficie-2 px-2 py-1 text-xs font-semibold text-texto-suave">{programa.codigo}</span>}
            className="flex flex-col"
        >
            {programa.descripcion && <p className="mb-3 line-clamp-3 text-texto-suave">{programa.descripcion}</p>}

            <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                    <dt className="text-texto-suave">Módulos</dt>
                    <dd className="font-semibold">{programa.cantidad_modulos}</dd>
                </div>
                <div>
                    <dt className="text-texto-suave">Precio al contado</dt>
                    <dd className="font-semibold text-primario">{formatearMoneda(programa.precio_contado)}</dd>
                </div>
                <div className="col-span-2">
                    <dt className="text-texto-suave">Próxima cohorte</dt>
                    <dd className="font-semibold">
                        {proximaCohorte ? `${proximaCohorte.nombre} · inicia ${formatearFecha(proximaCohorte.fecha_inicio)}` : 'Sin fecha confirmada'}
                    </dd>
                </div>
            </dl>
        </Tarjeta>
    );
}
