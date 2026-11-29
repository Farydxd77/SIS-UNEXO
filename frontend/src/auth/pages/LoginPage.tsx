import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Logo } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';

interface Formulario extends Record<string, string> {
    email: string;
    password: string;
}

/** Pantalla de acceso: mismo diseno que auth/login.blade.php. */
export function LoginPage() {
    const { iniciarSesion } = useAuth();
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const [datos, setDatos] = useState<Formulario>({ email: '', password: '' });
    const [recordarme, setRecordarme] = useState(false);
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    // Mensaje que deja RestablecerPasswordPage al volver al login.
    const mensajeExito = (ubicacion.state as { mensaje?: string } | null)?.mensaje ?? null;

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        // 1) Validacion en el cliente.
        const encontrados = validar(datos, {
            email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
            password: [reglas.requerido('La contraseña'), reglas.maximo('La contraseña', 255)],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        // 2) El servidor valida de nuevo y responde 422 con mensajes en español.
        setEnviando(true);
        try {
            const usuario = await iniciarSesion({ ...datos, recordarme });
            const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? (usuario.rol === 'administrador' ? '/dashboard' : '/area-personal');
            navegar(destino, { replace: true });
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(error));
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <div className="acceso">
            <div className="panel-marca">
                <Logo variante="vertical" alto={120} lema tono="claro" />
                <div>
                    <p className="fw-semibold text-white mb-1">Sistema académico de formación continua</p>
                    <p>Programas, cohortes, matrículas y notas en un solo lugar. Clases en vivo por Meet.</p>
                </div>
            </div>

            <div className="panel-form">
                <h1>Iniciar sesión</h1>
                <p className="text-secondary mb-4">Ingresa con tu correo y contraseña.</p>

                {mensajeExito && !errorGeneral && <Alerta tipo="exito">{mensajeExito}</Alerta>}
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <form onSubmit={alEnviar} noValidate>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">
                            Correo electrónico
                        </label>
                        <input
                            type="email"
                            className={`form-control ${errores.email ? 'is-invalid' : ''}`}
                            id="email"
                            name="email"
                            value={datos.email}
                            onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                            autoComplete="username"
                            aria-invalid={Boolean(errores.email)}
                            aria-describedby={errores.email ? 'email-error' : undefined}
                            required
                            autoFocus
                        />
                        {errores.email && (
                            <div id="email-error" className="invalid-feedback">
                                {errores.email}
                            </div>
                        )}
                    </div>

                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">
                            Contraseña
                        </label>
                        <input
                            type="password"
                            className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                            id="password"
                            name="password"
                            value={datos.password}
                            onChange={(e) => setDatos({ ...datos, password: e.target.value })}
                            autoComplete="current-password"
                            aria-invalid={Boolean(errores.password)}
                            aria-describedby={errores.password ? 'password-error' : undefined}
                            required
                        />
                        {errores.password && (
                            <div id="password-error" className="invalid-feedback">
                                {errores.password}
                            </div>
                        )}
                    </div>

                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <div className="form-check">
                            <input type="checkbox" className="form-check-input" id="recordarme" checked={recordarme} onChange={(e) => setRecordarme(e.target.checked)} />
                            <label className="form-check-label" htmlFor="recordarme">
                                Recordarme
                            </label>
                        </div>
                        <Link to="/password/olvidada">¿Olvidaste tu contraseña?</Link>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
                        {enviando && <span className="spinner-border spinner-border-sm me-2" aria-hidden />}
                        Acceder
                    </button>
                </form>
            </div>
        </div>
    );
}
