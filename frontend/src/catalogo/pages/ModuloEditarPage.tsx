import { useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi } from '../api';
import { FormularioModulo } from '../components/FormularioModulo';

/** Editar modulo (modulos/edit). */
export function ModuloEditarPage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const { datos: modulo, cargando, error } = useConsulta('modulos.detalle', () => modulosApi.obtener(id), [id]);

    if (cargando) {
        return <Cargando />;
    }

    if (error || !modulo) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos el módulo.'}</Alerta>;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-lg-9">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">
                            Editar: {modulo.codigo} - {modulo.nombre}
                        </h5>
                    </div>
                    <div className="card-body">
                        <FormularioModulo
                            modulo={modulo}
                            textoGuardar="Actualizar"
                            rutaCancelar={`/modulos/${modulo.id}`}
                            alGuardar={async (datos) => {
                                const respuesta = await modulosApi.actualizar(modulo.id, datos);
                                navegar(`/modulos/${modulo.id}`, { state: { exito: respuesta.message } });
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
