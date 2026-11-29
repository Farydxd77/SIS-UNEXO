import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Boton, Campo, Cargando, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearFecha } from '@/lib/formato';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { cuentaApi } from '@/cuenta/api';

interface FormularioTelefono extends Record<string, string> {
    telefono: string;
}

/** "Mi cuenta": datos oficiales (solo lectura) y edicion del telefono. */
export function CuentaPage() {
    const { refrescar } = useAuth();
    const { datos: cuenta, cargando, error, recargar } = useConsulta(() => cuentaApi.ver(), []);
    const [editando, setEditando] = useState(false);
    const [formulario, setFormulario] = useState<FormularioTelefono>({ telefono: '' });
    const [errores, setErrores] = useState<Errores<FormularioTelefono>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [exito, setExito] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);

    const empezarEdicion = () => {
        setFormulario({ telefono: cuenta?.telefono ?? '' });
        setErrores({});
        setErrorGeneral(null);
        setExito(null);
        setEditando(true);
    };

    const guardar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(formulario, { telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)] });
        if (!encontrados.telefono && !/^[0-9+()\-\s]+$/.test(formulario.telefono.trim())) {
            encontrados.telefono = 'El teléfono solo admite números, espacios y los signos + - ( ).';
        }
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setGuardando(true);
        try {
            await cuentaApi.actualizarTelefono(formulario.telefono.trim());
            setEditando(false);
            setExito('Teléfono actualizado.');
            recargar();
            await refrescar();
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setGuardando(false);
        }
    };

    if (cargando && !cuenta) {
        return <Cargando />;
    }

    if (error || !cuenta) {
        return <Alerta tipo="peligro">{error ?? 'No se pudo cargar tu cuenta.'}</Alerta>;
    }

    const filas: [string, string][] = [
        ['Nombre', cuenta.nombre_completo],
        ['Documento', cuenta.documento ?? '—'],
        ['Correo', cuenta.email],
        ['Correo institucional', cuenta.correo_institucional ?? '—'],
        ['Roles', cuenta.roles.join(', ') || 'Sin rol'],
        ['Cuenta creada', cuenta.creado ? formatearFecha(cuenta.creado.slice(0, 10)) : '—'],
    ];

    return (
        <>
            <EncabezadoPagina titulo="Mi cuenta" descripcion="Tus datos personales y de acceso." />

            <div className="grid max-w-4xl gap-4 lg:grid-cols-[2fr_1fr]">
                <Tarjeta titulo="Datos personales">
                    {exito && (
                        <div className="mb-4">
                            <Alerta tipo="exito">{exito}</Alerta>
                        </div>
                    )}

                    <dl className="divide-y divide-borde">
                        {filas.map(([etiqueta, valor]) => (
                            <div key={etiqueta} className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                                <dt className="text-texto-suave">{etiqueta}</dt>
                                <dd className="font-medium break-words sm:col-span-2">{valor}</dd>
                            </div>
                        ))}

                        <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                            <dt className="text-texto-suave">Teléfono</dt>
                            <dd className="sm:col-span-2">
                                {editando ? (
                                    <form onSubmit={guardar} noValidate className="space-y-3">
                                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                                        <Campo
                                            etiqueta="Nuevo teléfono"
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="tel"
                                            required
                                            maxLength={30}
                                            value={formulario.telefono}
                                            error={errores.telefono}
                                            onChange={(e) => setFormulario({ telefono: e.target.value })}
                                            autoFocus
                                        />
                                        <div className="flex flex-wrap gap-2">
                                            <Boton type="submit" cargando={guardando}>
                                                Guardar
                                            </Boton>
                                            <Boton type="button" variante="secundario" onClick={() => setEditando(false)} disabled={guardando}>
                                                Cancelar
                                            </Boton>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-medium">{cuenta.telefono ?? '—'}</span>
                                        <Boton variante="secundario" onClick={empezarEdicion}>
                                            Editar teléfono
                                        </Boton>
                                    </div>
                                )}
                            </dd>
                        </div>
                    </dl>

                    <p className="mt-4 text-sm text-texto-suave">
                        Tu nombre, documento y correo son datos oficiales: si alguno es incorrecto, pide al administrador que lo corrija.
                    </p>
                </Tarjeta>

                <Tarjeta titulo="Seguridad">
                    <p className="mb-4 text-sm text-texto-suave">Cambia tu contraseña periódicamente y no la compartas con nadie.</p>
                    <Link
                        to="/cuenta/password"
                        className="inline-flex items-center justify-center rounded-tema bg-primario px-4 py-2 font-semibold text-primario-texto hover:opacity-90"
                    >
                        Cambiar contraseña
                    </Link>
                </Tarjeta>
            </div>
        </>
    );
}
