import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { inicioApi } from '@/inicio/api';
import { AreaDocente } from '@/inicio/components/AreaDocente';
import { AreaEstudiante } from '@/inicio/components/AreaEstudiante';

/**
 * "Area personal": la vista depende del rol, como DashboardController@personal
 * (docente, estudiante o el aviso de cuenta sin rol).
 */
export function InicioPage() {
    const { datos, cargando, error } = useConsulta('inicio.area-personal', () => inicioApi.areaPersonal(), []);

    if (cargando && !datos) {
        return <Cargando />;
    }

    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No se pudo cargar tu área personal.'}</Alerta>;
    }

    if (datos.vista === 'docente') {
        return <AreaDocente datos={datos} />;
    }

    if (datos.vista === 'estudiante') {
        return <AreaEstudiante datos={datos} />;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-md-6">
                <div className="card shadow-sm">
                    <div className="card-body text-center py-5">
                        <h4 className="text-unexo">Tu cuenta no tiene rol asignado</h4>
                        <p className="text-secondary mb-0">Contacta con el administrador para que te asigne un rol.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
