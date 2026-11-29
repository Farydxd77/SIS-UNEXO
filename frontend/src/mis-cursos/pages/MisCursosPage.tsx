import { useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Cargando } from '@/components';
import { cursosApi } from '@/mis-cursos/api';
import { TarjetaCurso } from '@/mis-cursos/components/TarjetaCurso';
import type { Curso, FiltroMomento } from '@/mis-cursos/tipos';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

const FILTROS: { valor: FiltroMomento; texto: string }[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'en-progreso', texto: 'En progreso' },
    { valor: 'futuros', texto: 'Futuros' },
    { valor: 'pasados', texto: 'Pasados' },
];

function Seccion({ titulo, cursos, comoDocente = false, vacio }: { titulo: string; cursos: Curso[]; comoDocente?: boolean; vacio: string }) {
    return (
        <section className="mb-8" aria-label={titulo}>
            <h2 className="mb-3 text-xl font-bold">
                {titulo} <span className="text-base font-normal text-texto-suave">({cursos.length})</span>
            </h2>
            {cursos.length === 0 ? (
                <p className="text-texto-suave">{vacio}</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {cursos.map((curso) => (
                        <TarjetaCurso key={`${comoDocente ? 'd' : 'e'}-${curso.grupo.id}`} curso={curso} comoDocente={comoDocente} />
                    ))}
                </div>
            )}
        </section>
    );
}

export function MisCursosPage() {
    const [filtro, setFiltro] = useState<FiltroMomento>('todos');
    const [texto, setTexto] = useState('');
    const [buscar, setBuscar] = useState('');

    const { datos, cargando, error } = useConsulta(() => cursosApi.misCursos(filtro, buscar), [filtro, buscar]);

    const alBuscar = (evento: FormEvent) => {
        evento.preventDefault();
        setBuscar(texto);
    };

    const sinNada = datos && datos.cursando.length === 0 && datos.impartiendo.length === 0;

    return (
        <>
            <EncabezadoPagina titulo="Mis cursos" descripcion="Lo que cursas y lo que impartes." />

            <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div role="group" aria-label="Filtrar por momento" className="flex flex-wrap gap-2">
                    {FILTROS.map((f) => (
                        <Boton key={f.valor} type="button" variante={filtro === f.valor ? 'primario' : 'secundario'} aria-pressed={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
                            {f.texto}
                        </Boton>
                    ))}
                </div>
                <form onSubmit={alBuscar} role="search" className="flex items-end gap-2">
                    <Campo etiqueta="Buscar curso" placeholder="Módulo, código o programa" maxLength={100} value={texto} onChange={(e) => setTexto(e.target.value)} />
                    <Boton type="submit" variante="secundario">
                        Buscar
                    </Boton>
                </form>
            </div>

            {cargando && <Cargando />}
            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {sinNada && !cargando && <Alerta>No hay cursos para mostrar con ese filtro.</Alerta>}

            {datos && !cargando && !sinNada && (
                <>
                    {(datos.cursando.length > 0 || datos.impartiendo.length === 0) && (
                        <Seccion titulo="Cursando" cursos={datos.cursando} vacio="No estás inscrito en ningún curso." />
                    )}
                    {datos.impartiendo.length > 0 && <Seccion titulo="Impartiendo" cursos={datos.impartiendo} comoDocente vacio="No tienes grupos asignados." />}
                </>
            )}
        </>
    );
}
