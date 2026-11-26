{{--
    Logo de UNEXO en vector: la U con la red de nodos y la palabra NEXO.
    variante: 'horizontal' | 'vertical'. tono: 'oscuro' (sobre fondo claro) | 'claro' (sobre azul).
--}}
@props(['variante' => 'horizontal', 'alto' => 40, 'lema' => false, 'tono' => 'oscuro'])

@php
    $claro = $tono === 'claro';
    $azul = $claro ? '#ffffff' : '#0b2a4a';
    $linea = $claro ? 'rgba(255,255,255,.85)' : '#0b2a4a';
    $turquesa = '#14a8ad';
    $rojo = '#e3242b';

    $nodos = [
        [398, 55, $turquesa], [275, 132, $turquesa], [268, 297, $turquesa],
        [307, 210, $azul], [386, 185, $azul], [332, 338, $azul],
        [462, 184, $rojo], [382, 289, $rojo],
    ];
    $lineasAzules = [
        [398, 55, 275, 132], [398, 55, 386, 185], [398, 55, 307, 210], [398, 55, 430, 120],
        [275, 132, 307, 210], [275, 132, 268, 297], [275, 132, 386, 185],
        [307, 210, 386, 185], [307, 210, 268, 297], [307, 210, 332, 338], [307, 210, 382, 289],
        [386, 185, 268, 297], [386, 185, 382, 289], [268, 297, 332, 338], [332, 338, 382, 289],
    ];
    $lineasRojas = [[430, 120, 462, 184], [386, 185, 462, 184], [462, 184, 382, 289]];
@endphp

<span {{ $attributes->merge(['class' => 'logo logo-'.$variante.' logo-'.$tono]) }}>
    <svg class="logo-u" viewBox="170 30 305 410" style="height: {{ $alto }}px; width: auto" role="img" aria-label="UNEXO">
        <path d="M180,125 H232 V350 L255,373 H391 L414,350 V125 H466 V385 L423,428 H223 L180,385 Z" fill="{{ $azul }}"/>
        @foreach ($lineasAzules as [$x1, $y1, $x2, $y2])
            <line x1="{{ $x1 }}" y1="{{ $y1 }}" x2="{{ $x2 }}" y2="{{ $y2 }}" stroke="{{ $linea }}" stroke-width="7"/>
        @endforeach
        @foreach ($lineasRojas as [$x1, $y1, $x2, $y2])
            <line x1="{{ $x1 }}" y1="{{ $y1 }}" x2="{{ $x2 }}" y2="{{ $y2 }}" stroke="{{ $rojo }}" stroke-width="7"/>
        @endforeach
        @foreach ($nodos as [$cx, $cy, $color])
            <circle cx="{{ $cx }}" cy="{{ $cy }}" r="19" fill="{{ $color }}"/>
        @endforeach
    </svg>
    <span class="logo-texto" aria-hidden="true">
        <span class="logo-nexo" style="font-size: {{ round($alto * 0.62) }}px"><span class="ne">NE</span><span class="xo">XO</span></span>
        @if ($lema)
            <span class="logo-lema">Unidad de Emprendimiento<br>y Tecnología Avanzada</span>
        @endif
    </span>
</span>
