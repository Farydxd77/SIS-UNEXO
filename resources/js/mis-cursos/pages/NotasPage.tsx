import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, Boton, Cargando, Insignia, Tabla, type Columna } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { cursosApi, mensajeDelServidor } from '@/mis-cursos/api';
import type { FilaPlanilla, Planilla } from '@/mis-cursos/tipos';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';

/** RN 4.11: nota entre 0 y 100, hasta 2 decimales. Vacio = todavia sin cargar. */
function validarNota(valor: string): string | null {
    if (valor.trim() === '') {
        return null;
    }
    if (!/^\d+([.,]\d{1,2})?$/.test(valor.trim())) {
        return 'La nota debe ser un número (hasta 2 decimales).';
    }
    const nota = Number(valor.trim().replace(',', '.'));
    return nota < 0 || nota > 100 ? 'Cada nota debe estar entre 0 y 100.' : null;
}

/** Planilla de notas del grupo: el docente carga las activas; el admin tambien corrige finalizadas. */
export function NotasPage() {
    const { id = '' } = useParams();
    const [planilla, setPlanilla] = useState<Planilla | null>(null);
    const [notas, setNotas] = useState<Record<number, string>>({});
    const [errores, setErrores] = useState<Record<number, string>>({});
    const [cargando, setCargando] = useState(true);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [exito, setExito] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setErrorCarga(null);
        try {
            const datos = await cursosApi.planilla(id);
            setPlanilla(datos);
            setNotas(Object.fromEntries(datos.matriculas.map((m) => [m.id, m.nota_final !== null ? String(m.nota_final) : ''])));
            setErrores({});
        } catch (error) {
            setErrorCarga(mensajeDelServidor(error));
        } finally {
            setCargando(false);
        }
    }, [id]);

    useEffect(() => {
        void cargar();
    }, [cargar]);

    const cambiarNota = (matriculaId: number, valor: string) => {
        setNotas((n) => ({ ...n, [matriculaId]: valor }));
        setErrores((e) => {
            const mensaje = validarNota(valor);
            const { [matriculaId]: _, ...resto } = e;
            return mensaje ? { ...resto, [matriculaId]: mensaje } : resto;
        });
    };

    const alGuardar = async (evento: FormEvent) => {
        evento.preventDefault();
        if (!planilla) {
            return;
        }
        setErrorGeneral(null);
        setExito(null);

        const editables = planilla.matriculas.filter((m) => m.editable);
        const encontrados: Record<number, string> = {};
        for (const m of editables) {
            const mensaje = validarNota(notas[m.id] ?? '');
            if (mensaje) {
                encontrados[m.id] = mensaje;
            }
        }
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) {
            setErrorGeneral('Corrige las notas marcadas antes de guardar.');
            return;
        }

        const envio = Object.fromEntries(
            editables.map((m) => {
                const valor = (notas[m.id] ?? '').trim();
                return [m.id, valor === '' ? null : Number(valor.replace(',', '.'))];
            }),
        );

        setGuardando(true);
        try {
            const resultado = await cursosApi.guardarNotas(id, envio);
            await cargar();
            setExito(resultado.message);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            const porMatricula: Record<number, string> = {};
            for (const [campo, mensaje] of Object.entries(delServidor)) {
                const coincide = /^notas\.(\d+)$/.exec(campo);
                if (coincide) {
                    porMatricula[Number(coincide[1])] = mensaje;
                }
            }
            setErrores(porMatricula);
            setErrorGeneral(Object.keys(delServidor).length > 0 ? (delServidor.notas ?? 'Revisa las notas marcadas.') : mensajeDelServidor(error));
        } finally {
            setGuardando(false);
        }
    };

    if (cargando && !planilla) {
        return <Cargando />;
    }

    if (errorCarga || !planilla) {
        return (
            <div className="space-y-4">
                <Alerta tipo="peligro">{errorCarga ?? 'No se pudo cargar la planilla.'}</Alerta>
                <Link to={`/grupos/${id}`} className="text-primario hover:underline">
                    Volver al grupo
                </Link>
            </div>
        );
    }

    const columnas: Columna<FilaPlanilla>[] = [
        {
            titulo: 'Alumno',
            celda: (m) => (
                <div>
                    <p className="font-semibold">{m.nombre_completo}</p>
                    <p className="text-xs text-texto-suave">{m.documento ?? '—'}</p>
                </div>
            ),
        },
        {
            titulo: 'Estado',
            celda: (m) => <Insignia tono={m.estado === 'activa' ? 'exito' : 'primario'}>{m.estado_etiqueta}</Insignia>,
        },
        {
            titulo: 'Nota (0 a 100)',
            celda: (m) => (
                <div className="flex flex-col gap-1">
                    <label htmlFor={`nota-${m.id}`} className="sr-only">
                        Nota de {m.nombre_completo}
                    </label>
                    <input
                        id={`nota-${m.id}`}
                        type="text"
                        inputMode="decimal"
                        disabled={!m.editable}
                        value={notas[m.id] ?? ''}
                        onChange={(e) => cambiarNota(m.id, e.target.value)}
                        aria-invalid={Boolean(errores[m.id])}
                        aria-describedby={errores[m.id] ? `nota-${m.id}-error` : undefined}
                        placeholder="Sin nota"
                        className={`w-28 rounded-tema border bg-superficie px-3 py-1.5 text-texto disabled:opacity-60 ${errores[m.id] ? 'border-peligro' : 'border-borde'}`}
                    />
                    {errores[m.id] && (
                        <p id={`nota-${m.id}-error`} role="alert" className="text-xs text-peligro">
                            {errores[m.id]}
                        </p>
                    )}
                </div>
            ),
        },
        {
            titulo: 'Resultado',
            celda: (m) => {
                const valor = (notas[m.id] ?? '').trim();
                if (valor === '' || validarNota(valor)) {
                    return <span className="text-texto-suave">—</span>;
                }
                const aprueba = Number(valor.replace(',', '.')) >= planilla.nota_minima;
                return <span className={`font-semibold ${aprueba ? 'text-exito' : 'text-peligro'}`}>{aprueba ? 'Aprobado' : 'Reprobado'}</span>;
            },
        },
    ];

    const hayEditables = planilla.matriculas.some((m) => m.editable);

    return (
        <>
            <EncabezadoPagina
                titulo="Registro de notas"
                descripcion={`${planilla.grupo.nombre} · ${planilla.grupo.estado_etiqueta} · Docente: ${planilla.grupo.docente ?? 'sin asignar'}`}
                acciones={
                    <Link to={`/grupos/${planilla.grupo.id}`} className="inline-flex items-center rounded-tema border border-borde bg-superficie-2 px-4 py-2 font-semibold text-texto hover:bg-borde/60">
                        Volver al grupo
                    </Link>
                }
            />

            <form onSubmit={alGuardar} noValidate className="space-y-4">
                <Alerta>
                    Se aprueba con {planilla.nota_minima} o más. Deja vacío lo que aún no calificas. Cuando todas las matrículas activas tengan nota, pasan a
                    finalizada.
                    {planilla.es_admin && ' Como administrador también puedes corregir notas ya finalizadas.'}
                </Alerta>

                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                {exito && <Alerta tipo="exito">{exito}</Alerta>}

                <Tabla columnas={columnas} filas={planilla.matriculas} clave={(m) => m.id} vacio="No hay alumnos con matrícula activa en este grupo." />

                {hayEditables && (
                    <div className="flex justify-end">
                        <Boton type="submit" cargando={guardando}>
                            Guardar notas
                        </Boton>
                    </div>
                )}
            </form>
        </>
    );
}
