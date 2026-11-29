import { useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal, Selector } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import type { Cohorte, DatosCohorte, OpcionesPlanificacion } from '@/cohortes/tipos';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';

interface Props {
    abierto: boolean;
    programas: OpcionesPlanificacion['programas'];
    alCerrar: () => void;
    alCrear: (cohorte: Cohorte, mensaje: string) => void;
}

const inicial: DatosCohorte = { programa_id: '', nombre: '', fecha_inicio: '', semanas_por_modulo: '4' };

/** Crear una cohorte: el servidor genera un grupo por cada modulo del programa. */
export function ModalNuevaCohorte({ abierto, programas, alCerrar, alCrear }: Props) {
    const [datos, setDatos] = useState<DatosCohorte>(inicial);
    const [errores, setErrores] = useState<Errores<DatosCohorte>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const cerrar = () => {
        setDatos(inicial);
        setErrores({});
        setErrorGeneral(null);
        alCerrar();
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(datos, {
            programa_id: [reglas.requerido('El programa')],
            nombre: [reglas.requerido('El nombre de la edición'), reglas.maximo('El nombre', 255)],
            fecha_inicio: [reglas.requerido('La fecha de inicio')],
            semanas_por_modulo: [reglas.requerido('Las semanas por módulo'), reglas.numerico('Las semanas por módulo')],
        });
        const semanas = Number(datos.semanas_por_modulo);
        if (!encontrados.semanas_por_modulo && (semanas < 1 || semanas > 52)) {
            encontrados.semanas_por_modulo = 'Cada módulo debe durar entre 1 y 52 semanas.';
        }
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await cohortesApi.crear(datos);
            setDatos(inicial);
            alCrear(respuesta.data, respuesta.mensaje);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(error));
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Modal
            abierto={abierto}
            titulo="Nueva cohorte"
            alCerrar={cerrar}
            pie={
                <>
                    <Boton type="button" variante="secundario" onClick={cerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="form-nueva-cohorte" cargando={enviando}>
                        Crear y generar grupos
                    </Boton>
                </>
            }
        >
            <form id="form-nueva-cohorte" onSubmit={alEnviar} noValidate className="space-y-4">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                <p className="text-sm text-texto-suave">Se creará un grupo planificado por cada módulo del programa, con fechas encadenadas.</p>

                <Selector
                    etiqueta="Programa"
                    required
                    vacio="Elige un programa"
                    opciones={programas.map((p) => ({ valor: p.id, texto: `${p.codigo} — ${p.nombre} (${p.modulos_count} módulos)` }))}
                    value={datos.programa_id}
                    error={errores.programa_id}
                    onChange={(e) => setDatos({ ...datos, programa_id: e.target.value })}
                />
                <Campo
                    etiqueta="Nombre de la edición"
                    required
                    placeholder="DAE - Versión 3, Marzo 2027"
                    value={datos.nombre}
                    error={errores.nombre}
                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo
                        etiqueta="Fecha de inicio"
                        type="date"
                        required
                        value={datos.fecha_inicio}
                        error={errores.fecha_inicio}
                        onChange={(e) => setDatos({ ...datos, fecha_inicio: e.target.value })}
                    />
                    <Campo
                        etiqueta="Semanas por módulo"
                        type="number"
                        min={1}
                        max={52}
                        required
                        value={datos.semanas_por_modulo}
                        error={errores.semanas_por_modulo}
                        onChange={(e) => setDatos({ ...datos, semanas_por_modulo: e.target.value })}
                    />
                </div>
            </form>
        </Modal>
    );
}
