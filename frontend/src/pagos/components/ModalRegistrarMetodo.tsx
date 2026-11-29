import { useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { misPagosApi } from '../api';
import { detectarMarca, formatearNumero, leerVencimiento, nombresMarca, reglasTarjeta, soloDigitos } from '../tarjetas';
import type { TipoMetodo } from '../tipos';

interface Formulario extends Record<string, string> {
    tipo: TipoMetodo;
    alias: string;
    numero: string;
    titular: string;
    vencimiento: string;
    cvv: string;
    predeterminado: string;
}

const vacio: Formulario = { tipo: 'tarjeta', alias: '', numero: '', titular: '', vencimiento: '', cvv: '', predeterminado: '' };

const tipos: { valor: TipoMetodo; texto: string; icono: string }[] = [
    { valor: 'tarjeta', texto: 'Tarjeta de crédito o débito', icono: 'bi-credit-card-2-front' },
    { valor: 'qr_simple', texto: 'QR Simple', icono: 'bi-qr-code' },
    { valor: 'transferencia', texto: 'Transferencia bancaria', icono: 'bi-bank' },
];

interface Props {
    abierto: boolean;
    alCerrar: () => void;
    alGuardar: (mensaje: string) => void;
}

export function ModalRegistrarMetodo({ abierto, alCerrar, alGuardar }: Props) {
    const [datos, setDatos] = useState<Formulario>(vacio);
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const esTarjeta = datos.tipo === 'tarjeta';
    const marca = detectarMarca(datos.numero);

    const cerrar = () => {
        setDatos(vacio);
        setErrores({});
        setErrorGeneral(null);
        alCerrar();
    };

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(
            datos,
            esTarjeta
                ? {
                      numero: [reglas.requerido('El número de tarjeta'), reglasTarjeta.numero()],
                      titular: [reglas.requerido('El nombre del titular'), reglas.maximo('El nombre del titular', 120)],
                      vencimiento: [reglas.requerido('El vencimiento'), reglasTarjeta.vencimiento()],
                      cvv: [reglas.requerido('El CVV'), reglasTarjeta.cvv(datos.numero)],
                      alias: [reglas.maximo('El nombre', 60)],
                  }
                : { alias: [reglas.requerido('El nombre'), reglas.maximo('El nombre', 60)] },
        );
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        const vence = leerVencimiento(datos.vencimiento);
        setEnviando(true);
        try {
            const respuesta = await misPagosApi.registrarMetodo({
                tipo: datos.tipo,
                alias: datos.alias.trim() || undefined,
                predeterminado: datos.predeterminado === '1',
                ...(esTarjeta && {
                    numero: soloDigitos(datos.numero),
                    titular: datos.titular.trim(),
                    cvv: datos.cvv,
                    mes_vencimiento: vence?.mes,
                    anio_vencimiento: vence?.anio,
                }),
            });
            setDatos(vacio);
            setErrores({});
            alGuardar(respuesta.message);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores({
                ...delServidor,
                vencimiento: delServidor.mes_vencimiento ?? delServidor.anio_vencimiento,
            });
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
            titulo="Registrar método de pago"
            alCerrar={cerrar}
            pie={
                <>
                    <Boton type="button" variante="contorno" onClick={cerrar}>
                        Cancelar
                    </Boton>
                    <Boton type="submit" form="form-metodo-pago" cargando={enviando}>
                        Guardar
                    </Boton>
                </>
            }
        >
            <form id="form-metodo-pago" onSubmit={alEnviar} noValidate>
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <fieldset className="mb-3">
                    <legend className="form-label">
                        Tipo <span className="text-danger">*</span>
                    </legend>
                    <div className="d-flex flex-wrap gap-2">
                        {tipos.map((tipo) => (
                            <div key={tipo.valor}>
                                <input
                                    type="radio"
                                    className="btn-check"
                                    name="tipo-metodo"
                                    id={`tipo-metodo-${tipo.valor}`}
                                    autoComplete="off"
                                    checked={datos.tipo === tipo.valor}
                                    onChange={() => {
                                        setDatos({ ...datos, tipo: tipo.valor });
                                        setErrores({});
                                    }}
                                />
                                <label className="btn btn-outline-secondary btn-sm" htmlFor={`tipo-metodo-${tipo.valor}`}>
                                    <i className={`bi ${tipo.icono} me-1`} aria-hidden />
                                    {tipo.texto}
                                </label>
                            </div>
                        ))}
                    </div>
                </fieldset>

                {esTarjeta && (
                    <>
                        <Campo
                            etiqueta="Número de tarjeta"
                            inputMode="numeric"
                            autoComplete="cc-number"
                            required
                            placeholder="4111 1111 1111 1111"
                            value={datos.numero}
                            error={errores.numero}
                            ayuda={marca ? `Marca detectada: ${nombresMarca[marca]}` : 'Visa, Mastercard o American Express.'}
                            onChange={(e) => setDatos({ ...datos, numero: formatearNumero(e.target.value) })}
                        />
                        <Campo
                            etiqueta="Titular (como figura en la tarjeta)"
                            autoComplete="cc-name"
                            required
                            value={datos.titular}
                            error={errores.titular}
                            onChange={(e) => setDatos({ ...datos, titular: e.target.value })}
                        />
                        <div className="row">
                            <Campo
                                className="col-6 mb-3"
                                etiqueta="Vencimiento"
                                inputMode="numeric"
                                autoComplete="cc-exp"
                                placeholder="MM/AA"
                                required
                                maxLength={5}
                                value={datos.vencimiento}
                                error={errores.vencimiento}
                                onChange={(e) => {
                                    const digitos = soloDigitos(e.target.value).slice(0, 4);
                                    setDatos({ ...datos, vencimiento: digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos });
                                }}
                            />
                            <Campo
                                className="col-6 mb-3"
                                etiqueta="CVV"
                                type="password"
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                required
                                maxLength={4}
                                value={datos.cvv}
                                error={errores.cvv}
                                ayuda="No se guarda."
                                onChange={(e) => setDatos({ ...datos, cvv: soloDigitos(e.target.value) })}
                            />
                        </div>
                    </>
                )}

                <Campo
                    etiqueta={esTarjeta ? 'Nombre para identificarla (opcional)' : 'Nombre para identificarlo'}
                    required={!esTarjeta}
                    placeholder={esTarjeta ? 'Mi tarjeta del banco' : 'QR de mi banco'}
                    value={datos.alias}
                    error={errores.alias}
                    onChange={(e) => setDatos({ ...datos, alias: e.target.value })}
                />

                <Campo
                    type="checkbox"
                    etiqueta="Usar como método predeterminado"
                    checked={datos.predeterminado === '1'}
                    onChange={(e) => setDatos({ ...datos, predeterminado: e.target.checked ? '1' : '' })}
                />

                {esTarjeta && (
                    <p className="form-text mb-0">
                        <i className="bi bi-shield-lock me-1" aria-hidden />
                        Pasarela simulada: solo guardamos la marca y los últimos 4 dígitos. Tarjetas de prueba: 4111 1111 1111 1111 (aprobada) y 4000 0000 0000
                        0002 (fondos insuficientes).
                    </p>
                )}
            </form>
        </Modal>
    );
}
