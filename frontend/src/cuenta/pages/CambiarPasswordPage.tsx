import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Boton, Campo, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, type Errores } from '@/lib/validacion';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { cuentaApi, erroresPasswordNueva, type CambioPassword } from '@/cuenta/api';

type Formulario = CambioPassword & Record<string, string>;

/**
 * Cambio de contraseña. Tambien es la pantalla obligatoria del primer
 * ingreso (RN 1.7): RutaProtegida redirige aqui mientras este pendiente.
 */
export function CambiarPasswordPage() {
    const { usuario, refrescar } = useAuth();
    const navegar = useNavigate();
    const [datos, setDatos] = useState<Formulario>({ password_actual: '', password: '', password_confirmation: '' });
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const obligatorio = Boolean(usuario?.debe_cambiar_password);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados: Errores<Formulario> = { ...erroresPasswordNueva(datos.password, datos.password_confirmation) };
        if (datos.password_actual === '') {
            encontrados.password_actual = 'Debes escribir tu contraseña actual.';
        } else if (!encontrados.password && datos.password === datos.password_actual) {
            encontrados.password = 'La nueva contraseña debe ser distinta de la actual.';
        }
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            await cuentaApi.cambiarPassword(datos);
            await refrescar();
            navegar('/area-personal', { replace: true });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
            setEnviando(false);
        }
    };

    return (
        <>
            <EncabezadoPagina titulo="Cambiar contraseña" descripcion="Elige una contraseña nueva de al menos 8 caracteres." />

            <Tarjeta className="max-w-lg">
                <form onSubmit={alEnviar} noValidate className="space-y-4">
                    {obligatorio && (
                        <Alerta tipo="aviso">Por seguridad, debes cambiar la contraseña que te asignaron antes de seguir usando el sistema.</Alerta>
                    )}
                    {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                    <Campo
                        etiqueta="Contraseña actual"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={datos.password_actual}
                        error={errores.password_actual}
                        onChange={(e) => setDatos({ ...datos, password_actual: e.target.value })}
                    />
                    <Campo
                        etiqueta="Nueva contraseña"
                        type="password"
                        autoComplete="new-password"
                        required
                        ayuda="Mínimo 8 caracteres."
                        value={datos.password}
                        error={errores.password}
                        onChange={(e) => setDatos({ ...datos, password: e.target.value })}
                    />
                    <Campo
                        etiqueta="Repite la nueva contraseña"
                        type="password"
                        autoComplete="new-password"
                        required
                        value={datos.password_confirmation}
                        error={errores.password_confirmation}
                        onChange={(e) => setDatos({ ...datos, password_confirmation: e.target.value })}
                    />

                    <div className="flex flex-wrap gap-2">
                        <Boton type="submit" cargando={enviando}>
                            Guardar contraseña
                        </Boton>
                        {!obligatorio && (
                            <Boton type="button" variante="secundario" onClick={() => navegar('/cuenta')} disabled={enviando}>
                                Cancelar
                            </Boton>
                        )}
                    </div>
                </form>
            </Tarjeta>
        </>
    );
}
