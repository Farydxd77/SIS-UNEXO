import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi, programasApi } from '../api';
import { FormularioPrograma } from '../components/FormularioPrograma';
import { SiguientePaso } from '../components/SiguientePaso';
import { useCambioEstado } from '../useCambioEstado';

/** Programa y modulos (programas/edit): la misma pantalla que al crear. */
export function ProgramaEditarPage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const ubicacion = useLocation();
    // Cada guardado vuelve a esta misma pantalla: se recargan programa y catalogo.
    const consulta = useConsulta('programas.edicion', () => Promise.all([programasApi.obtener(id), modulosApi.opciones()]), [id, ubicacion.key]);
    const { enviando, cambiarEstado } = useCambioEstado((destino) => programasApi.cambiarEstado(id, destino), () => undefined);

    if (consulta.cargando) {
        return <Cargando />;
    }

    if (consulta.error || !consulta.datos) {
        return <Alerta tipo="peligro">{consulta.error ?? 'No encontramos el programa.'}</Alerta>;
    }

    const [programa, catalogo] = consulta.datos;

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Catálogo &middot; {programa.codigo}</div>
                    <h1 className="mb-1">{programa.nombre}</h1>
                    <p className="text-secondary mb-0">
                        <span className={`badge text-bg-${programa.estado_color}`}>{programa.estado_etiqueta}</span> Cambia los datos o los módulos y guarda. Todo
                        se hace en esta pantalla.
                    </p>
                </div>
                <Link to={`/programas/${programa.id}`} className="btn btn-outline-secondary">
                    <i className="bi bi-eye me-1" />
                    Ver ficha y cohortes
                </Link>
            </div>

            <SiguientePaso programa={programa} enEdicion enviando={enviando} alAbrir={() => cambiarEstado('abierto')} />

            <FormularioPrograma
                key={`${programa.id}-${ubicacion.key}`}
                programa={programa}
                catalogo={catalogo}
                alGuardar={async (datos, modulos) => {
                    await programasApi.actualizar(id, datos);
                    const respuesta = await programasApi.guardarEstructura(id, modulos);
                    navegar(`/programas/${id}/editar`, {
                        replace: true,
                        state: { exito: `Programa guardado con ${respuesta.data.modulos?.length ?? 0} módulo(s).` },
                    });
                }}
            />
        </>
    );
}
