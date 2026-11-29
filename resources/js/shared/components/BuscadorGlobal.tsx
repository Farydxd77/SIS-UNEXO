import { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';

/**
 * Busqueda predictiva del header.
 * Hoy sugiere secciones del menu; el paso siguiente es sumar los resultados
 * de GET /api/v1/buscar?q= (programas, modulos, usuarios, matriculas).
 */
export function BuscadorGlobal() {
    const { menu } = useAuth();
    const navegar = useNavigate();
    const idLista = useId();
    const [texto, setTexto] = useState('');
    const [resaltado, setResaltado] = useState(0);

    const sugerencias = useMemo(() => {
        const consulta = normalizar(texto);
        if (consulta.length < 2) {
            return [];
        }

        return menu.filter((item) => normalizar(item.texto).includes(consulta)).slice(0, 6);
    }, [menu, texto]);

    const ir = (ruta: string) => {
        setTexto('');
        navegar(ruta);
    };

    return (
        <div className="relative w-full max-w-md">
            <label htmlFor={`${idLista}-campo`} className="sr-only">
                Buscar en el sistema
            </label>
            <input
                id={`${idLista}-campo`}
                type="search"
                role="combobox"
                aria-expanded={sugerencias.length > 0}
                aria-controls={idLista}
                aria-autocomplete="list"
                placeholder="🔍 Buscar programas, cursos, secciones…"
                value={texto}
                maxLength={100}
                onChange={(evento) => {
                    setTexto(evento.target.value);
                    setResaltado(0);
                }}
                onKeyDown={(evento) => {
                    if (evento.key === 'ArrowDown') {
                        evento.preventDefault();
                        setResaltado((i) => Math.min(i + 1, sugerencias.length - 1));
                    } else if (evento.key === 'ArrowUp') {
                        evento.preventDefault();
                        setResaltado((i) => Math.max(i - 1, 0));
                    } else if (evento.key === 'Enter' && sugerencias[resaltado]) {
                        evento.preventDefault();
                        ir(sugerencias[resaltado].ruta);
                    } else if (evento.key === 'Escape') {
                        setTexto('');
                    }
                }}
                className="w-full rounded-tema border border-borde bg-superficie-2 px-4 py-2 text-texto placeholder:text-texto-suave"
            />

            {sugerencias.length > 0 && (
                <ul id={idLista} role="listbox" className="absolute z-30 mt-1 w-full overflow-hidden rounded-tema border border-borde bg-superficie shadow-xl">
                    {sugerencias.map((item, indice) => (
                        <li
                            key={item.ruta}
                            role="option"
                            aria-selected={indice === resaltado}
                            onMouseDown={() => ir(item.ruta)}
                            onMouseEnter={() => setResaltado(indice)}
                            className={`cursor-pointer px-4 py-2 ${indice === resaltado ? 'bg-primario text-primario-texto' : 'text-texto'}`}
                        >
                            <span aria-hidden>{item.icono}</span> {item.texto}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function normalizar(valor: string): string {
    return valor
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
}
