<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Inscripcion en linea: el estudiante elige un curso en la oferta, paga en
 * una pasarela externa (Stripe, modo de prueba) y queda matriculado.
 *
 * - pagos.pasarela: 'simulada' (metodos de pago guardados) o 'stripe'.
 * - pagos.referencia_externa: id de la sesion de Stripe Checkout.
 * - pagos.inscripcion: que se inscribe al confirmarse el pago (tipo + id).
 * - pagos.metodo_pago_id pasa a opcional: en Stripe la tarjeta la guarda Stripe.
 * - matriculas.origen admite 'web' (inscripcion en linea).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pagos', function (Blueprint $table) {
            $table->string('pasarela', 20)->default('simulada')->after('metodo_pago_id');
            $table->string('referencia_externa')->nullable()->unique()->after('codigo_transaccion');
            $table->json('inscripcion')->nullable()->after('mensaje_pasarela');
        });

        DB::statement('ALTER TABLE pagos ALTER COLUMN metodo_pago_id DROP NOT NULL');

        DB::statement('ALTER TABLE matriculas DROP CONSTRAINT IF EXISTS ck_matriculas_origen');
        DB::statement("ALTER TABLE matriculas ADD CONSTRAINT ck_matriculas_origen CHECK (origen IN ('api', 'manual', 'web'))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE matriculas DROP CONSTRAINT IF EXISTS ck_matriculas_origen');
        DB::statement("ALTER TABLE matriculas ADD CONSTRAINT ck_matriculas_origen CHECK (origen IN ('api', 'manual'))");

        Schema::table('pagos', function (Blueprint $table) {
            $table->dropColumn(['pasarela', 'referencia_externa', 'inscripcion']);
        });
    }
};
