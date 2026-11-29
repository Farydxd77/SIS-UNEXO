<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Modelo de dominio: Rol 1 ---- 0..* User. Un usuario tiene UN solo rol,
 * asi que la relacion va como clave foranea users.rol_id y la tabla
 * intermedia rol_user desaparece.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // restrictOnDelete: no se puede borrar un rol que tiene usuarios.
            $table->foreignId('rol_id')->nullable()->after('id')->constrained('roles')->restrictOnDelete();
        });

        // Si quedara alguien con mas de un rol, se conserva el de mayor jerarquia.
        DB::statement(<<<'SQL'
            UPDATE users u SET rol_id = (
                SELECT ru.rol_id
                FROM rol_user ru
                JOIN roles r ON r.id = ru.rol_id
                WHERE ru.user_id = u.id
                ORDER BY CASE r.nombre WHEN 'administrador' THEN 1 WHEN 'docente' THEN 2 WHEN 'estudiante' THEN 3 ELSE 4 END, r.id
                LIMIT 1
            )
            SQL);

        Schema::dropIfExists('rol_user');
    }

    public function down(): void
    {
        Schema::create('rol_user', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('rol_id')->constrained('roles')->cascadeOnDelete();
            $table->primary(['user_id', 'rol_id']);
        });

        DB::statement('INSERT INTO rol_user (user_id, rol_id) SELECT id, rol_id FROM users WHERE rol_id IS NOT NULL');

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('rol_id');
        });
    }
};
