{{--
    Que le falta al programa y cual es el siguiente paso, con el boton para darlo.
    Espera: $programa (con modulos cargados), $tieneCohortes y, opcional,
    $enEdicion (true cuando ya se esta en la pantalla del programa y sus modulos).
--}}
@php
    $asignados = $programa->modulos->count();
    $faltan = max(0, $programa->cantidad_modulos - $asignados);
    $estado = $programa->estado_comercial;
@endphp

@if ($estado === \App\Enums\EstadoComercial::Borrador && $faltan > 0)
    <div class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
            <strong>Siguiente paso: agregar los módulos.</strong>
            {{ $asignados === 0 ? 'Todavía no tiene ninguno; necesita al menos uno.' : "Tiene {$asignados} de {$programa->cantidad_modulos}." }}
            {{ ($enEdicion ?? false) ? 'Haz clic en los módulos disponibles de abajo y guarda.' : 'Cuando estén todos podrás abrir el programa.' }}
        </div>
        @unless ($enEdicion ?? false)
            <a href="{{ route('programas.edit', $programa) }}" class="btn btn-sm btn-unexo">
                <i class="bi bi-plus-lg me-1"></i>Agregar módulos
            </a>
        @endunless
    </div>
@elseif ($estado === \App\Enums\EstadoComercial::Borrador)
    <div class="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
            <strong>Siguiente paso: abrir el programa.</strong>
            Ya tiene sus {{ $asignados }} módulos. Al abrirlo se abren también sus módulos y ya puedes crearle cohortes.
        </div>
        <form action="{{ route('programas.estado', $programa) }}" method="POST" class="m-0">
            @csrf
            @method('PATCH')
            <input type="hidden" name="estado_comercial" value="{{ \App\Enums\EstadoComercial::Abierto->value }}">
            <button type="submit" class="btn btn-sm btn-success"><i class="bi bi-unlock me-1"></i>Abrir programa</button>
        </form>
    </div>
@elseif ($estado === \App\Enums\EstadoComercial::Abierto && ! $tieneCohortes)
    <div class="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
            <strong>Siguiente paso: crear una cohorte.</strong>
            Es la edición con fechas del programa; al crearla se generan solos los grupos de cada módulo.
        </div>
        <a href="{{ route('cohortes.create', ['programa' => $programa->id]) }}" class="btn btn-sm btn-unexo">
            <i class="bi bi-calendar-plus me-1"></i>Crear cohorte
        </a>
    </div>
@endif
