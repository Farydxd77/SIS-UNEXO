import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores, type Regla } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi, usuariosApi } from '@/usuarios/api';
import { mayusculaInicial } from '@/usuarios/formato';
import type { DatosUsuario, UsuarioAdmin } from '@/usuarios/tipos';

const VACIO: DatosUsuario = {
    name: '',
    apellidos: '',
    documento: '',
    email: '',
    correo_institucional: '',
    telefono: '',
    password: '',
    password_confirmation: '',
    rol: '',
    activo: '1',
};

function desdeUsuario(usuario: UsuarioAdmin): DatosUsuario {
    return {
        name: usuario.nombre,
        apellidos: usuario.apellidos ?? '',
        documento: usuario.documento,
        email: usuario.email,
        correo_institucional: usuario.correo_institucional ?? '',
        telefono: usuario.telefono ?? '',
        password: '',
        password_confirmation: '',
        rol: usuario.rol_id ? String(usuario.rol_id) : '',
        activo: usuario.activo ? '1' : '0',
    };
}

/** El servidor responde "rol_id"; en el formulario son los radios "rol". */
function adaptarErroresServidor(errores: Record<string, string>): Errores<DatosUsuario> {
    const adaptados: Record<string, string> = {};
    for (const [campo, mensaje] of Object.entries(errores)) {
        const destino = campo === 'rol_id' ? 'rol' : campo;
        adaptados[destino] ??= mensaje;
    }

    return adaptados as Errores<DatosUsuario>;
}

const coincide =
    (otra: () => string): Regla =>
    (valor) =>
        valor !== otra() ? 'Las contraseñas no coinciden.' : null;

/**
 * Replica usuarios/create.blade.php y usuarios/edit.blade.php (con usuarios/campos.blade.php).
 * /usuarios/nuevo crea; /usuarios/:id/editar edita.
 */
export function UsuarioFormularioPage() {
    const { id } = useParams();
    const editando = id !== undefined;
    const navegar = useNavigate();

    const { datos: usuario, cargando, error: errorCarga } = useConsulta('usuarios.detalle', () => (editando ? usuariosApi.obtener(Number(id)) : Promise.resolve(null)), [id]);
    const { datos: roles } = useConsulta('roles.opciones', () => rolesApi.opciones(), []);

    const [datos, setDatos] = useState<DatosUsuario>(VACIO);
    const [errores, setErrores] = useState<Errores<DatosUsuario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setDatos(usuario ? desdeUsuario(usuario) : VACIO);
    }, [usuario]);

    const cambiar = (campo: keyof DatosUsuario) => (e: ChangeEvent<HTMLInputElement>) => setDatos((previo) => ({ ...previo, [campo]: e.target.value }));

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const passwordObligatoria = !editando || datos.password !== '';
        const encontrados = validar(datos, {
            name: [reglas.requerido('El nombre'), reglas.maximo('El nombre', 255)],
            apellidos: [reglas.requerido('Los apellidos'), reglas.maximo('Los apellidos', 255)],
            documento: [reglas.requerido('El número de documento'), reglas.maximo('El documento', 30)],
            email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
            correo_institucional: [reglas.correo(), reglas.maximo('El correo institucional', 255)],
            telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)],
            password: passwordObligatoria ? [reglas.requerido('La contraseña'), reglas.minimo('La contraseña', 8)] : [],
            password_confirmation: passwordObligatoria ? [coincide(() => datos.password)] : [],
            rol: [reglas.requerido('El rol')],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = editando ? await usuariosApi.actualizar(Number(id), datos) : await usuariosApi.crear(datos);
            navegar('/usuarios', { state: { exito: respuesta.message } });
        } catch (e) {
            const delServidor = adaptarErroresServidor(erroresDeCampo(e));
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setEnviando(false);
        }
    };

    if (errorCarga) {
        return <Alerta tipo="peligro">{errorCarga}</Alerta>;
    }
    if (editando && (cargando || !usuario)) {
        return <Cargando />;
    }

    const campoTexto = (campo: 'name' | 'apellidos' | 'documento' | 'telefono' | 'email', etiqueta: string, tipo = 'text') => (
        <div className="col-md-6 mb-3">
            <label htmlFor={campo} className="form-label">
                {etiqueta} <span className="text-danger">*</span>
            </label>
            <input
                type={tipo}
                className={`form-control ${errores[campo] ? 'is-invalid' : ''}`}
                id={campo}
                name={campo}
                value={datos[campo]}
                onChange={cambiar(campo)}
                required
            />
            {errores[campo] && <div className="invalid-feedback">{errores[campo]}</div>}
        </div>
    );

    return (
        <div className="row justify-content-center">
            <div className="col-lg-9">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h4 className="mb-0">{editando ? `Editar: ${usuario?.nombre_completo}` : 'Nuevo usuario'}</h4>
                    </div>
                    <div className="card-body">
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            <div className="row">
                                {campoTexto('name', 'Nombres')}
                                {campoTexto('apellidos', 'Apellidos')}
                            </div>

                            <div className="row">
                                {campoTexto('documento', 'Documento / Carnet')}
                                {campoTexto('telefono', 'Teléfono')}
                            </div>

                            <div className="row">
                                {campoTexto('email', 'Correo personal', 'email')}

                                <div className="col-md-6 mb-3">
                                    <label htmlFor="correo_institucional" className="form-label">
                                        Correo institucional <span className="text-secondary small">(opcional)</span>
                                    </label>
                                    <input
                                        type="email"
                                        className={`form-control ${errores.correo_institucional ? 'is-invalid' : ''}`}
                                        id="correo_institucional"
                                        name="correo_institucional"
                                        value={datos.correo_institucional}
                                        onChange={cambiar('correo_institucional')}
                                    />
                                    {errores.correo_institucional && <div className="invalid-feedback">{errores.correo_institucional}</div>}
                                </div>
                            </div>

                            <hr />

                            <div className="row">
                                <div className="col-md-6 mb-3">
                                    <label htmlFor="password" className="form-label">
                                        Contraseña{' '}
                                        {editando ? <span className="text-secondary small">(dejala vacía para no cambiarla)</span> : <span className="text-danger">*</span>}
                                    </label>
                                    <input
                                        type="password"
                                        className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                                        id="password"
                                        name="password"
                                        autoComplete="new-password"
                                        value={datos.password}
                                        onChange={cambiar('password')}
                                        required={!editando}
                                    />
                                    {errores.password && <div className="invalid-feedback">{errores.password}</div>}
                                </div>

                                <div className="col-md-6 mb-3">
                                    <label htmlFor="password_confirmation" className="form-label">
                                        Repetir contraseña
                                    </label>
                                    <input
                                        type="password"
                                        className={`form-control ${errores.password_confirmation ? 'is-invalid' : ''}`}
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        autoComplete="new-password"
                                        value={datos.password_confirmation}
                                        onChange={cambiar('password_confirmation')}
                                        required={!editando}
                                    />
                                    {errores.password_confirmation && <div className="invalid-feedback">{errores.password_confirmation}</div>}
                                </div>
                            </div>

                            <hr />

                            <div className="mb-3">
                                <label className="form-label">Rol</label>
                                <div className="border rounded p-3">
                                    {roles && roles.length > 0 ? (
                                        roles.map((rol) => (
                                            <div key={rol.id} className="form-check">
                                                <input
                                                    type="radio"
                                                    className="form-check-input"
                                                    id={`rol_${rol.id}`}
                                                    name="rol"
                                                    value={rol.id}
                                                    checked={datos.rol === String(rol.id)}
                                                    onChange={cambiar('rol')}
                                                />
                                                <label className="form-check-label" htmlFor={`rol_${rol.id}`}>
                                                    {mayusculaInicial(rol.nombre)}
                                                    {rol.descripcion && <span className="text-secondary small"> - {rol.descripcion}</span>}
                                                </label>
                                            </div>
                                        ))
                                    ) : roles ? (
                                        <p className="text-secondary mb-0">
                                            No hay roles creados. <Link to="/roles/nuevo">Crea el primero</Link>.
                                        </p>
                                    ) : (
                                        <span className="text-secondary small">Cargando roles…</span>
                                    )}
                                </div>
                                {errores.rol && <div className="text-danger small mt-1">{errores.rol}</div>}
                            </div>

                            <div className="form-check form-switch mb-3">
                                <input
                                    type="checkbox"
                                    className="form-check-input"
                                    role="switch"
                                    id="activo"
                                    name="activo"
                                    value="1"
                                    checked={datos.activo === '1'}
                                    onChange={(e) => setDatos((previo) => ({ ...previo, activo: e.target.checked ? '1' : '0' }))}
                                />
                                <label className="form-check-label" htmlFor="activo">
                                    Cuenta activa (puede iniciar sesión)
                                </label>
                                {errores.activo && <div className="text-danger small mt-1">{errores.activo}</div>}
                            </div>

                            <div className="d-flex gap-2">
                                <button type="submit" className="btn btn-primary" disabled={enviando}>
                                    {editando ? 'Actualizar' : 'Guardar'}
                                </button>
                                <Link to="/usuarios" className="btn btn-outline-secondary">
                                    Cancelar
                                </Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
