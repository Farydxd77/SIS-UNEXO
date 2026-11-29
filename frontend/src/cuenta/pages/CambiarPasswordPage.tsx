import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, type Errores } from '@/lib/validacion';
import { cuentaApi, erroresPasswordNueva, type CambioPassword } from '@/cuenta/api';

type Formulario = CambioPassword & Record<string, string>;

/**
 * Cambio de contraseña: mismo diseno que perfil/password.blade.php. Tambien
 * es la pantalla obligatoria del primer ingreso (RN 1.7).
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
        }
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const mensaje = await cuentaApi.cambiarPassword(datos);
            await refrescar();
            navegar('/area-personal', { replace: true, state: { exito: mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
            setEnviando(false);
        }
    };

    const campo = (nombre: keyof CambioPassword, etiqueta: string, autoComplete: string, ayuda?: string) => (
        <div className="mb-3">
            <label htmlFor={nombre} className="form-label">
                {etiqueta}
            </label>
            <input
                type="password"
                name={nombre}
                id={nombre}
                required
                autoComplete={autoComplete}
                value={datos[nombre]}
                onChange={(e) => setDatos({ ...datos, [nombre]: e.target.value })}
                aria-invalid={Boolean(errores[nombre])}
                aria-describedby={errores[nombre] ? `${nombre}-error` : undefined}
                className={`form-control ${errores[nombre] ? 'is-invalid' : ''}`}
            />
            {errores[nombre] && (
                <div id={`${nombre}-error`} className="invalid-feedback">
                    {errores[nombre]}
                </div>
            )}
            {ayuda && <div className="form-text">{ayuda}</div>}
        </div>
    );

    return (
        <div className="row justify-content-center">
            <div className="col-md-5">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">Cambiar contraseña</h5>
                    </div>
                    <div className="card-body">
                        {obligatorio && (
                            <div className="alert alert-warning small">
                                Es tu primer ingreso. Debes cambiar la contraseña temporal antes de poder usar el sistema.
                            </div>
                        )}
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            {campo('password_actual', 'Contraseña actual', 'current-password')}
                            {campo('password', 'Nueva contraseña', 'new-password', 'Mínimo 8 caracteres.')}
                            {campo('password_confirmation', 'Repetir la nueva', 'new-password')}

                            <button type="submit" className="btn btn-unexo w-100" disabled={enviando}>
                                {enviando && <span className="spinner-border spinner-border-sm me-2" aria-hidden />}
                                Guardar
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
