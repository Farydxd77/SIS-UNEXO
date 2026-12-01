import { useNavigate } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi, programasApi } from '../api';
import { FormularioPrograma } from '../components/FormularioPrograma';

/** Nuevo programa (programas/create): datos y modulos en la misma pantalla. */
export function ProgramaNuevoPage() {
    const navegar = useNavigate();
    const { datos: catalogo, cargando, error } = useConsulta('modulos.opciones', () => modulosApi.opciones(), []);

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Catálogo</div>
                    <h1 className="mb-1">Nuevo programa</h1>
                    <p className="text-secondary mb-0">Llena los datos a la izquierda y arma sus módulos a la derecha. Todo se guarda junto, en esta pantalla.</p>
                </div>
            </div>

            {cargando ? (
                <Cargando />
            ) : error || !catalogo ? (
                <Alerta tipo="peligro">{error ?? 'No se pudo cargar el catálogo de módulos.'}</Alerta>
            ) : (
                <FormularioPrograma
                    programa={null}
                    catalogo={catalogo}
                    alGuardar={async (datos, modulos) => {
                        const respuesta = await programasApi.crear({ ...datos, modulos });
                        // Despues se queda en la misma pantalla (la de edicion), que es identica.
                        navegar(`/programas/${respuesta.data.id}/editar`, { state: { exito: respuesta.message } });
                    }}
                />
            )}
        </>
    );
}
