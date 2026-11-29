<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Contador de visitas persistente por pagina.
 *
 * Cada visita se inserta en "visitas"; un TRIGGER de PostgreSQL mantiene
 * el acumulado en "contador_paginas", asi el total lo calcula la capa de
 * datos de forma atomica aunque lleguen muchas visitas a la vez.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visitas', function (Blueprint $table) {
            $table->id();
            $table->string('ruta');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['ruta', 'created_at']);
        });

        Schema::create('contador_paginas', function (Blueprint $table) {
            $table->string('ruta')->primary();
            $table->unsignedBigInteger('total')->default(0);
            $table->timestamp('ultima_visita')->nullable();
        });

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_contar_visita() RETURNS trigger AS $$
            BEGIN
                INSERT INTO contador_paginas (ruta, total, ultima_visita)
                VALUES (NEW.ruta, 1, NEW.created_at)
                ON CONFLICT (ruta) DO UPDATE
                    SET total = contador_paginas.total + 1,
                        ultima_visita = EXCLUDED.ultima_visita;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_contar_visita
            AFTER INSERT ON visitas
            FOR EACH ROW EXECUTE FUNCTION fn_contar_visita();
            SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP TRIGGER IF EXISTS trg_contar_visita ON visitas; DROP FUNCTION IF EXISTS fn_contar_visita();');
        Schema::dropIfExists('contador_paginas');
        Schema::dropIfExists('visitas');
    }
};
