import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ESTADOS, type EstadoComercial, type FiltrosCatalogo as Filtros } from '../tipos';

/** Lee ?buscar=&estado=&page= de la URL, como el withQueryString() del original. */
export function useFiltrosCatalogo(): [Filtros, (filtros: Partial<Filtros>) => void] {
    const [parametros, setParametros] = useSearchParams();

    const filtros: Filtros = {
        buscar: parametros.get('buscar') ?? '',
        estado: (parametros.get('estado') ?? '') as '' | EstadoComercial,
        page: Number(parametros.get('page') ?? 1) || 1,
    };

    const cambiar = (nuevos: Partial<Filtros>) => {
        const combinados = { ...filtros, ...nuevos };
        const siguiente = new URLSearchParams();
        if (combinados.buscar) {
            siguiente.set('buscar', combinados.buscar);
        }
        if (combinados.estado) {
            siguiente.set('estado', combinados.estado);
        }
        if (combinados.page > 1) {
            siguiente.set('page', String(combinados.page));
        }
        setParametros(siguiente);
    };

    return [filtros, cambiar];
}

/** El formulario GET de busqueda de programas/index y modulos/index. */
export function FiltrosCatalogo({ filtros, alFiltrar, rutaLista }: { filtros: Filtros; alFiltrar: (filtros: Partial<Filtros>) => void; rutaLista: string }) {
    const [buscar, setBuscar] = useState(filtros.buscar);
    const [estado, setEstado] = useState(filtros.estado);

    useEffect(() => {
        setBuscar(filtros.buscar);
        setEstado(filtros.estado);
    }, [filtros.buscar, filtros.estado]);

    const enviar = (evento: FormEvent) => {
        evento.preventDefault();
        alFiltrar({ buscar: buscar.trim(), estado, page: 1 });
    };

    return (
        <form onSubmit={enviar} className="card card-body mb-3">
            <div className="row g-2">
                <div className="col-md-6">
                    <input
                        type="text"
                        name="buscar"
                        className="form-control"
                        placeholder="Buscar por nombre o código..."
                        value={buscar}
                        maxLength={100}
                        onChange={(e) => setBuscar(e.target.value)}
                    />
                </div>
                <div className="col-md-4">
                    <select name="estado" className="form-select" value={estado} onChange={(e) => setEstado(e.target.value as '' | EstadoComercial)}>
                        <option value="">-- Todos los estados --</option>
                        {ESTADOS.map((e) => (
                            <option key={e.valor} value={e.valor}>
                                {e.texto}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="col-md-2 d-flex gap-2">
                    <button className="btn btn-secondary flex-grow-1" type="submit">
                        Filtrar
                    </button>
                    {(filtros.buscar || filtros.estado) && (
                        <Link to={rutaLista} className="btn btn-outline-danger">
                            X
                        </Link>
                    )}
                </div>
            </div>
        </form>
    );
}
