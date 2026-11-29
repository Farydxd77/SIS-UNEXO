<?php

namespace Tests\Feature;

use App\Enums\EstadoPago;
use App\Enums\OrigenMatricula;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\MetodoPago;
use App\Models\Modulo;
use App\Models\Pago;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Inscripcion en linea desde la oferta: el estudiante paga (Stripe en modo
 * de prueba o pasarela simulada) y queda matriculado.
 */
class ApiInscripcionEnLineaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Mail::fake();
    }

    public function test_con_stripe_crea_la_sesion_de_pago_y_deja_el_pago_pendiente(): void
    {
        $this->configurarStripe();
        Http::fake(['api.stripe.com/v1/checkout/sessions' => Http::response(['id' => 'cs_test_1', 'url' => 'https://checkout.stripe.com/c/pay/cs_test_1'])]);
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = $this->grupoSuelto(350);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $grupo->id])
            ->assertCreated()
            ->assertJsonPath('pasarela', 'stripe')
            ->assertJsonPath('url', 'https://checkout.stripe.com/c/pay/cs_test_1');

        $this->assertDatabaseHas('pagos', ['user_id' => $estudiante->id, 'pasarela' => 'stripe', 'estado' => 'pendiente', 'referencia_externa' => 'cs_test_1', 'monto' => 350]);
        $this->assertSame(0, Matricula::count());
        // Stripe cobra en centavos: 350 Bs = 35000.
        Http::assertSent(fn ($peticion) => str_contains(urldecode($peticion->body()), 'line_items[0][price_data][unit_amount]=35000'));
    }

    public function test_si_no_se_puede_conectar_con_stripe_responde_en_espanol_y_no_deja_el_pago_pendiente(): void
    {
        $this->configurarStripe();
        Http::fake(fn () => throw new ConnectionException('cURL error 60: SSL certificate problem'));
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $this->grupoSuelto()->id])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'La pasarela de pago no respondió correctamente. Inténtalo de nuevo en unos minutos.');

        $this->assertSame(EstadoPago::Rechazado, Pago::sole()->estado);
        $this->assertSame(0, Matricula::count());
    }

    public function test_al_volver_de_stripe_con_el_pago_hecho_queda_matriculado_una_sola_vez(): void
    {
        $this->configurarStripe();
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = $this->grupoSuelto();
        $pago = $this->pagoPendiente($estudiante, $grupo);
        Http::fake(['api.stripe.com/v1/checkout/sessions/cs_test_9' => Http::response(['id' => 'cs_test_9', 'payment_status' => 'paid'])]);

        $this->postJson('/api/v1/inscripcion-en-linea/confirmar', ['session_id' => 'cs_test_9'])->assertCreated();
        $this->postJson('/api/v1/inscripcion-en-linea/confirmar', ['session_id' => 'cs_test_9'])
            ->assertOk()
            ->assertJsonPath('message', 'Tu inscripción ya estaba confirmada.');

        $matricula = Matricula::sole();
        $this->assertSame(OrigenMatricula::Web, $matricula->origen);
        $this->assertSame($grupo->id, $matricula->grupo_id);
        $this->assertSame(EstadoPago::Aprobado, $pago->fresh()->estado);
        $this->assertSame($matricula->id, $pago->fresh()->matricula_id);
    }

    public function test_si_stripe_no_cobro_no_se_matricula(): void
    {
        $this->configurarStripe();
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $this->pagoPendiente($estudiante, $this->grupoSuelto());
        Http::fake(['api.stripe.com/*' => Http::response(['id' => 'cs_test_9', 'payment_status' => 'unpaid'])]);

        $this->postJson('/api/v1/inscripcion-en-linea/confirmar', ['session_id' => 'cs_test_9'])->assertUnprocessable();

        $this->assertSame(0, Matricula::count());
    }

    public function test_no_se_puede_confirmar_el_pago_de_otro_estudiante(): void
    {
        $this->configurarStripe();
        $this->pagoPendiente($this->crearUsuarioConRol(User::ROL_ESTUDIANTE), $this->grupoSuelto());
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/inscripcion-en-linea/confirmar', ['session_id' => 'cs_test_9'])->assertNotFound();
    }

    public function test_sin_stripe_paga_con_la_pasarela_simulada_y_queda_matriculado(): void
    {
        config(['services.stripe.secret' => null]);
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->create(['user_id' => $estudiante->id]);
        $grupo = $this->grupoSuelto();

        $this->getJson('/api/v1/inscripcion-en-linea/configuracion')->assertJsonPath('pasarela', 'simulada');
        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $grupo->id, 'metodo_pago_id' => $metodo->id])->assertCreated();

        $this->assertSame(1, Matricula::where('user_id', $estudiante->id)->where('origen', 'web')->count());
        $this->assertSame(EstadoPago::Aprobado, Pago::sole()->estado);
    }

    public function test_un_pago_rechazado_no_matricula(): void
    {
        config(['services.stripe.secret' => null]);
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->fondosInsuficientes()->create(['user_id' => $estudiante->id]);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $this->grupoSuelto()->id, 'metodo_pago_id' => $metodo->id])
            ->assertUnprocessable();

        $this->assertSame(0, Matricula::count());
    }

    public function test_no_se_cobra_si_ya_esta_inscrito_en_ese_curso(): void
    {
        $this->configurarStripe();
        Http::fake();
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = $this->grupoSuelto();
        Matricula::factory()->create(['user_id' => $estudiante->id, 'grupo_id' => $grupo->id]);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $grupo->id])
            ->assertUnprocessable()
            ->assertJsonPath('message', fn (string $mensaje) => str_contains($mensaje, 'ya está matriculado'));

        Http::assertNothingSent();
        $this->assertSame(0, Pago::count());
    }

    public function test_un_modulo_que_solo_va_dentro_de_un_programa_no_se_compra_suelto(): void
    {
        config(['services.stripe.secret' => null]);
        $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->enConvocatoria()->create(['modulo_id' => Modulo::factory()->create(['se_oferta_por_separado' => false])->id]);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => $grupo->id, 'metodo_pago_id' => 1])
            ->assertUnprocessable()
            ->assertJsonPath('message', fn (string $mensaje) => str_contains($mensaje, 'solo se ofrece dentro de su programa'));
    }

    public function test_la_validacion_responde_en_espanol_y_el_docente_no_tiene_acceso(): void
    {
        $this->configurarStripe();
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'otro'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['tipo' => 'Elige si te inscribes a un programa o a un módulo suelto.']);

        $this->actuarComo(User::ROL_DOCENTE);
        $this->postJson('/api/v1/inscripcion-en-linea', ['tipo' => 'grupo', 'id' => 1])->assertForbidden();
    }

    private function configurarStripe(): void
    {
        config(['services.stripe.secret' => 'sk_test_prueba', 'services.stripe.moneda' => 'bob']);
    }

    private function grupoSuelto(float $precio = 200): Grupo
    {
        $modulo = Modulo::factory()->create(['se_oferta_por_separado' => true, 'precio' => $precio]);

        return Grupo::factory()->enConvocatoria()->create(['modulo_id' => $modulo->id]);
    }

    private function pagoPendiente(User $estudiante, Grupo $grupo): Pago
    {
        return Pago::create([
            'user_id' => $estudiante->id,
            'pasarela' => 'stripe',
            'concepto' => 'Módulo de prueba',
            'monto' => 200,
            'moneda' => 'BOB',
            'estado' => EstadoPago::Pendiente,
            'codigo_transaccion' => 'TX-PRUEBA-1',
            'referencia_externa' => 'cs_test_9',
            'inscripcion' => ['tipo' => 'grupo', 'id' => $grupo->id],
        ]);
    }
}
