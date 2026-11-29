<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

/**
 * Quita tablas internas de Laravel que el sistema no usa:
 * - sessions: la API se autentica con tokens, no con sesiones.
 * - cache, cache_locks: la cache va en archivos (CACHE_STORE=file).
 * - jobs, job_batches, failed_jobs: no hay colas; los correos se envian
 *   en el momento (QUEUE_CONNECTION=sync).
 *
 * En una instalacion nueva no existen y esta migracion no hace nada.
 */
return new class extends Migration
{
    /** @var array<int, string> */
    private array $tablas = ['sessions', 'cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs'];

    public function up(): void
    {
        foreach ($this->tablas as $tabla) {
            Schema::dropIfExists($tabla);
        }
    }

    /**
     * Sin vuelta atras: el sistema no las necesita.
     */
    public function down(): void {}
};
