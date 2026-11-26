{{--
    La unica pantalla del programa: sus datos y sus modulos, para crear y para
    editar. Espera $programa (null al crear), $modulos (catalogo) y $elegidos
    (lista inicial: cada elemento {id} o {codigo, nombre, horas, precio}).
--}}
    <form action="{{ $programa ? route('programas.update', $programa) : route('programas.store') }}" method="POST" id="form-programa">
        @csrf
        @if ($programa)
            @method('PUT')
        @endif
        {{-- Avisa que la lista de modulos viaja en este envio, aunque llegue vacia. --}}
        <input type="hidden" name="modulos_enviados" value="1">

        <div class="row g-3">
            {{-- Izquierda: datos del programa --}}
            <div class="col-lg-6">
                <div class="card shadow-sm h-100">
                    <div class="card-header bg-white fw-semibold">
                        <span class="badge text-bg-dark me-1">1</span> Datos del programa
                    </div>
                    <div class="card-body">
                        @include('programas.campos')
                    </div>
                </div>
            </div>

            {{-- Derecha: modulos del programa, existentes o nuevos --}}
            <div class="col-lg-6">
                <div class="card shadow-sm h-100">
                    <div class="card-header bg-white fw-semibold d-flex justify-content-between align-items-center">
                        <span><span class="badge text-bg-dark me-1">2</span> Módulos del programa</span>
                        <span class="badge text-bg-light border" id="modulos-contador">0 módulos</span>
                    </div>
                    <div class="card-body">
                        @if ($errors->has('modulos') || $errors->has('modulos.*'))
                            <div class="alert alert-danger small">
                                <ul class="mb-0 ps-3">
                                    @foreach (collect($errors->get('modulos.*'))->flatten()->merge($errors->get('modulos'))->unique() as $mensaje)
                                        <li>{{ $mensaje }}</li>
                                    @endforeach
                                </ul>
                            </div>
                        @endif

                        <ol class="list-group mb-3" id="modulos-lista"></ol>
                        <div class="text-secondary small text-center border py-3 mb-3" id="modulos-vacio">
                            Todavía no agregaste módulos. Crea uno nuevo o elige uno que ya exista.
                            <br>Puedes guardar y seguir agregando después, en esta misma pantalla.
                        </div>

                        <ul class="nav nav-pills gap-2 mb-3" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button type="button" class="nav-link active" data-bs-toggle="pill" data-bs-target="#panel-nuevo" role="tab">
                                    <i class="bi bi-plus-lg me-1"></i>Crear módulo nuevo
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button type="button" class="nav-link" data-bs-toggle="pill" data-bs-target="#panel-existente" role="tab">
                                    <i class="bi bi-search me-1"></i>Elegir uno existente
                                </button>
                            </li>
                        </ul>

                        <div class="tab-content">
                            {{-- Sin atributo name: estos campos los lee el script, no viajan sueltos. --}}
                            <div class="tab-pane fade show active" id="panel-nuevo" role="tabpanel">
                                <div class="row g-2">
                                    <div class="col-sm-4">
                                        <label for="nuevo-codigo" class="form-label small mb-1">Código</label>
                                        <input type="text" id="nuevo-codigo" class="form-control text-uppercase" maxlength="50" placeholder="SQL-01">
                                    </div>
                                    <div class="col-sm-8">
                                        <label for="nuevo-nombre" class="form-label small mb-1">Nombre</label>
                                        <input type="text" id="nuevo-nombre" class="form-control" maxlength="255" placeholder="SQL para análisis de datos">
                                    </div>
                                    <div class="col-sm-4">
                                        <label for="nuevo-horas" class="form-label small mb-1">Horas</label>
                                        <input type="number" id="nuevo-horas" class="form-control" min="1" placeholder="24">
                                    </div>
                                    <div class="col-sm-4">
                                        <label for="nuevo-precio" class="form-label small mb-1">Precio (Bs)</label>
                                        <input type="number" id="nuevo-precio" class="form-control" min="0" step="0.01" placeholder="700">
                                    </div>
                                    <div class="col-sm-4 d-flex align-items-end">
                                        <button type="button" class="btn btn-outline-primary w-100" id="nuevo-agregar">
                                            <i class="bi bi-plus-lg me-1"></i>Agregar
                                        </button>
                                    </div>
                                </div>
                                <div class="text-danger small mt-2 d-none" id="nuevo-error" role="alert"></div>
                                <div class="form-text">
                                    La descripción y el temario del módulo los completas después, desde Módulos.
                                </div>
                            </div>

                            <div class="tab-pane fade" id="panel-existente" role="tabpanel">
                                <input type="search" id="existente-filtro" class="form-control mb-2"
                                       placeholder="Filtrar por nombre o código..." aria-label="Filtrar módulos existentes">
                                <div class="list-group overflow-auto" id="existente-lista" style="max-height: 260px"></div>
                                <div class="text-secondary small text-center py-3 d-none" id="existente-vacio">
                                    No hay módulos que coincidan. Créalo en la otra pestaña.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="d-flex gap-2 mt-3">
            <button type="submit" class="btn btn-unexo"><i class="bi bi-check-lg me-1"></i>Guardar programa y módulos</button>
            <a href="{{ route('programas.index') }}" class="btn btn-outline-secondary">{{ $programa ? 'Volver a la lista' : 'Cancelar' }}</a>
        </div>
    </form>

@push('scripts')
    <script>
        (function () {
            const catalogo = {{ Js::from($modulos) }};
            const porId = new Map(catalogo.map((m) => [Number(m.id), m]));

            // Cada elemento es {id} (modulo existente) o {codigo, nombre, horas, precio} (nuevo).
            let elegidos = {{ Js::from($elegidos) }};
            elegidos = elegidos
                .map((m) => (m.id ? { id: Number(m.id) } : m))
                .filter((m) => !m.id || porId.has(m.id));

            const form = document.getElementById('form-programa');
            const lista = document.getElementById('modulos-lista');
            const vacio = document.getElementById('modulos-vacio');
            const contador = document.getElementById('modulos-contador');
            const cantidad = document.getElementById('cantidad_modulos');
            const filtro = document.getElementById('existente-filtro');
            const listaExistentes = document.getElementById('existente-lista');
            const existentesVacio = document.getElementById('existente-vacio');
            const errorNuevo = document.getElementById('nuevo-error');
            const nuevo = {
                codigo: document.getElementById('nuevo-codigo'),
                nombre: document.getElementById('nuevo-nombre'),
                horas: document.getElementById('nuevo-horas'),
                precio: document.getElementById('nuevo-precio'),
            };

            const crear = (etiqueta, clases, texto) => {
                const nodo = document.createElement(etiqueta);
                if (clases) nodo.className = clases;
                if (texto !== undefined) nodo.textContent = texto;
                return nodo;
            };

            const oculto = (nombre, valor) => {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = nombre;
                input.value = valor;
                return input;
            };

            const boton = (clases, titulo, simbolo, alPulsar, deshabilitado) => {
                const b = crear('button', clases, simbolo);
                b.type = 'button';
                b.title = titulo;
                b.setAttribute('aria-label', titulo);
                b.disabled = Boolean(deshabilitado);
                b.addEventListener('click', alPulsar);
                return b;
            };

            const precio = (valor) => 'Bs ' + Number(valor).toFixed(2);

            function pintarElegidos() {
                lista.replaceChildren();

                elegidos.forEach((item, i) => {
                    const datos = item.id ? porId.get(item.id) : item;
                    const fila = crear('li', 'list-group-item d-flex align-items-center gap-2');

                    fila.append(crear('span', 'badge text-bg-dark', String(i + 1)));

                    const cuerpo = crear('div', 'flex-grow-1 min-w-0');
                    const titulo = crear('div', 'fw-semibold text-truncate', datos.codigo + ' · ' + datos.nombre);
                    const detalle = crear('div', 'small text-secondary', datos.horas + 'h · ' + precio(datos.precio));
                    if (!item.id) {
                        detalle.append(' ', crear('span', 'badge text-bg-info', 'Nuevo'));
                    }
                    cuerpo.append(titulo, detalle);
                    fila.append(cuerpo);

                    if (item.id) {
                        fila.append(oculto(`modulos[${i}][id]`, item.id));
                    } else {
                        ['codigo', 'nombre', 'horas', 'precio'].forEach((campo) => {
                            fila.append(oculto(`modulos[${i}][${campo}]`, item[campo]));
                        });
                    }

                    fila.append(
                        boton('btn btn-sm btn-outline-secondary', 'Subir', '↑', () => mover(i, -1), i === 0),
                        boton('btn btn-sm btn-outline-secondary', 'Bajar', '↓', () => mover(i, 1), i === elegidos.length - 1),
                        boton('btn btn-sm btn-outline-danger', 'Quitar de la lista', '×', () => quitar(i)),
                    );

                    lista.append(fila);
                });

                vacio.classList.toggle('d-none', elegidos.length > 0);
                contador.textContent = elegidos.length + (elegidos.length === 1 ? ' módulo' : ' módulos');

                // La cantidad declarada nunca queda por debajo de lo ya armado.
                if (elegidos.length > 0 && (Number(cantidad.value) || 0) < elegidos.length) {
                    cantidad.value = elegidos.length;
                }

                pintarExistentes();
            }

            function pintarExistentes() {
                const texto = filtro.value.trim().toLowerCase();
                const usados = new Set(elegidos.filter((m) => m.id).map((m) => m.id));

                const visibles = catalogo.filter((m) =>
                    !usados.has(Number(m.id))
                    && (texto === '' || (m.codigo + ' ' + m.nombre).toLowerCase().includes(texto))
                );

                listaExistentes.replaceChildren(...visibles.map((m) => {
                    const fila = crear('button', 'list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2');
                    fila.type = 'button';

                    const cuerpo = crear('span', 'min-w-0');
                    cuerpo.append(
                        crear('span', 'fw-semibold small d-block text-truncate', m.codigo + ' · ' + m.nombre),
                        crear('span', 'small text-secondary', m.horas + 'h · ' + precio(m.precio)),
                    );
                    fila.append(cuerpo, crear('span', 'badge text-bg-primary', '+ Agregar'));

                    fila.addEventListener('click', () => {
                        elegidos.push({ id: Number(m.id) });
                        pintarElegidos();
                    });

                    return fila;
                }));

                existentesVacio.classList.toggle('d-none', visibles.length > 0);
            }

            function mover(i, paso) {
                const destino = i + paso;
                if (destino < 0 || destino >= elegidos.length) return;
                [elegidos[i], elegidos[destino]] = [elegidos[destino], elegidos[i]];
                pintarElegidos();
            }

            function quitar(i) {
                elegidos.splice(i, 1);
                pintarElegidos();
            }

            const hayNuevoAMedias = () => Object.values(nuevo).some((campo) => campo.value.trim() !== '');

            /** Devuelve true si el modulo nuevo se agrego a la lista. */
            function agregarNuevo() {
                const item = {
                    codigo: nuevo.codigo.value.trim().toUpperCase(),
                    nombre: nuevo.nombre.value.trim(),
                    horas: nuevo.horas.value.trim(),
                    precio: nuevo.precio.value.trim(),
                };

                let problema = '';
                if (!item.codigo || !item.nombre || !item.horas || item.precio === '') {
                    problema = 'Completa código, nombre, horas y precio del módulo.';
                } else if (!(Number(item.horas) >= 1) || !Number.isInteger(Number(item.horas))) {
                    problema = 'Las horas deben ser un número entero mayor que cero.';
                } else if (!(Number(item.precio) >= 0)) {
                    problema = 'El precio no puede ser negativo.';
                } else if (catalogo.some((m) => m.codigo.toUpperCase() === item.codigo)) {
                    problema = 'Ya existe un módulo con el código ' + item.codigo + '. Búscalo en "Elegir uno existente".';
                } else if (elegidos.some((m) => !m.id && m.codigo === item.codigo)) {
                    problema = 'Ya agregaste un módulo nuevo con el código ' + item.codigo + '.';
                }

                errorNuevo.textContent = problema;
                errorNuevo.classList.toggle('d-none', problema === '');
                if (problema) return false;

                elegidos.push(item);
                Object.values(nuevo).forEach((campo) => { campo.value = ''; });
                pintarElegidos();
                nuevo.codigo.focus();

                return true;
            }

            document.getElementById('nuevo-agregar').addEventListener('click', agregarNuevo);

            // Enter dentro del mini formulario agrega el modulo; no envia el programa.
            Object.values(nuevo).forEach((campo) => {
                campo.addEventListener('keydown', (evento) => {
                    if (evento.key === 'Enter') {
                        evento.preventDefault();
                        agregarNuevo();
                    }
                });
            });

            filtro.addEventListener('input', pintarExistentes);
            filtro.addEventListener('keydown', (evento) => {
                if (evento.key === 'Enter') evento.preventDefault();
            });

            // Si quedo un modulo nuevo escrito sin pulsar "Agregar", se suma solo;
            // si esta incompleto, se avisa en vez de perderlo en silencio.
            form.addEventListener('submit', (evento) => {
                if (hayNuevoAMedias() && !agregarNuevo()) {
                    evento.preventDefault();
                    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#panel-nuevo"]')).show();
                    nuevo.codigo.scrollIntoView({ block: 'center' });
                }
            });

            pintarElegidos();
        })();
    </script>
@endpush
