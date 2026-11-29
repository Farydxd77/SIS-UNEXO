<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

/**
 * Los permisos de cada rol y el menu se definen en config/acceso.php:
 * la base solo guarda el rol de cada usuario (users.rol_id). Quita las
 * tablas permisos, rol_permiso y menu_items donde existan.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('rol_permiso');
        Schema::dropIfExists('permisos');
    }

    public function down(): void {}
};
