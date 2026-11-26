@extends('layouts.app')

@section('titulo', 'Panel del docente')

@section('content')

    <div class="encabezado-pagina">
        <div>
            <div class="antetitulo">Panel del docente</div>
            <h2 class="text-unexo mb-1">Mis grupos</h2>
            <p class="text-secondary mb-0">Solo ves los grupos que tienes asignados.</p>
        </div>
    </div>

    @foreach ($porCalificar as $pendiente)
        <div class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
                <strong>Tienes notas pendientes:</strong>
                {{ $pendiente->nombre_completo }} ({{ $pendiente->pendientes_count }} alumnos)
            </div>
            <a href="{{ route('grupos.notas.edit', $pendiente) }}" class="btn btn-sm btn-unexo">
                <i class="bi bi-pencil-square me-1"></i>Cargar notas
            </a>
        </div>
    @endforeach

    @if ($gruposActuales->isEmpty() && $gruposAnteriores->isEmpty())
        <div class="card shadow-sm">
            <div class="card-body text-center text-secondary py-5">
                Todavía no tienes grupos asignados.
            </div>
        </div>
    @endif

    @foreach ([['Grupos actuales y próximos', $gruposActuales], ['Grupos anteriores', $gruposAnteriores]] as [$tituloSeccion, $grupos])
    @continue($grupos->isEmpty())
    <h5 class="mt-4 mb-3">{{ $tituloSeccion }}</h5>
    <div class="row g-3">
        @foreach ($grupos as $grupo)
            <div class="col-md-6 col-xl-4">
                <div class="card shadow-sm h-100">
                    <div class="card-header bg-white d-flex justify-content-between align-items-center">
                        <span class="fw-semibold">{{ $grupo->nombre_completo }}</span>
                        <span class="badge text-bg-{{ $grupo->estado->color() }}">{{ $grupo->estado->etiqueta() }}</span>
                    </div>
                    <div class="card-body">
                        <dl class="row mb-0 small">
                            <dt class="col-5 text-secondary">Módulo</dt>
                            <dd class="col-7">{{ $grupo->modulo->nombre }} ({{ $grupo->modulo->horas }}h)</dd>

                            <dt class="col-5 text-secondary">Cohorte</dt>
                            <dd class="col-7">{{ $grupo->cohorte?->nombre ?? 'Módulo suelto' }}</dd>

                            <dt class="col-5 text-secondary">Fechas</dt>
                            <dd class="col-7">
                                {{ $grupo->fecha_inicio->format('d/m/Y') }} al {{ $grupo->fecha_fin->format('d/m/Y') }}
                            </dd>

                            <dt class="col-5 text-secondary">Horario</dt>
                            <dd class="col-7">{{ $grupo->resumenHorario() ?: '--' }}</dd>

                            <dt class="col-5 text-secondary">Inscritos</dt>
                            <dd class="col-7">{{ $grupo->indicadorCupo() }}</dd>
                        </dl>

                        {{-- RN 3.9: el docente del grupo si puede ver el enlace. --}}
                        @if ($grupo->puedeVerEnlaceMeet(auth()->user()) && $grupo->enlace_meet && ! in_array($grupo->estado, \App\Enums\EstadoGrupo::cerrados(), true))
                            <a href="{{ $grupo->enlace_meet }}" target="_blank" rel="noopener"
                               class="btn btn-sm {{ $grupo->estado === \App\Enums\EstadoGrupo::EnCurso ? 'btn-unexo' : 'btn-outline-secondary' }} w-100 mt-3">
                                <i class="bi bi-camera-video me-1"></i>Entrar a la clase (Meet)
                            </a>
                        @endif

                        <div class="d-flex gap-2 mt-2">
                            <a href="{{ route('grupos.show', $grupo) }}" class="btn btn-sm btn-outline-secondary flex-fill">Ver alumnos</a>
                            @if (\App\Http\Controllers\GrupoController::admiteNotas($grupo))
                                <a href="{{ route('grupos.notas.edit', $grupo) }}" class="btn btn-sm btn-outline-primary flex-fill">Cargar notas</a>
                            @endif
                        </div>
                    </div>
                </div>
            </div>
        @endforeach
    </div>
    @endforeach

@endsection
