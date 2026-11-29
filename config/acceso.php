<?php

/*
|--------------------------------------------------------------------------
| Control de acceso (RBAC) y menu
|--------------------------------------------------------------------------
| Que puede hacer cada rol y que opciones de menu ve. El rol de cada
| usuario esta en la base (users.rol_id); lo que ese rol puede hacer se
| define aqui.
|
| - Las rutas de la API se protegen con middleware('permiso:clave').
| - GET /api/v1/menu devuelve las opciones cuyo permiso tiene el rol.
| - El frontend oculta lo que no corresponde; el servidor responde 403.
*/
return [

    /*
    | Permisos: clave "recurso.accion" => [descripcion, recurso].
    */
    'permisos' => [
        'oferta.ver' => ['Ver la oferta académica', 'oferta'],
        'cursos.ver' => ['Ver mis cursos', 'cursos'],
        'cuenta.gestionar' => ['Gestionar mi cuenta', 'cuenta'],
        'notas.registrar' => ['Registrar notas de sus grupos', 'notas'],
        'pagos.propios' => ['Gestionar mis métodos de pago, pagos y planes', 'pagos'],
        'pagos.gestionar' => ['Ver y administrar todos los pagos y planes', 'pagos'],
        'usuarios.gestionar' => ['Crear y editar usuarios', 'usuarios'],
        'roles.gestionar' => ['Gestionar roles', 'roles'],
        'catalogo.gestionar' => ['Gestionar programas y módulos', 'catalogo'],
        'cohortes.gestionar' => ['Gestionar cohortes, grupos y horarios', 'cohortes'],
        'matriculas.gestionar' => ['Gestionar matrículas', 'matriculas'],
        'analitica.ver' => ['Ver estadísticas del negocio y de accesos', 'analitica'],
        'bitacora.ver' => ['Consultar la bitácora de auditoría', 'bitacora'],
    ],

    /*
    | Matriz de acceso: nombre del rol => permisos. '*' = todos.
    */
    'roles' => [
        'administrador' => '*',
        'docente' => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'notas.registrar'],
        'estudiante' => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'pagos.propios'],
    ],

    /*
    | Menu: cada opcion se muestra solo si el rol tiene su permiso.
    */
    'menu' => [
        ['texto' => 'Inicio', 'ruta' => '/', 'icono' => '🏠', 'seccion' => 'principal', 'permiso' => 'cuenta.gestionar'],
        ['texto' => 'Mis cursos', 'ruta' => '/mis-cursos', 'icono' => '📚', 'seccion' => 'principal', 'permiso' => 'cursos.ver'],
        ['texto' => 'Oferta académica', 'ruta' => '/oferta', 'icono' => '🎓', 'seccion' => 'principal', 'permiso' => 'oferta.ver'],
        ['texto' => 'Mis pagos', 'ruta' => '/pagos', 'icono' => '💳', 'seccion' => 'principal', 'permiso' => 'pagos.propios'],
        ['texto' => 'Mi cuenta', 'ruta' => '/cuenta', 'icono' => '👤', 'seccion' => 'principal', 'permiso' => 'cuenta.gestionar'],
        ['texto' => 'Estadísticas', 'ruta' => '/analitica', 'icono' => '📊', 'seccion' => 'administracion', 'permiso' => 'analitica.ver'],
        ['texto' => 'Usuarios', 'ruta' => '/usuarios', 'icono' => '🧑‍💼', 'seccion' => 'administracion', 'permiso' => 'usuarios.gestionar'],
        ['texto' => 'Roles', 'ruta' => '/roles', 'icono' => '🛡️', 'seccion' => 'administracion', 'permiso' => 'roles.gestionar'],
        ['texto' => 'Catálogo', 'ruta' => '/catalogo', 'icono' => '🗂️', 'seccion' => 'administracion', 'permiso' => 'catalogo.gestionar'],
        ['texto' => 'Cohortes y grupos', 'ruta' => '/cohortes', 'icono' => '🗓️', 'seccion' => 'administracion', 'permiso' => 'cohortes.gestionar'],
        ['texto' => 'Matrículas', 'ruta' => '/matriculas', 'icono' => '📝', 'seccion' => 'administracion', 'permiso' => 'matriculas.gestionar'],
        ['texto' => 'Pagos', 'ruta' => '/pagos/administrar', 'icono' => '💰', 'seccion' => 'administracion', 'permiso' => 'pagos.gestionar'],
        ['texto' => 'Bitácora', 'ruta' => '/bitacora', 'icono' => '🔎', 'seccion' => 'administracion', 'permiso' => 'bitacora.ver'],
    ],
];
