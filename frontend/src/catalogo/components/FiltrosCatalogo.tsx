import { useEffect, useState } from 'react';
import { Campo, Selector } from '@/components';
import { ESTADOS, type FiltrosCatalogo as Filtros } from '../tipos';

interface Props {
    filtros: Filtros;
    alCambiar: (filtros: Filtros) => void;
    placeholder: string;
}

/** Busqueda por codigo o nombre (con espera al teclear) y filtro de estado. */
export function FiltrosCatalogo({ filtros, alCambiar, placeholder }: Props) {
    const [texto, setTexto] = useState(filtros.buscar);

    useEffect(() => {
        if (texto === filtros.buscar) {
            return;
        }
        const espera = window.setTimeout(() => alCambiar({ ...filtros, buscar: texto, page: 1 }), 350);
        return () => window.clearTimeout(espera);
    }, [texto, filtros, alCambiar]);

    return (
        <div role="search" className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
            <Campo etiqueta="Buscar" type="search" placeholder={placeholder} maxLength={100} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Selector
                etiqueta="Estado"
                vacio="Todos"
                opciones={ESTADOS.map((estado) => ({ valor: estado.valor, texto: estado.texto }))}
                value={filtros.estado}
                onChange={(e) => alCambiar({ ...filtros, estado: e.target.value as Filtros['estado'], page: 1 })}
            />
        </div>
    );
}
