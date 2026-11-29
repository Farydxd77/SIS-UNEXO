import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Boton, Campo, Selector, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearMoneda } from '@/lib/formato';
import { hayErrores, validar, type Errores } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi, programasApi } from '../api';
import type { ElementoEstructura, Modulo, Programa } from '../tipos';
import { esquemaModulo, normalizarMonto } from '../validacion';
import { InsigniaEstado } from './InsigniaEstado';

interface Elemento {
    clave: string;
    id: number | null;
    codigo: string;
    nombre: string;
    horas: number;
    precio: number | null;
    tieneInscritos: boolean;
    modulo: Modulo | null;
}

interface NuevoModulo extends Record<string, string> {
    codigo: string;
    nombre: string;
    horas: string;
    precio: string;
}

const nuevoVacio: NuevoModulo = { codigo: '', nombre: '', horas: '', precio: '' };

function desdePrograma(programa: Programa): Elemento[] {
    return (programa.modulos ?? []).map((modulo) => ({
        clave: `m-${modulo.id}`,
        id: modulo.id,
        codigo: modulo.codigo,
        nombre: modulo.nombre,
        horas: modulo.horas,
        precio: modulo.precio,
        tieneInscritos: Boolean(modulo.tiene_inscritos),
        modulo,
    }));
}

function aEnvio(lista: Elemento[]): ElementoEstructura[] {
    return lista.map((e) => (e.id !== null ? { id: e.id } : { codigo: e.codigo, nombre: e.nombre, horas: e.horas, precio: e.precio ?? 0 }));
}

interface Props {
    programa: Programa;
    alGuardar: (programa: Programa, mensaje: string) => void;
}

/**
 * Estructura del programa (programa_modulo): agregar modulos existentes o
 * nuevos, quitarlos y cambiar su orden. Se guarda todo junto.
 */
export function EstructuraPrograma({ programa, alGuardar }: Props) {
    const [lista, setLista] = useState<Elemento[]>(() => desdePrograma(programa));
    const [elegido, setElegido] = useState('');
    const [nuevo, setNuevo] = useState<NuevoModulo>(nuevoVacio);
    const [erroresNuevo, setErroresNuevo] = useState<Errores<NuevoModulo>>({});
    const [mostrarNuevo, setMostrarNuevo] = useState(false);
    const [erroresServidor, setErroresServidor] = useState<Record<string, string>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);
    const opciones = useConsulta(() => modulosApi.opciones(), [programa.id]);

    useEffect(() => {
        setLista(desdePrograma(programa));
        setErroresServidor({});
    }, [programa]);

    const original = useMemo(() => JSON.stringify(aEnvio(desdePrograma(programa))), [programa]);
    const hayCambios = JSON.stringify(aEnvio(lista)) !== original;

    const disponibles = (opciones.datos ?? []).filter((m) => !lista.some((e) => e.id === m.id));

    const mover = (indice: number, salto: -1 | 1) => {
        setLista((actual) => {
            const copia = [...actual];
            [copia[indice], copia[indice + salto]] = [copia[indice + salto], copia[indice]];
            return copia;
        });
    };

    const quitar = (indice: number) => setLista((actual) => actual.filter((_, i) => i !== indice));

    const agregarExistente = () => {
        const modulo = disponibles.find((m) => String(m.id) === elegido);
        if (!modulo) {
            return;
        }
        setLista((actual) => [
            ...actual,
            { clave: `m-${modulo.id}`, id: modulo.id, codigo: modulo.codigo, nombre: modulo.nombre, horas: modulo.horas, precio: modulo.precio, tieneInscritos: false, modulo },
        ]);
        setElegido('');
    };

    const agregarNuevo = (evento: FormEvent) => {
        evento.preventDefault();
        const encontrados = validar(nuevo, esquemaModulo());
        const codigo = nuevo.codigo.trim().toUpperCase();
        if (!encontrados.codigo && lista.some((e) => e.codigo.toUpperCase() === codigo)) {
            encontrados.codigo = 'Ya hay un módulo con ese código en la lista.';
        }
        if (!encontrados.codigo && (opciones.datos ?? []).some((m) => m.codigo.toUpperCase() === codigo)) {
            encontrados.codigo = `Ya existe un módulo con el código ${codigo}. Elígelo de la lista de existentes.`;
        }
        setErroresNuevo(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setLista((actual) => [
            ...actual,
            {
                clave: `n-${codigo}-${Date.now()}`,
                id: null,
                codigo,
                nombre: nuevo.nombre.trim(),
                horas: Number(nuevo.horas),
                precio: Number(normalizarMonto(nuevo.precio)),
                tieneInscritos: false,
                modulo: null,
            },
        ]);
        setNuevo(nuevoVacio);
        setMostrarNuevo(false);
    };

    const guardar = async () => {
        setGuardando(true);
        setErrorGeneral(null);
        setErroresServidor({});
        try {
            const respuesta = await programasApi.guardarEstructura(programa.id, aEnvio(lista));
            opciones.recargar();
            alGuardar(respuesta.data, respuesta.message);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErroresServidor(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(error));
            }
        } finally {
            setGuardando(false);
        }
    };

    const errorDeFila = (indice: number) =>
        Object.entries(erroresServidor).find(([campo]) => campo.startsWith(`modulos.${indice}.`))?.[1];

    return (
        <Tarjeta
            titulo={`Módulos del programa (${lista.length})`}
            acciones={
                <div className="flex gap-2">
                    {hayCambios && (
                        <Boton variante="secundario" onClick={() => setLista(desdePrograma(programa))} disabled={guardando}>
                            Descartar
                        </Boton>
                    )}
                    <Boton onClick={guardar} cargando={guardando} disabled={!hayCambios}>
                        Guardar estructura
                    </Boton>
                </div>
            }
        >
            <div className="space-y-4">
                {hayCambios && <Alerta tipo="aviso">Tienes cambios sin guardar en la lista de módulos.</Alerta>}
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                {erroresServidor.modulos && <Alerta tipo="peligro">{erroresServidor.modulos}</Alerta>}

                {lista.length === 0 ? (
                    <p className="rounded-tema border border-dashed border-borde px-4 py-6 text-center text-texto-suave">
                        Este programa todavía no tiene módulos. Agrégalos abajo en el orden en que se dictan.
                    </p>
                ) : (
                    <ol className="divide-y divide-borde rounded-tema border border-borde" aria-label="Módulos en orden">
                        {lista.map((elemento, indice) => (
                            <li key={elemento.clave} className="flex flex-col gap-2 bg-superficie px-3 py-3 sm:flex-row sm:items-center">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-superficie-2 font-bold text-texto" aria-hidden>
                                    {indice + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-texto">
                                        <span className="font-mono">{elemento.codigo}</span> · {elemento.nombre}
                                    </p>
                                    <p className="flex flex-wrap items-center gap-2 text-sm text-texto-suave">
                                        <span>{elemento.horas} h</span>
                                        <span>{elemento.precio === null ? '—' : formatearMoneda(elemento.precio)}</span>
                                        {elemento.modulo ? (
                                            <InsigniaEstado estado={elemento.modulo.estado_comercial} etiqueta={elemento.modulo.estado_etiqueta} />
                                        ) : (
                                            <span className="text-aviso">Nuevo (se crea al guardar, en borrador)</span>
                                        )}
                                        {elemento.tieneInscritos && <span className="text-aviso">Con alumnos inscritos</span>}
                                    </p>
                                    {errorDeFila(indice) && (
                                        <p role="alert" className="text-sm text-peligro">
                                            {errorDeFila(indice)}
                                        </p>
                                    )}
                                </div>
                                <div className="flex gap-1">
                                    <Boton
                                        variante="fantasma"
                                        className="px-2 py-1"
                                        disabled={indice === 0}
                                        onClick={() => mover(indice, -1)}
                                        aria-label={`Subir ${elemento.nombre}`}
                                        title="Subir"
                                    >
                                        ↑
                                    </Boton>
                                    <Boton
                                        variante="fantasma"
                                        className="px-2 py-1"
                                        disabled={indice === lista.length - 1}
                                        onClick={() => mover(indice, 1)}
                                        aria-label={`Bajar ${elemento.nombre}`}
                                        title="Bajar"
                                    >
                                        ↓
                                    </Boton>
                                    <Boton
                                        variante="fantasma"
                                        className="px-2 py-1 text-peligro"
                                        disabled={elemento.tieneInscritos}
                                        onClick={() => quitar(indice)}
                                        aria-label={`Quitar ${elemento.nombre}`}
                                        title={elemento.tieneInscritos ? 'No se puede quitar: tiene alumnos inscritos' : 'Quitar'}
                                    >
                                        Quitar
                                    </Boton>
                                    {elemento.id !== null && (
                                        <Link to={`/catalogo/modulos/${elemento.id}`} className="rounded-tema px-2 py-1 text-sm text-primario hover:underline">
                                            Ver
                                        </Link>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ol>
                )}

                <div className="grid gap-3 rounded-tema bg-superficie-2 p-3 sm:grid-cols-[1fr_auto] sm:items-end">
                    <Selector
                        etiqueta="Agregar un módulo existente"
                        vacio={opciones.cargando ? 'Cargando módulos…' : disponibles.length ? 'Elige un módulo' : 'No hay más módulos disponibles'}
                        opciones={disponibles.map((m) => ({ valor: m.id, texto: `${m.codigo} · ${m.nombre} (${m.horas} h)` }))}
                        value={elegido}
                        onChange={(e) => setElegido(e.target.value)}
                    />
                    <Boton variante="secundario" onClick={agregarExistente} disabled={!elegido}>
                        Agregar al final
                    </Boton>
                </div>
                {opciones.error && <Alerta tipo="peligro">{opciones.error}</Alerta>}

                {mostrarNuevo ? (
                    <form onSubmit={agregarNuevo} noValidate className="space-y-3 rounded-tema border border-borde p-3" aria-label="Nuevo módulo para el programa">
                        <p className="font-semibold">Crear un módulo nuevo y agregarlo</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Campo etiqueta="Código" required maxLength={50} value={nuevo.codigo} error={erroresNuevo.codigo} onChange={(e) => setNuevo({ ...nuevo, codigo: e.target.value.toUpperCase() })} />
                            <Campo etiqueta="Nombre" required maxLength={255} value={nuevo.nombre} error={erroresNuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
                            <Campo etiqueta="Horas" required inputMode="numeric" value={nuevo.horas} error={erroresNuevo.horas} onChange={(e) => setNuevo({ ...nuevo, horas: e.target.value })} />
                            <Campo etiqueta="Precio (Bs)" required inputMode="decimal" value={nuevo.precio} error={erroresNuevo.precio} onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })} />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Boton
                                type="button"
                                variante="secundario"
                                onClick={() => {
                                    setMostrarNuevo(false);
                                    setErroresNuevo({});
                                }}
                            >
                                Cancelar
                            </Boton>
                            <Boton type="submit">Agregar a la lista</Boton>
                        </div>
                    </form>
                ) : (
                    <Boton variante="fantasma" onClick={() => setMostrarNuevo(true)}>
                        + Crear un módulo nuevo
                    </Boton>
                )}
            </div>
        </Tarjeta>
    );
}
