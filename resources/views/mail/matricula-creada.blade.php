<x-mail::message>
# Hola, {{ $usuario->name }}

Tu matrícula quedo registrada. Estos son los módulos en los que estas inscrito:

<x-mail::table>
| Módulo | Inicio | Fin | Horario |
|:-------|:-------|:----|:--------|
@foreach ($grupos as $grupo)
| {{ $grupo->nombre_completo }}@if ($grupo->cohorte) ({{ $grupo->cohorte->programa?->nombre ?? $grupo->cohorte->nombre }})@endif | {{ $grupo->fecha_inicio?->format('d/m/Y') ?? '-' }} | {{ $grupo->fecha_fin?->format('d/m/Y') ?? '-' }} | {{ $grupo->resumenHorario() ?: '-' }} |
@endforeach
</x-mail::table>

@if ($passwordTemporal)
Creamos tu cuenta para que entres al sistema:

<x-mail::panel>
**Correo:** {{ $usuario->email }}<br>
**Contraseña temporal:** {{ $passwordTemporal }}
</x-mail::panel>

@if ($usuario->debe_cambiar_password)
La primera vez que entres te pediremos cambiar esta contraseña por una tuya.
@endif
@else
Entra con tu correo ({{ $usuario->email }}) y tu contraseña de siempre. Si no la recuerdas, usa "¿Olvidaste tu contraseña?" en la pantalla de acceso.
@endif

<x-mail::button :url="$urlAcceso">
Entrar a UNEXO
</x-mail::button>

Dentro del sistema verás el enlace de Meet de cada clase.

Saludos,<br>
{{ config('mail.from.name') }}
</x-mail::message>
