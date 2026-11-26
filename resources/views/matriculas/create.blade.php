@extends('layouts.app')

@section('titulo', 'Inscribir alumno')

@section('content')

    <div class="row justify-content-center">
        <div class="col-xl-8">

            {{-- Paso 1: buscar a la persona por nombre o documento (RN 4.4). --}}
            @php
                $destinoElegido = array_filter(['grupo' => $grupoPreseleccionado, 'cohorte' => $cohortePreseleccionada]);
            @endphp
            <div class="card shadow-sm mb-3">
                <div class="card-header bg-white"><h5 class="mb-0">1. Buscar a la persona</h5></div>
                <div class="card-body">
                    <form action="{{ route('matriculas.create') }}" method="GET" class="d-flex gap-2">
                        @foreach ($destinoElegido as $clave => $valor)
                            <input type="hidden" name="{{ $clave }}" value="{{ $valor }}">
                        @endforeach
                        <input type="text" name="buscar" class="form-control" autofocus
                               placeholder="Nombre, apellido o número de documento" value="{{ $buscar ?: $documento }}" required>
                        <button type="submit" class="btn btn-secondary text-nowrap"><i class="bi bi-search me-1"></i>Buscar</button>
                    </form>

                    @if ($documento === '' && $buscar !== '')
                        <div class="list-group mt-3">
                            @forelse ($candidatos as $candidato)
                                <a href="{{ route('matriculas.create', ['documento' => $candidato->documento] + $destinoElegido) }}"
                                   class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2">
                                    <span>
                                        <span class="fw-semibold">{{ $candidato->nombre_completo }}</span>
                                        <span class="small text-secondary d-block">Documento {{ $candidato->documento }} &middot; {{ $candidato->email }}</span>
                                    </span>
                                    <span class="badge text-bg-primary">Elegir</span>
                                </a>
                            @empty
                                <div class="list-group-item text-secondary small">No hay nadie registrado que coincida con "{{ $buscar }}".</div>
                            @endforelse
                        </div>

                        <form action="{{ route('matriculas.create') }}" method="GET" class="d-flex flex-wrap align-items-center gap-2 mt-3">
                            @foreach ($destinoElegido as $clave => $valor)
                                <input type="hidden" name="{{ $clave }}" value="{{ $valor }}">
                            @endforeach
                            <label for="documento-nuevo" class="small mb-0">¿Es una persona nueva? Escribe su documento:</label>
                            <input type="text" name="documento" id="documento-nuevo" class="form-control form-control-sm w-auto" required
                                   value="{{ preg_match('/\d/', $buscar) ? $buscar : '' }}">
                            <button type="submit" class="btn btn-sm btn-outline-primary">Registrarla e inscribirla</button>
                        </form>
                    @endif
                </div>
            </div>

            @if ($documento !== '')
                <div class="card shadow-sm">
                    <div class="card-header bg-white"><h5 class="mb-0">2. Datos de la inscripción</h5></div>
                    <div class="card-body">

                        @if ($errors->any())
                            <div class="alert alert-danger">
                                <ul class="mb-0">
                                    @foreach ($errors->all() as $error)
                                        <li>{{ $error }}</li>
                                    @endforeach
                                </ul>
                            </div>
                        @endif

                        <form action="{{ route('matriculas.store') }}" method="POST">
                            @csrf
                            <input type="hidden" name="documento" value="{{ $documento }}">

                            @if ($persona)
                                <div class="alert alert-success">
                                    <strong>{{ $persona->nombre_completo }}</strong> ya está registrado
                                    ({{ $persona->email }}). Se reutiliza su cuenta.
                                    @unless ($persona->esEstudiante())
                                        <div class="small">No tiene rol estudiante: se le asignara al inscribirse.</div>
                                    @endunless
                                    @unless ($persona->activo)
                                        <div class="small text-danger">Está desactivado: reactívalo antes de inscribirlo.</div>
                                    @endunless
                                </div>
                            @else
                                <div class="alert alert-warning small">
                                    No existe nadie con el documento <strong>{{ $documento }}</strong>. Completa sus datos para crearlo.
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label" for="name">Nombres <span class="text-danger">*</span></label>
                                        <input type="text" name="name" id="name" class="form-control" value="{{ old('name') }}" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label" for="apellidos">Apellidos <span class="text-danger">*</span></label>
                                        <input type="text" name="apellidos" id="apellidos" class="form-control" value="{{ old('apellidos') }}" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label" for="email">Correo <span class="text-danger">*</span></label>
                                        <input type="email" name="email" id="email" class="form-control" value="{{ old('email') }}" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label" for="telefono">Teléfono <span class="text-danger">*</span></label>
                                        <input type="text" name="telefono" id="telefono" class="form-control" value="{{ old('telefono') }}" required>
                                    </div>
                                </div>
                            @endif

                            @php
                                $tipo = old('tipo', $cohortePreseleccionada ? 'cohorte' : 'grupo');
                            @endphp
                            <div class="mb-3">
                                <span class="form-label d-block">Inscribir a</span>
                                <div class="form-check form-check-inline">
                                    <input class="form-check-input" type="radio" name="tipo" id="tipo-grupo" value="grupo" @checked($tipo === 'grupo')>
                                    <label class="form-check-label" for="tipo-grupo">Un módulo suelto</label>
                                </div>
                                <div class="form-check form-check-inline">
                                    <input class="form-check-input" type="radio" name="tipo" id="tipo-cohorte" value="cohorte" @checked($tipo === 'cohorte')>
                                    <label class="form-check-label" for="tipo-cohorte">El programa completo (todos los módulos de una cohorte)</label>
                                </div>
                                <div class="form-text">
                                    Programa completo: se inscribe a todos los módulos de la cohorte de una vez
                                    (si ya está en curso, solo a los que aun no terminaron).
                                    Un programa o módulo finalizado ya no admite inscripciones.
                                </div>
                            </div>

                            <div class="mb-3" id="bloque-grupo">
                                <label class="form-label" for="grupo_id">Grupo (en convocatoria, habilitado o en curso)</label>
                                <select name="grupo_id" id="grupo_id" class="form-select">
                                    <option value="">-- Elige un grupo --</option>
                                    @foreach ($grupos as $grupo)
                                        <option value="{{ $grupo->id }}"
                                                data-requisitos="{{ json_encode([$grupo->modulo->nombre => $grupo->modulo->requisitos]) }}"
                                                @selected(old('grupo_id', $grupoPreseleccionado) == $grupo->id)>
                                            {{ $grupo->nombre_completo }}
                                            &middot; {{ $grupo->fecha_inicio->format('d/m/y') }}
                                            &middot; {{ $grupo->vigentes_count }}/{{ $grupo->cupo_maximo ?? '∞' }}
                                        </option>
                                    @endforeach
                                </select>
                            </div>

                            <div class="mb-3" id="bloque-cohorte">
                                <label class="form-label" for="cohorte_id">Cohorte</label>
                                <select name="cohorte_id" id="cohorte_id" class="form-select">
                                    <option value="">-- Elige una cohorte --</option>
                                    @foreach ($cohortes as $cohorte)
                                        <option value="{{ $cohorte->id }}"
                                                data-requisitos="{{ json_encode($cohorte->grupos->mapWithKeys(fn ($g) => [$g->modulo->nombre => $g->modulo->requisitos])) }}"
                                                @selected(old('cohorte_id', $cohortePreseleccionada) == $cohorte->id)>
                                            {{ $cohorte->nombre }} ({{ $cohorte->grupos->count() }} grupos)
                                        </option>
                                    @endforeach
                                </select>
                                <div class="form-text">Se crean todas las matrículas o ninguna.</div>
                            </div>

                            {{-- RN 2.9: los requisitos son informativos, nunca bloquean. --}}
                            <div class="card bg-body-tertiary mb-3">
                                <div class="card-body small">
                                    <div class="fw-semibold mb-1">Requisitos</div>
                                    <ul class="mb-0" id="lista-requisitos">
                                        <li class="text-secondary">Elige un grupo o cohorte para ver sus requisitos.</li>
                                    </ul>
                                </div>
                            </div>

                            <div class="form-check mb-3">
                                <input class="form-check-input @error('acepto_requisitos') is-invalid @enderror" type="checkbox"
                                       name="acepto_requisitos" id="acepto_requisitos" value="1" @checked(old('acepto_requisitos'))>
                                <label class="form-check-label" for="acepto_requisitos">
                                    La persona conoce y acepta los requisitos
                                </label>
                            </div>

                            <div class="d-flex gap-2">
                                <button type="submit" class="btn btn-unexo">Inscribir</button>
                                <a href="{{ route('matriculas.index') }}" class="btn btn-outline-secondary">Cancelar</a>
                            </div>
                        </form>
                    </div>
                </div>
            @endif
        </div>
    </div>

@endsection

@push('scripts')
<script>
    (function () {
        const bloqueGrupo = document.getElementById('bloque-grupo');
        if (!bloqueGrupo) return;

        const bloqueCohorte = document.getElementById('bloque-cohorte');
        const selectGrupo = document.getElementById('grupo_id');
        const selectCohorte = document.getElementById('cohorte_id');
        const lista = document.getElementById('lista-requisitos');

        const tipoActual = () => document.querySelector('input[name="tipo"]:checked')?.value ?? 'grupo';

        const pintarRequisitos = () => {
            const select = tipoActual() === 'grupo' ? selectGrupo : selectCohorte;
            const opcion = select.selectedOptions[0];
            lista.innerHTML = '';

            if (!opcion || !opcion.dataset.requisitos) {
                lista.innerHTML = '<li class="text-secondary">Elige un grupo o cohorte para ver sus requisitos.</li>';
                return;
            }

            Object.entries(JSON.parse(opcion.dataset.requisitos)).forEach(([modulo, requisito]) => {
                const li = document.createElement('li');
                li.textContent = modulo + ': ' + (requisito || 'sin requisitos');
                lista.appendChild(li);
            });
        };

        const alternar = () => {
            const esGrupo = tipoActual() === 'grupo';
            bloqueGrupo.hidden = !esGrupo;
            bloqueCohorte.hidden = esGrupo;
            pintarRequisitos();
        };

        document.querySelectorAll('input[name="tipo"]').forEach(r => r.addEventListener('change', alternar));
        selectGrupo.addEventListener('change', pintarRequisitos);
        selectCohorte.addEventListener('change', pintarRequisitos);
        alternar();
    })();
</script>
@endpush
