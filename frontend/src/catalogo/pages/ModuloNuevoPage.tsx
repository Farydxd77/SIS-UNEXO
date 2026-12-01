import { useNavigate, useSearchParams } from 'react-router-dom';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi, programasApi } from '../api';
import { FormularioModulo } from '../components/FormularioModulo';

/**
 * Nuevo modulo (modulos/create). Con ?programa=ID se llega desde un programa:
 * al guardar, el modulo se agrega al final de ese programa y se vuelve alli.
 */
export function ModuloNuevoPage() {
    const navegar = useNavigate();
    const programaId = Number(useSearchParams()[0].get('programa')) || null;
    const { datos: programa } = useConsulta('programas.detalle-opcional', () => (programaId ? programasApi.obtener(programaId).catch(() => null) : Promise.resolve(null)), [programaId]);

    return (
        <div className="row justify-content-center">
            <div className="col-lg-9">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">Nuevo módulo</h5>
                    </div>
                    <div className="card-body">
                        {programa && (
                            <div className="alert alert-info">
                                Al guardar, el módulo se agrega al programa <strong>{programa.nombre}</strong>.
                            </div>
                        )}
                        <FormularioModulo
                            textoGuardar="Guardar"
                            rutaCancelar={programa ? `/programas/${programa.id}/editar` : '/modulos'}
                            pie={<div className="form-text mt-2">Nace en estado borrador; podrás abrirlo desde su detalle.</div>}
                            alGuardar={async (datos) => {
                                const respuesta = await modulosApi.crear({ ...datos, programa_id: programa?.id });
                                const destino = programa ? `/programas/${programa.id}/editar` : `/modulos/${respuesta.data.id}`;
                                navegar(destino, { state: { exito: respuesta.message } });
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
