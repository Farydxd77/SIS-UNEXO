import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Boton, Campo } from '@/components';
import { config } from '@/lib/config';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { PanelPreferencias } from '@/shared/components/PanelPreferencias';
import { Footer } from '@/shared/layout/Footer';

interface Formulario extends Record<string, string> {
    email: string;
    password: string;
}

export function LoginPage() {
    const { iniciarSesion } = useAuth();
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const [datos, setDatos] = useState<Formulario>({ email: '', password: '' });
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
            await iniciarSesion(datos);
            const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? '/';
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
        <div className="flex min-h-screen flex-col bg-fondo font-tema text-texto">
            <div className="flex justify-end p-4">
                <PanelPreferencias />
            </div>

            <main className="flex flex-1 items-center justify-center px-4 pb-16">
                <form onSubmit={alEnviar} noValidate className="w-full max-w-sm space-y-5 rounded-tema border border-borde bg-superficie p-8 shadow-lg">
                    <div className="text-center">
                        <p className="text-3xl font-extrabold text-primario">{config.nombreApp}</p>
                        <h1 className="mt-2 text-lg font-semibold">Inicia sesión</h1>
                    </div>

                    {mensajeExito && !errorGeneral && <Alerta tipo="exito">{mensajeExito}</Alerta>}
                    {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                    <Campo
                        etiqueta="Correo"
                        type="email"
                        autoComplete="username"
                        required
                        value={datos.email}
                        error={errores.email}
                        onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                    />
                    <Campo
                        etiqueta="Contraseña"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={datos.password}
                        error={errores.password}
                        onChange={(e) => setDatos({ ...datos, password: e.target.value })}
                    />

                    <Boton type="submit" cargando={enviando} className="w-full">
                        Entrar
                    </Boton>

                    <p className="text-center text-sm">
                        <Link to="/password/olvidada" className="font-semibold text-primario hover:underline">
                            ¿Olvidaste tu contraseña?
                        </Link>
                    </p>
                </form>
            </main>

            <Footer />
        </div>
    );
}
