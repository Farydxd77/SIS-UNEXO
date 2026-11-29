<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Matriz de control de acceso (RBAC) y menu dinamico.
 * Idempotente: se puede relanzar sin duplicar nada.
 */
class PermisoSeeder extends Seeder
{
    /**
     * @var array<string, array{0: string, 1: string}> clave => [nombre, recurso]
     */
    public const PERMISOS = [
        'oferta.ver' => ['Ver la oferta académica', 'oferta'],
        'cursos.ver' => ['Ver mis cursos', 'cursos'],
        'cuenta.gestionar' => ['Gestionar mi cuenta', 'cuenta'],
        'notas.registrar' => ['Registrar notas de sus grupos', 'notas'],
        'pagos.propios' => ['Gestionar mis métodos de pago, pagos y planes', 'pagos'],
        'pagos.gestionar' => ['Ver y administrar todos los pagos y planes', 'pagos'],
        'usuarios.gestionar' => ['Crear y editar usuarios', 'usuarios'],
        'roles.gestionar' => ['Gestionar roles y la matriz de permisos', 'roles'],
        'catalogo.gestionar' => ['Gestionar programas y módulos', 'catalogo'],
        'cohortes.gestionar' => ['Gestionar cohortes, grupos y horarios', 'cohortes'],
        'matriculas.gestionar' => ['Gestionar matrículas', 'matriculas'],
        'analitica.ver' => ['Ver estadísticas del negocio y de accesos', 'analitica'],
        'bitacora.ver' => ['Consultar la bitácora de auditoría', 'bitacora'],
    ];

    /**
     * @var array<string, array<int, string>> rol => permisos (el administrador recibe todos)
     */
    public const MATRIZ = [
        User::ROL_DOCENTE => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'notas.registrar'],
        User::ROL_ESTUDIANTE => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'pagos.propios'],
    ];

    /**
     * @var array<int, array{0: string, 1: string, 2: string, 3: string, 4: string}> [texto, ruta, icono, seccion, permiso]
     */
    public const MENU = [
        ['Inicio', '/', '🏠', 'principal', 'cuenta.gestionar'],
        ['Mis cursos', '/mis-cursos', '📚', 'principal', 'cursos.ver'],
        ['Oferta académica', '/oferta', '🎓', 'principal', 'oferta.ver'],
        ['Mis pagos', '/pagos', '💳', 'principal', 'pagos.propios'],
        ['Mi cuenta', '/cuenta', '👤', 'principal', 'cuenta.gestionar'],
        ['Estadísticas', '/analitica', '📊', 'administracion', 'analitica.ver'],
        ['Usuarios', '/usuarios', '🧑‍💼', 'administracion', 'usuarios.gestionar'],
        ['Roles y permisos', '/roles', '🛡️', 'administracion', 'roles.gestionar'],
        ['Catálogo', '/catalogo', '🗂️', 'administracion', 'catalogo.gestionar'],
        ['Cohortes y grupos', '/cohortes', '🗓️', 'administracion', 'cohortes.gestionar'],
        ['Matrículas', '/matriculas', '📝', 'administracion', 'matriculas.gestionar'],
        ['Pagos', '/pagos/administrar', '💰', 'administracion', 'pagos.gestionar'],
        ['Bitácora', '/bitacora', '🔎', 'administracion', 'bitacora.ver'],
    ];

    public function run(): void
    {
        $this->call(RolSeeder::class);

        $ids = [];
        foreach (self::PERMISOS as $clave => [$nombre, $recurso]) {
            $ids[$clave] = Permiso::updateOrCreate(['clave' => $clave], ['nombre' => $nombre, 'recurso' => $recurso])->id;
        }

        Rol::where('nombre', User::ROL_ADMINISTRADOR)->first()?->permisos()->sync(array_values($ids));

        foreach (self::MATRIZ as $rol => $claves) {
            Rol::where('nombre', $rol)->first()?->permisos()->sync(array_map(fn (string $clave) => $ids[$clave], $claves));
        }

        foreach (self::MENU as $orden => [$texto, $ruta, $icono, $seccion, $permiso]) {
            MenuItem::updateOrCreate(['ruta' => $ruta], [
                'texto' => $texto,
                'icono' => $icono,
                'seccion' => $seccion,
                'orden' => $orden,
                'permiso_id' => $ids[$permiso],
                'activo' => true,
            ]);
        }
    }
}
