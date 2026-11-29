import { useSearchParams } from 'react-router-dom';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { PestanaModulos } from '../components/PestanaModulos';
import { PestanaProgramas } from '../components/PestanaProgramas';

const PESTANAS = [
    { clave: 'programas', texto: 'Programas' },
    { clave: 'modulos', texto: 'Módulos' },
] as const;

type Pestana = (typeof PESTANAS)[number]['clave'];

export function CatalogoPage() {
    const [parametros, setParametros] = useSearchParams();
    const activa: Pestana = parametros.get('pestana') === 'modulos' ? 'modulos' : 'programas';

    return (
        <>
            <EncabezadoPagina titulo="Catálogo académico" descripcion="Programas, módulos y la estructura de cada programa." />

            <div role="tablist" aria-label="Secciones del catálogo" className="mb-5 flex gap-1 border-b border-borde">
                {PESTANAS.map((pestana) => {
                    const seleccionada = pestana.clave === activa;
                    return (
                        <button
                            key={pestana.clave}
                            type="button"
                            role="tab"
                            id={`pestana-${pestana.clave}`}
                            aria-selected={seleccionada}
                            aria-controls={`panel-${pestana.clave}`}
                            onClick={() => setParametros({ pestana: pestana.clave }, { replace: true })}
                            className={`-mb-px border-b-2 px-4 py-2 font-semibold transition ${
                                seleccionada ? 'border-primario text-primario' : 'border-transparent text-texto-suave hover:text-texto'
                            }`}
                        >
                            {pestana.texto}
                        </button>
                    );
                })}
            </div>

            <div role="tabpanel" id={`panel-${activa}`} aria-labelledby={`pestana-${activa}`}>
                {activa === 'programas' ? <PestanaProgramas /> : <PestanaModulos />}
            </div>
        </>
    );
}
