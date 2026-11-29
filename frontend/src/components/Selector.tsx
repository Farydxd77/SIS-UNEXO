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
}

export function Selector({ etiqueta, opciones, error, vacio, id, className = '', ...resto }: Props) {
    const generado = useId();
    const idCampo = id ?? generado;

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            <label htmlFor={idCampo} className="text-sm font-semibold text-texto">
                {etiqueta}
                {resto.required && <span className="text-peligro"> *</span>}
            </label>
            <select
                {...resto}
                id={idCampo}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${idCampo}-error` : undefined}
                className={`rounded-tema border bg-superficie px-3 py-2 text-texto ${error ? 'border-peligro' : 'border-borde'}`}
            >
                {vacio !== undefined && <option value="">{vacio}</option>}
                {opciones.map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                        {opcion.texto}
                    </option>
                ))}
            </select>
            {error && (
                <p id={`${idCampo}-error`} role="alert" className="text-sm text-peligro">
                    {error}
                </p>
            )}
        </div>
    );
}
