import { useId, type SelectHTMLAttributes } from 'react';

interface Opcion {
    valor: string | number;
    texto: string;
}

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
    etiqueta: string;
    opciones: Opcion[];
    error?: string;
    /** Texto de la opcion vacia; omitir para no mostrarla. */
    vacio?: string;
    /** Oculta la etiqueta visualmente (sigue disponible para lectores de pantalla). */
    etiquetaOculta?: boolean;
}

/** Select de Bootstrap (form-select) con etiqueta y error. */
export function Selector({ etiqueta, opciones, error, vacio, etiquetaOculta = false, id, className = 'mb-3', ...resto }: Props) {
    const generado = useId();
    const idCampo = id ?? generado;

    return (
        <div className={className}>
            <label htmlFor={idCampo} className={etiquetaOculta ? 'visually-hidden' : 'form-label'}>
                {etiqueta}
                {resto.required && <span className="text-danger"> *</span>}
            </label>
            <select {...resto} id={idCampo} aria-invalid={Boolean(error)} aria-describedby={error ? `${idCampo}-error` : undefined} className={`form-select ${error ? 'is-invalid' : ''}`}>
                {vacio !== undefined && <option value="">{vacio}</option>}
                {opciones.map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                        {opcion.texto}
                    </option>
                ))}
            </select>
            {error && (
                <div id={`${idCampo}-error`} className="invalid-feedback">
                    {error}
                </div>
            )}
        </div>
    );
}
