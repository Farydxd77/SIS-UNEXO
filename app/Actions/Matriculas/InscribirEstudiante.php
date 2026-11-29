<?php

namespace App\Actions\Matriculas;

use App\Enums\OrigenMatricula;
use App\Exceptions\ReglaDeNegocioException;
use App\Mail\MatriculaCreada;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/**
 * Inscripcion de una persona a uno o varios grupos (Modulo 4).
 *
 * - Grupo suelto: se pasa una coleccion con un solo grupo.
 * - Cohorte completa: se pasan todos sus grupos. RN 4.6: o se crean
 *   todas las matriculas o ninguna, nunca un alumno a medio programa.
 *
 * Queda preparada para la API del CRM (seccion 9): basta con llamarla con
 * origen = api y el crm_lead_id. La matricula nace activa: por ahora solo
 * se inscribe a quien ya pago (OrigenMatricula::estadoInicial).
 */
class InscribirEstudiante
{
    public function __construct(private DetectarChoqueHorarioEstudiante $choqueHorario = new DetectarChoqueHorarioEstudiante) {}

    /**
     * @param  array  $persona  documento, y si es nueva: name, apellidos, email, telefono
     * @param  Collection<int, Grupo>  $grupos
     * @return array{usuario: User, matriculas: Collection, password_temporal: ?string, correo_enviado: bool}
     */
    public function ejecutar(
        array $persona,
        Collection $grupos,
        OrigenMatricula $origen = OrigenMatricula::Manual,
        ?string $crmLeadId = null,
    ): array {
        if ($grupos->isEmpty()) {
            throw new ReglaDeNegocioException('No hay grupos en los que inscribir.');
        }

        // RN 4.7: el mismo lead no se inscribe dos veces en el MISMO curso
        // (reintento del CRM). Si puede inscribirse en otros programas o
        // modulos distintos: la clave es lead + grupo, como el indice unico.
        if ($crmLeadId !== null && Matricula::where('crm_lead_id', $crmLeadId)->whereIn('grupo_id', $grupos->pluck('id'))->exists()) {
            throw new ReglaDeNegocioException("El lead {$crmLeadId} del CRM ya está inscrito en ese curso.");
        }

        $resultado = $this->inscribir($persona, $grupos, $origen, $crmLeadId);

        // Fuera de la transaccion: solo se avisa lo que ya quedo guardado.
        $resultado['correo_enviado'] = $this->avisarPorCorreo(
            $resultado['usuario'],
            $resultado['matriculas'],
            $resultado['password_temporal'],
        );

        return $resultado;
    }

    /**
     * Revisa SIN guardar nada si la persona puede inscribirse en esos grupos
     * (las mismas reglas que ejecutar). Se usa antes de cobrar en linea, para
     * no cobrar una inscripcion que despues seria rechazada.
     *
     * @param  Collection<int, Grupo>  $grupos
     * @return string|null Motivo del rechazo, o null si se puede inscribir.
     */
    public function verificar(User $usuario, Collection $grupos): ?string
    {
        if ($grupos->isEmpty()) {
            return 'No hay grupos en los que inscribir.';
        }

        $rolActual = $usuario->rol?->nombre;
        if ($rolActual !== null && $rolActual !== User::ROL_ESTUDIANTE) {
            return "Tu cuenta tiene el rol {$rolActual}: solo un estudiante puede inscribirse.";
        }

        $problemas = $grupos
            ->map(fn (Grupo $grupo) => $this->motivoRechazo($usuario, Grupo::with('modulo')->findOrFail($grupo->id), $grupos->pluck('id')->all()))
            ->filter()
            ->all();

        return $problemas === [] ? null : 'No se puede realizar la inscripción. '.implode(' ', $problemas);
    }

    /**
     * @param  Collection<int, Grupo>  $grupos
     * @return array{usuario: User, matriculas: Collection, password_temporal: ?string}
     */
    private function inscribir(array $persona, Collection $grupos, OrigenMatricula $origen, ?string $crmLeadId): array
    {
        return DB::transaction(function () use ($persona, $grupos, $origen, $crmLeadId) {
            [$usuario, $passwordTemporal] = $this->obtenerOCrearPersona($persona);

            $this->asegurarRolEstudiante($usuario);

            $problemas = [];
            $matriculas = collect();

            foreach ($grupos as $grupo) {
                // Se relee con bloqueo para que dos inscripciones simultaneas
                // no superen juntas el cupo maximo.
                $grupo = Grupo::with('modulo')->lockForUpdate()->findOrFail($grupo->id);

                if ($error = $this->motivoRechazo($usuario, $grupo, $grupos->pluck('id')->all())) {
                    $problemas[] = $error;

                    continue;
                }

                $matriculas->push(Matricula::create([
                    'user_id' => $usuario->id,
                    'grupo_id' => $grupo->id,
                    'estado' => $origen->estadoInicial(),
                    'origen' => $origen,
                    'crm_lead_id' => $crmLeadId,
                    'acepto_requisitos' => true,
                    'fecha_aceptacion' => now(),
                ])->setRelation('grupo', $grupo));
            }

            // Al lanzar la excepcion dentro de la transaccion se deshace TODO,
            // incluida la persona si se acababa de crear.
            if ($problemas !== []) {
                throw new ReglaDeNegocioException(
                    'No se realizó la inscripción. '.implode(' ', $problemas)
                );
            }

            return [
                'usuario' => $usuario,
                'matriculas' => $matriculas,
                'password_temporal' => $passwordTemporal,
            ];
        });
    }

    /**
     * RN 4.4: la persona se identifica por documento; si ya existe, se reutiliza.
     *
     * @return array{0: User, 1: ?string}
     */
    private function obtenerOCrearPersona(array $persona): array
    {
        $usuario = User::where('documento', $persona['documento'])->first();

        if ($usuario) {
            if (! $usuario->activo) {
                throw new ReglaDeNegocioException(
                    "{$usuario->nombre_completo} está desactivado. Reactívalo antes de inscribirlo."
                );
            }

            return [$usuario, null];
        }

        // Persona nueva: contrasena temporal que debera cambiar al entrar (RN 1.7).
        // En modo prueba (CRM_PASSWORD_PRUEBA en el .env) todos reciben esa
        // misma contrasena y entran sin el cambio obligatorio.
        $passwordPrueba = config('services.crm.password_prueba');
        $temporal = $passwordPrueba ?: Str::password(10, symbols: false);

        $usuario = User::create([
            'name' => $persona['name'],
            'apellidos' => $persona['apellidos'],
            'documento' => $persona['documento'],
            'email' => $persona['email'],
            'telefono' => $persona['telefono'] ?? null,
            'password' => $temporal,
            'activo' => true,
            'debe_cambiar_password' => ! $passwordPrueba,
        ]);

        return [$usuario, $temporal];
    }

    /**
     * RN 4.5: si no tenia rol, se le asigna estudiante al matricularse.
     * Un usuario tiene un solo rol, asi que un docente o administrador
     * no puede matricularse como alumno con la misma cuenta.
     */
    private function asegurarRolEstudiante(User $usuario): void
    {
        $rolActual = $usuario->rol?->nombre;

        if ($rolActual === User::ROL_ESTUDIANTE) {
            return;
        }

        if ($rolActual !== null) {
            throw new ReglaDeNegocioException(
                "{$usuario->nombre_completo} tiene el rol {$rolActual}. Un usuario tiene un solo rol, así que no puede matricularse como estudiante con esa cuenta."
            );
        }

        $usuario->update(['rol_id' => Rol::where('nombre', User::ROL_ESTUDIANTE)->firstOrFail()->id]);
        $usuario->unsetRelation('rol');
    }

    /**
     * Envia al estudiante el aviso de su matricula. Si el servidor de correo
     * falla, la inscripcion ya hecha no se pierde: se registra el error en el
     * log y se devuelve false para avisar al administrador.
     *
     * @param  Collection<int, Matricula>  $matriculas
     */
    private function avisarPorCorreo(User $usuario, Collection $matriculas, ?string $passwordTemporal): bool
    {
        try {
            Mail::to($usuario)->send(new MatriculaCreada($usuario, $matriculas, $passwordTemporal));
        } catch (Throwable $e) {
            report($e);

            return false;
        }

        return true;
    }

    /**
     * Devuelve por que no se puede inscribir en el grupo, o null si se puede.
     *
     * @param  array<int, int>  $gruposDeLaSolicitud  No se comparan entre si (una cohorte entra completa).
     */
    private function motivoRechazo(User $usuario, Grupo $grupo, array $gruposDeLaSolicitud): ?string
    {
        $nombre = $grupo->nombre_completo;

        // RN 4.2
        if (! $grupo->estado->admiteInscripciones()) {
            return "{$nombre} esta {$grupo->estado->etiqueta()}: solo se inscribe en grupos en convocatoria, habilitados o en curso.";
        }

        // RN 4.1
        if ($grupo->matriculas()->where('user_id', $usuario->id)->exists()) {
            return "{$usuario->nombre_completo} ya está matriculado en {$nombre}.";
        }

        // RN 4.3
        if (! $grupo->tieneEspacio()) {
            return "{$nombre} ya alcanzó su cupo máximo de {$grupo->cupo_maximo}.";
        }

        // RN 4.9: puede cursar varios cursos a la vez, pero no en el mismo horario.
        $choques = $this->choqueHorario->ejecutar($usuario->id, $grupo, $gruposDeLaSolicitud);
        if ($choques->isNotEmpty()) {
            return $this->choqueHorario->mensaje($grupo, $choques);
        }

        return null;
    }
}
