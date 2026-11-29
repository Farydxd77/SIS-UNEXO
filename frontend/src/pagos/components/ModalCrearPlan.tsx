import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal, Selector } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearMoneda } from '@/lib/formato';
import { hayErrores, reglas, validar, type Errores, type Regla } from '@/lib/validacion';
import { administrarPagosApi } from '../api';
import type { EstudianteParaPlan } from '../tipos';

interface Formulario extends Record<string, string> {
    user_id: string;
    matricula_id: string;
    concepto: string;
    monto_total: string;
    cantidad_cuotas: string;
    fecha_inicio: string;
}

const hoy = () => new Date().toLocaleDateString('en-CA');

const vacio = (): Formulario => ({ user_id: '', matricula_id: '', concepto: '', monto_total: '', cantidad_cuotas: '3', fecha_inicio: hoy() });

const montoValido: Regla = (valor) =>
    valor !== '' && (!/^\d+(\.\d{1,2})?$/.test(valor) || Number(valor) < 1) ? 'El monto debe ser un número mayor o igual a 1, con hasta 2 decimales.' : null;

const cuotasValidas: Regla = (valor) => (valor !== '' && (Number(valor) < 1 || Number(valor) > 36) ? 'La cantidad de cuotas debe estar entre 1 y 36.' : null);

/** Reparte en centavos igual que el servidor: la ultima cuota ajusta el redondeo. */
function vistaPrevia(monto: number, cuotas: number): number[] {
    if (!(monto > 0) || !(cuotas >= 1 && cuotas <= 36)) {
        return [];
    }
    const total = Math.round(monto * 100);
    const base = Math.floor(total / cuotas);
    return Array.from({ length: cuotas }, (_, i) => (i === cuotas - 1 ? total - base * (cuotas - 1) : base) / 100);
}

/** Iniciales para el avatar, como en la lista de usuarios. */
function iniciales(nombre: string): string {
    return nombre
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => parte.charAt(0).toUpperCase())
        .join('');
}

interface Props {
    abierto: boolean;
    alCerrar: () => void;
    alGuardar: (mensaje: string) => void;
}

export function ModalCrearPlan({ abierto, alCerrar, alGuardar }: Props) {
    const [datos, setDatos] = useState<Formulario>(vacio);
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [resultados, setResultados] = useState<EstudianteParaPlan[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [estudiante, setEstudiante] = useState<EstudianteParaPlan | null>(null);

    useEffect(() => {
        if (!abierto || estudiante) {
            return;
        }
        let vigente = true;
        setBuscando(true);
        const espera = window.setTimeout(() => {
            administrarPagosApi
                .buscarEstudiantes(busqueda)
                .then((lista) => vigente && setResultados(lista))
                .catch(() => vigente && setResultados([]))
                .finally(() => vigente && setBuscando(false));
        }, 300);
        return () => {
            vigente = false;
            window.clearTimeout(espera);
        };
    }, [busqueda, abierto, estudiante]);

    const cerrar = () => {
        setDatos(vacio());
        setErrores({});
        setErrorGeneral(null);
        setEstudiante(null);
        setBusqueda('');
        alCerrar();
    };

    const elegir = (elegido: EstudianteParaPlan | null) => {
        setEstudiante(elegido);
        setDatos({ ...datos, user_id: elegido ? String(elegido.id) : '', matricula_id: '' });
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);
        const encontrados = validar(datos, {
            user_id: [reglas.requerido('El estudiante')],
            concepto: [reglas.requerido('El concepto'), reglas.maximo('El concepto', 150)],
            monto_total: [reglas.requerido('El monto total'), montoValido],
            cantidad_cuotas: [reglas.requerido('La cantidad de cuotas'), reglas.numerico('La cantidad de cuotas'), cuotasValidas],
            fecha_inicio: [reglas.requerido('La fecha de la primera cuota')],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await administrarPagosApi.crearPlan({
                user_id: Number(datos.user_id),
                matricula_id: datos.matricula_id ? Number(datos.matricula_id) : null,
                concepto: datos.concepto.trim(),
                monto_total: Number(datos.monto_total),
                cantidad_cuotas: Number(datos.cantidad_cuotas),
                fecha_inicio: datos.fecha_inicio,
            });
            cerrar();
            alGuardar(respuesta.message);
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

    const cuotas = vistaPrevia(Number(datos.monto_total), Number(datos.cantidad_cuotas));

    return (
        <Modal
            abierto={abierto}
            titulo="Nuevo plan de pagos"
            ancho="lg"
            alCerrar={cerrar}
            pie={
                <>
                    <Boton variante="contorno" onClick={cerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="form-plan-pago" cargando={enviando}>
                        Crear plan
                    </Boton>
                </>
            }
        >
            <form id="form-plan-pago" onSubmit={alEnviar} noValidate>
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                {estudiante ? (
                    <div className="mb-3">
                        <span className="form-label d-block">
                            Estudiante <span className="text-danger">*</span>
                        </span>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border rounded-3 px-3 py-2">
                            <div className="d-flex align-items-center gap-2 min-w-0">
                                <span className="avatar" aria-hidden>
                                    {iniciales(estudiante.nombre_completo)}
                                </span>
                                <div className="min-w-0">
                                    <div className="fw-semibold text-truncate">{estudiante.nombre_completo}</div>
                                    <div className="small text-secondary text-truncate">{estudiante.email}</div>
                                </div>
                            </div>
                            <Boton variante="contorno" tamano="sm" onClick={() => elegir(null)}>
                                Cambiar
                            </Boton>
                        </div>
                    </div>
                ) : (
                    <div className="mb-3">
                        <Campo
                            className="mb-2"
                            etiqueta="Estudiante"
                            required
                            type="search"
                            placeholder="Buscar por nombre, correo o documento"
                            value={busqueda}
                            error={errores.user_id}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                        <ul aria-label="Resultados de la búsqueda" aria-busy={buscando} className="list-group overflow-auto border" style={{ maxHeight: '12rem' }}>
                            {resultados.length === 0 && <li className="list-group-item small text-secondary">{buscando ? 'Buscando…' : 'Sin resultados.'}</li>}
                            {resultados.map((r) => (
                                <li key={r.id} className="list-group-item list-group-item-action p-0">
                                    <button type="button" onClick={() => elegir(r)} className="btn w-100 text-start rounded-0 px-3 py-2">
                                        <span className="d-block fw-semibold">{r.nombre_completo}</span>
                                        <span className="small text-secondary">
                                            {r.email}
                                            {r.documento && ` · ${r.documento}`}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {estudiante && estudiante.matriculas.length > 0 && (
                    <Selector
                        etiqueta="Matrícula asociada (opcional)"
                        vacio="-- Sin matrícula --"
                        opciones={estudiante.matriculas.map((m) => ({ valor: m.id, texto: `${m.modulo} · ${m.grupo} — ${formatearMoneda(m.precio)}` }))}
                        value={datos.matricula_id}
                        error={errores.matricula_id}
                        onChange={(e) => {
                            const matricula = estudiante.matriculas.find((m) => String(m.id) === e.target.value);
                            setDatos({
                                ...datos,
                                matricula_id: e.target.value,
                                concepto: matricula ? `Matrícula: ${matricula.modulo}` : datos.concepto,
                                monto_total: matricula ? String(matricula.precio) : datos.monto_total,
                            });
                        }}
                    />
                )}

                <Campo
                    etiqueta="Concepto"
                    required
                    maxLength={150}
                    value={datos.concepto}
                    error={errores.concepto}
                    onChange={(e) => setDatos({ ...datos, concepto: e.target.value })}
                />
                <div className="row">
                    <Campo
                        className="col-md-4 mb-3"
                        etiqueta="Monto total (Bs)"
                        inputMode="decimal"
                        required
                        value={datos.monto_total}
                        error={errores.monto_total}
                        onChange={(e) => setDatos({ ...datos, monto_total: e.target.value })}
                    />
                    <Campo
                        className="col-md-4 mb-3"
                        etiqueta="Cuotas mensuales"
                        type="number"
                        min={1}
                        max={36}
                        required
                        value={datos.cantidad_cuotas}
                        error={errores.cantidad_cuotas}
                        onChange={(e) => setDatos({ ...datos, cantidad_cuotas: e.target.value })}
                    />
                    <Campo
                        className="col-md-4 mb-3"
                        etiqueta="Primera cuota"
                        type="date"
                        required
                        value={datos.fecha_inicio}
                        error={errores.fecha_inicio}
                        onChange={(e) => setDatos({ ...datos, fecha_inicio: e.target.value })}
                    />
                </div>

                {cuotas.length > 0 && (
                    <Alerta tipo="info" className="mb-0">
                        <i className="bi bi-calendar3 me-2" aria-hidden />
                        {cuotas.length === 1
                            ? `Una cuota de ${formatearMoneda(cuotas[0])}.`
                            : `${cuotas.length - 1} cuota(s) de ${formatearMoneda(cuotas[0])} y la última de ${formatearMoneda(cuotas[cuotas.length - 1])}.`}
                    </Alerta>
                )}
            </form>
        </Modal>
    );
}
