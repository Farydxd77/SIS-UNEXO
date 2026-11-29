import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Alerta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, validar } from '@/lib/validacion';
import type { DatosModulo, Modulo } from '../tipos';
import { esquemaModulo, normalizarMonto } from '../validacion';

type ErroresModulo = Partial<Record<keyof DatosModulo, string>>;

interface Props {
    modulo?: Modulo | null;
    textoGuardar: string;
    rutaCancelar: string;
    /** Debajo de los botones (crear: "Nace en estado borrador..."). */
    pie?: ReactNode;
    alGuardar: (datos: DatosModulo) => Promise<void>;
}

export function datosDeModulo(modulo?: Modulo | null): DatosModulo {
    return {
        codigo: modulo?.codigo ?? '',
        nombre: modulo?.nombre ?? '',
        descripcion: modulo?.descripcion ?? '',
        requisitos: modulo?.requisitos ?? '',
        temario: modulo?.temario ?? '',
        horas: modulo ? String(modulo.horas ?? '') : '',
        precio: modulo?.precio === null || modulo?.precio === undefined ? '' : String(modulo.precio),
        se_oferta_por_separado: modulo?.se_oferta_por_separado ?? true,
    };
}

/** El <form> de modulos/create y modulos/edit con los campos de modulos/campos. */
export function FormularioModulo({ modulo, textoGuardar, rutaCancelar, pie, alGuardar }: Props) {
    const [datos, setDatos] = useState<DatosModulo>(() => datosDeModulo(modulo));
    const [errores, setErrores] = useState<ErroresModulo>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const cambiar = <K extends keyof DatosModulo>(campo: K, valor: DatosModulo[K]) => {
        setDatos((actual) => ({ ...actual, [campo]: valor }));
        setErrores((actual) => ({ ...actual, [campo]: undefined }));
    };

    const enviar = async (evento: FormEvent) => {
        evento.preventDefault();
        const { se_oferta_por_separado: _suelto, ...textos } = datos;
        const encontrados = validar(textos, esquemaModulo());
        setErrores(encontrados);
        setErrorGeneral(null);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            await alGuardar({ ...datos, codigo: datos.codigo.trim().toUpperCase(), precio: normalizarMonto(datos.precio) });
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(delServidor as ErroresModulo);
            setErrorGeneral(Object.keys(delServidor).length > 0 ? null : mensajeDeError(error));
            setEnviando(false);
        }
    };

    const clase = (campo: keyof DatosModulo, base = 'form-control') => `${base}${errores[campo] ? ' is-invalid' : ''}`;
    const error = (campo: keyof DatosModulo) => (errores[campo] ? <div className="invalid-feedback">{errores[campo]}</div> : null);

    return (
        <form onSubmit={enviar} noValidate>
            {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

            <div className="row">
                <div className="col-md-3 mb-3">
                    <label htmlFor="codigo" className="form-label">
                        Código <span className="text-danger">*</span>
                    </label>
                    <input
                        type="text"
                        name="codigo"
                        id="codigo"
                        required
                        value={datos.codigo}
                        onChange={(e) => cambiar('codigo', e.target.value)}
                        className={clase('codigo', 'form-control text-uppercase')}
                    />
                    {error('codigo')}
                    <div className="form-text">Ej: SQL-01</div>
                </div>

                <div className="col-md-9 mb-3">
                    <label htmlFor="nombre" className="form-label">
                        Nombre <span className="text-danger">*</span>
                    </label>
                    <input type="text" name="nombre" id="nombre" required value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} className={clase('nombre')} />
                    {error('nombre')}
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="descripcion" className="form-label">
                    Descripción
                </label>
                <textarea
                    name="descripcion"
                    id="descripcion"
                    rows={2}
                    value={datos.descripcion}
                    onChange={(e) => cambiar('descripcion', e.target.value)}
                    className={clase('descripcion')}
                />
                {error('descripcion')}
                <div className="form-text">Opcional. Es el texto que verán los interesados en la oferta.</div>
            </div>

            <div className="mb-3">
                <label htmlFor="requisitos" className="form-label">
                    Requisitos
                </label>
                <textarea
                    name="requisitos"
                    id="requisitos"
                    rows={2}
                    value={datos.requisitos}
                    onChange={(e) => cambiar('requisitos', e.target.value)}
                    className={clase('requisitos')}
                />
                {error('requisitos')}
                <div className="form-text">
                    <strong>Informativos.</strong> Se muestran al inscribirse pero nunca bloquean la matrícula.
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="temario" className="form-label">
                    Temario
                </label>
                <textarea
                    name="temario"
                    id="temario"
                    rows={6}
                    value={datos.temario}
                    onChange={(e) => cambiar('temario', e.target.value)}
                    className={clase('temario', 'form-control font-monospace')}
                />
                {error('temario')}
                <div className="form-text">Un tema por línea. El sistema no almacena material de clase, solo el temario.</div>
            </div>

            <div className="row">
                <div className="col-md-4 mb-3">
                    <label htmlFor="horas" className="form-label">
                        Horas <span className="text-danger">*</span>
                    </label>
                    <input type="number" name="horas" id="horas" min={1} required value={datos.horas} onChange={(e) => cambiar('horas', e.target.value)} className={clase('horas')} />
                    {error('horas')}
                </div>

                <div className="col-md-4 mb-3">
                    <label htmlFor="precio" className="form-label">
                        Precio <span className="text-danger">*</span>
                    </label>
                    <div className="input-group has-validation">
                        <span className="input-group-text">Bs</span>
                        <input
                            type="number"
                            name="precio"
                            id="precio"
                            step="0.01"
                            min={0}
                            required
                            value={datos.precio}
                            onChange={(e) => cambiar('precio', e.target.value)}
                            className={clase('precio')}
                        />
                        {error('precio')}
                    </div>
                </div>

                <div className="col-md-4 mb-3">
                    <label className="form-label d-block">Venta suelta</label>
                    <div className="form-check form-switch mt-2">
                        <input
                            type="checkbox"
                            name="se_oferta_por_separado"
                            value="1"
                            role="switch"
                            id="se_oferta_por_separado"
                            className="form-check-input"
                            checked={datos.se_oferta_por_separado}
                            onChange={(e) => cambiar('se_oferta_por_separado', e.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="se_oferta_por_separado">
                            Se puede tomar sin el programa
                        </label>
                    </div>
                </div>
            </div>

            <div className="d-flex gap-2">
                <button type="submit" className="btn btn-unexo" disabled={enviando}>
                    {textoGuardar}
                </button>
                <Link to={rutaCancelar} className="btn btn-outline-secondary">
                    Cancelar
                </Link>
            </div>
            {pie}
        </form>
    );
}
