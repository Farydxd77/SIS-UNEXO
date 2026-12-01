import { cohortesApi } from '@/cohortes/api';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Programas, modulos, docentes, dias y estados para los selects. */
export function useOpcionesPlanificacion() {
    const { datos, cargando, error } = useConsulta('cohortes.opciones', () => cohortesApi.opciones(), []);

    return { opciones: datos, cargando, error };
}
