import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Boton, Campo, Cargando, Modal, Tabla, Tarjeta, type Columna } from '@/components';
import { cohortesApi, gruposApi } from '@/cohortes/api';
import { CambioDeEstado } from '@/cohortes/components/CambioDeEstado';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { resumenHorarios } from '@/cohortes/horarios';
import type { Grupo } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearFecha } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

type Aviso = { tipo: 'exito' | 'peligro'; texto: string } | null;

export function CohorteDetallePage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const mensajeInicial = (ubicacion.state as { mensaje?: string } | null)?.mensaje;
    const [aviso, setAviso] = useState<Aviso>(mensajeInicial ? { tipo: 'exito', texto: mensajeInicial } : null);
    const [renombrando, setRenombrando] = useState(false);
    const [nombre, setNombre] = useState('');
    const [errorNombre, setErrorNombre] = useState<string | undefined>();
    const [guardando, setGuardando] = useState(false);
    const [eliminando, setEliminando] = useState(false);
    const { datos, cargando, error, recargar } = useConsulta(() => cohortesApi.obtener(id), [id]);

    const notificar = (texto: string, tipo: 'exito' | 'peligro') => {
        setAviso({ tipo, texto });
        if (tipo === 'exito') {
            recargar();
        }
    };

    if (cargando && !datos) {
        return <Cargando />;
    }
    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos la cohorte.'}</Alerta>;
    }

    const cohorte = datos.data;
    const resumen = datos.resumen;
    const cerrada = cohorte.estado === 'finalizado' || cohorte.estado === 'cancelado';

    const guardarNombre = async (evento: FormEvent) => {
        evento.preventDefault();
        if (nombre.trim() === '') {
            setErrorNombre('El nombre de la edición es obligatorio.');
            return;
        }
        if (nombre.length > 255) {
            setErrorNombre('El nombre no puede superar los 255 caracteres.');
            return;
        }
        setGuardando(true);
        try {
            const respuesta = await cohortesApi.renombrar(cohorte.id, nombre);
            setRenombrando(false);
            notificar(respuesta.mensaje, 'exito');
        } catch (e) {
            setErrorNombre(erroresDeCampo(e).nombre ?? mensajeDeError(e));
        } finally {
            setGuardando(false);
        }
    };

    const eliminar = async () => {
        setEliminando(true);
        try {
            await cohortesApi.eliminar(cohorte.id);
            navegar('/cohortes');
        } catch (e) {
            setAviso({ tipo: 'peligro', texto: mensajeDeError(e) });
        } finally {
            setEliminando(false);
        }
    };

    const columnas: Columna<Grupo>[] = [
        {
            titulo: 'Grupo',
            celda: (g) => (
                <div>
                    <p className="font-semibold">{g.nombre}</p>
                    <p className="text-xs text-texto-suave">{g.modulo?.codigo}</p>
                </div>
            ),
        },
        { titulo: 'Fechas', celda: (g) => `${formatearFecha(g.fecha_inicio)} – ${formatearFecha(g.fecha_fin)}` },
        { titulo: 'Docente', celda: (g) => g.docente?.nombre_completo ?? <span className="text-aviso">Sin docente</span> },
        { titulo: 'Horario', celda: (g) => resumenHorarios(g.horarios) },
        { titulo: 'Meet', celda: (g) => (g.enlace_meet ? <span className="text-exito">Asignado</span> : <span className="text-aviso">Falta</span>) },
        { titulo: 'Inscritos', celda: (g) => `${g.inscritos ?? 0} / ${g.cupo_minimo}` },
        { titulo: 'Estado', celda: (g) => <InsigniaEstado estado={g.estado} etiqueta={g.estado_etiqueta} /> },
        {
            titulo: 'Acciones',
            className: 'min-w-[16rem]',
            celda: (g) => (
                <div className="flex flex-col gap-2">
                    {g.editable && (
                        <Link to={`/grupos/${g.id}/editar`} state={{ volverA: `/cohortes/${cohorte.id}` }} className="font-semibold text-primario hover:underline">
                            Editar grupo
                        </Link>
                    )}
                    <CambioDeEstado
                        nombre={g.nombre}
                        transiciones={g.transiciones}
                        cambiar={async (estado) => (await gruposApi.cambiarEstado(g.id, estado)).mensaje}
                        alTerminar={notificar}
                    />
                </div>
            ),
        },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo={cohorte.nombre}
                descripcion={cohorte.programa ? `${cohorte.programa.codigo} — ${cohorte.programa.nombre}` : undefined}
                acciones={
                    <div className="flex flex-wrap gap-2">
                        <Link to="/cohortes" className="rounded-tema border border-borde bg-superficie-2 px-4 py-2 font-semibold text-texto hover:bg-borde/60">
                            Volver
                        </Link>
                        {!cerrada && (
                            <Link to={`/cohortes/${cohorte.id}/asignar`} className="rounded-tema bg-primario px-4 py-2 font-semibold text-primario-texto hover:opacity-90">
                                Asignar docentes y Meet
                            </Link>
                        )}
                    </div>
                }
            />

            <div className="space-y-6">
                {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Tarjeta>
                        <p className="text-sm text-texto-suave">Estado</p>
                        <div className="mt-1">
                            <InsigniaEstado estado={cohorte.estado} etiqueta={cohorte.estado_etiqueta} />
                        </div>
                    </Tarjeta>
                    <Tarjeta>
                        <p className="text-sm text-texto-suave">Fechas</p>
                        <p className="font-semibold">
                            {formatearFecha(cohorte.fecha_inicio)} – {formatearFecha(cohorte.fecha_fin)}
                        </p>
                    </Tarjeta>
                    <Tarjeta>
                        <p className="text-sm text-texto-suave">Grupos listos (docente y horario)</p>
                        <p className="text-2xl font-bold">
                            {resumen.grupos_listos} / {resumen.total_grupos}
                        </p>
                    </Tarjeta>
                    <Tarjeta>
                        <p className="text-sm text-texto-suave">Inscritos vigentes</p>
                        <p className="text-2xl font-bold">{resumen.total_inscritos}</p>
                    </Tarjeta>
                </div>

                <Tarjeta
                    titulo="Acciones de la cohorte"
                    acciones={
                        <div className="flex flex-wrap gap-2">
                            <Boton
                                variante="secundario"
                                onClick={() => {
                                    setNombre(cohorte.nombre);
                                    setErrorNombre(undefined);
                                    setRenombrando(true);
                                }}
                            >
                                Renombrar
                            </Boton>
                            {cohorte.estado === 'planificado' && (
                                <Boton variante="fantasma" cargando={eliminando} onClick={eliminar}>
                                    Eliminar
                                </Boton>
                            )}
                        </div>
                    }
                >
                    {cerrada ? (
                        <p className="text-texto-suave">La cohorte está cerrada y ya no cambia de estado.</p>
                    ) : (
                        <CambioDeEstado
                            nombre={cohorte.nombre}
                            transiciones={cohorte.transiciones}
                            cambiar={async (estado) => (await cohortesApi.cambiarEstado(cohorte.id, estado)).mensaje}
                            alTerminar={notificar}
                        />
                    )}
                </Tarjeta>

                <Tarjeta titulo="Línea de tiempo de grupos">
                    <Tabla columnas={columnas} filas={cohorte.grupos ?? []} clave={(g) => g.id} vacio="Esta cohorte no tiene grupos." />
                </Tarjeta>
            </div>

            <Modal
                abierto={renombrando}
                titulo="Renombrar cohorte"
                alCerrar={() => setRenombrando(false)}
                pie={
                    <>
                        <Boton type="button" variante="secundario" onClick={() => setRenombrando(false)}>
                            Cancelar
                        </Boton>
                        <Boton type="submit" form="form-renombrar" cargando={guardando}>
                            Guardar
                        </Boton>
                    </>
                }
            >
                <form id="form-renombrar" onSubmit={guardarNombre} noValidate>
                    <Campo
                        etiqueta="Nombre de la edición"
                        required
                        value={nombre}
                        error={errorNombre}
                        onChange={(e) => setNombre(e.target.value)}
                        ayuda="El programa y las fechas no cambian: los grupos se ajustan uno a uno."
                    />
                </form>
            </Modal>
        </>
    );
}
