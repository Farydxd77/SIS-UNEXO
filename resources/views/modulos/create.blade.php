@extends('layouts.app')

@section('titulo', 'Nuevo módulo')

@section('content')

    <div class="row justify-content-center">
        <div class="col-lg-9">
            <div class="card shadow-sm">
                <div class="card-header bg-white"><h5 class="mb-0">Nuevo módulo</h5></div>
                <div class="card-body">
                    @if ($programa)
                        <div class="alert alert-info">
                            Al guardar, el módulo se agrega al programa <strong>{{ $programa->nombre }}</strong>.
                        </div>
                    @endif
                    <form action="{{ route('modulos.store') }}" method="POST">
                        @csrf
                        @if ($programa)
                            <input type="hidden" name="programa_id" value="{{ $programa->id }}">
                        @endif
                        @include('modulos.campos')
                        <div class="d-flex gap-2">
                            <button type="submit" class="btn btn-unexo">Guardar</button>
                            <a href="{{ $programa ? route('programas.edit', $programa) : route('modulos.index') }}" class="btn btn-outline-secondary">Cancelar</a>
                        </div>
                        <div class="form-text mt-2">Nace en estado borrador; podrás abrirlo desde su detalle.</div>
                    </form>
                </div>
            </div>
        </div>
    </div>

@endsection
