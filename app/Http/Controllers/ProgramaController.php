<?php

namespace App\Http\Controllers;

use App\Enums\EstadoComercial;
use App\Http\Requests\StoreProgramaRequest;
use App\Http\Requests\UpdateProgramaRequest;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class ProgramaController extends Controller
{
    public function index(Request $request): View
    {
        $buscar = $request->query('buscar');
        $estado = $request->query('estado');

        $programas = Programa::query()
            ->withCount(['modulos', 'cohortes'])
            ->when($buscar, fn ($q, $buscar) => $q->where(function ($sub) use ($buscar) {
                $sub->whereLike('nombre', "%{$buscar}%")
                    ->orWhereLike('codigo', "%{$buscar}%");
            }))
            ->when($estado, fn ($q, $estado) => $q->where('estado_comercial', $estado))
            ->orderBy('codigo')
            ->paginate(15)
            ->withQueryString();

        return view('programas.index', [
            'programas' => $programas,
            'buscar' => $buscar,
            'estado' => $estado,
            'estados' => EstadoComercial::cases(),
        ]);
    }

    public function create(): View
    {
        return view('programas.create', [
            'modulos' => $this->catalogoDeModulos(),
            'elegidos' => array_values(old('modulos', [])),
        ]);
    }

    /**
     * Crea el programa y, en la misma transaccion, sus modulos. Despues se
     * queda en la misma pantalla (la de edicion), que es identica.
     */
    public function store(StoreProgramaRequest $request): RedirectResponse
    {
        $datos = $request->validated();

        $programa = DB::transaction(function () use ($datos) {
            $programa = Programa::create($this->datosDelPrograma($datos) + ['cantidad_modulos' => 1]);
            $this->guardarModulos($programa, $datos['modulos'] ?? []);

            return $programa;
        });

        return redirect()->route('programas.edit', $programa)
            ->with('exito', $this->mensajeDeGuardado($programa, 'creado'));
    }

    public function show(Programa $programa): View
    {
        $programa->load(['modulos', 'cohortes.grupos']);

        return view('programas.show', [
            'programa' => $programa,
            'tieneCohortes' => $programa->cohortes->isNotEmpty(),
        ]);
    }

    /** La misma pantalla que al crear: datos a la izquierda, modulos a la derecha. */
    public function edit(Programa $programa): View
    {
        $programa->load('modulos')->loadCount('cohortes');

        return view('programas.edit', [
            'programa' => $programa,
            'modulos' => $this->catalogoDeModulos(),
            // Tras un error de validacion manda lo que el usuario habia armado.
            'elegidos' => session()->hasOldInput()
                ? array_values(old('modulos', []))
                : $programa->modulos->map(fn (Modulo $modulo) => ['id' => $modulo->id])->all(),
            'tieneCohortes' => $programa->cohortes_count > 0,
        ]);
    }

    /**
     * Guarda los datos y, si el formulario envio la lista de modulos, deja el
     * programa exactamente con esos modulos y en ese orden.
     */
    public function update(UpdateProgramaRequest $request, Programa $programa): RedirectResponse
    {
        $datos = $request->validated();
        $sincronizarModulos = $request->boolean('modulos_enviados');

        if ($sincronizarModulos) {
            $conservados = collect($datos['modulos'] ?? [])->pluck('id')->filter();

            // RN 2.8: no se quita un modulo que ya tiene alumnos inscritos.
            $bloqueado = $programa->modulos()
                ->whereNotIn('modulos.id', $conservados)
                ->get()
                ->first(fn (Modulo $modulo) => $this->tieneInscritos($programa, $modulo));

            if ($bloqueado) {
                throw ValidationException::withMessages([
                    'modulos' => "No se puede quitar \"{$bloqueado->nombre}\": ya hay alumnos inscritos en sus grupos dentro de este programa.",
                ]);
            }
        }

        DB::transaction(function () use ($programa, $datos, $sincronizarModulos) {
            $programa->update($this->datosDelPrograma($datos));

            if ($sincronizarModulos) {
                $this->guardarModulos($programa, $datos['modulos'] ?? []);
            }
        });

        return redirect()->route('programas.edit', $programa)
            ->with('exito', $this->mensajeDeGuardado($programa, 'guardado'));
    }

    /** RN 2.7: no se elimina un programa con relaciones; se cierra. */
    public function destroy(Programa $programa): RedirectResponse
    {
        if ($programa->modulos()->exists() || $programa->cohortes()->exists()) {
            return redirect()->route('programas.index')->with(
                'error',
                "No se puede eliminar \"{$programa->nombre}\": tiene módulos asignados o cohortes abiertas. Ciérralo en su lugar."
            );
        }

        $nombre = $programa->nombre;
        $programa->delete();

        return redirect()->route('programas.index')->with('exito', "Programa \"{$nombre}\" eliminado.");
    }

    /*
    |--------------------------------------------------------------------------
    | Modulos del programa
    |--------------------------------------------------------------------------
    */

    /**
     * Ya no es una pantalla aparte: los modulos se arman en la misma pantalla
     * del programa. Se conserva la ruta para los enlaces antiguos.
     */
    public function estructura(Programa $programa): RedirectResponse
    {
        return redirect()->route('programas.edit', $programa);
    }

    /** Agrega un modulo al final del programa. */
    public function agregarModulo(Request $request, Programa $programa): RedirectResponse
    {
        $datos = $request->validate([
            'modulo_id' => ['required', 'exists:modulos,id'],
        ]);

        // RN 2.2: un modulo no se agrega dos veces al mismo programa.
        if ($programa->modulos()->whereKey($datos['modulo_id'])->exists()) {
            return back()->with('error', 'Ese módulo ya está en el programa.');
        }

        $modulo = Modulo::findOrFail($datos['modulo_id']);

        $programa->modulos()->attach($modulo->id, ['orden' => $programa->siguienteOrden()]);

        return back()->with('exito', "Módulo \"{$modulo->nombre}\" agregado en la posición ".($programa->modulosAsignados()).'.');
    }

    /** Quita un modulo y recompacta el orden para no dejar huecos. */
    public function quitarModulo(Programa $programa, Modulo $modulo): RedirectResponse
    {
        // RN 2.8: no se quita un modulo de un programa que ya tiene alumnos inscritos.
        if ($this->tieneInscritos($programa, $modulo)) {
            return back()->with(
                'error',
                "No se puede quitar \"{$modulo->nombre}\": ya hay alumnos inscritos en sus grupos dentro de este programa."
            );
        }

        DB::transaction(function () use ($programa, $modulo) {
            $programa->modulos()->detach($modulo->id);
            $this->recompactarOrden($programa);
        });

        return back()->with('exito', "Módulo \"{$modulo->nombre}\" quitado del programa.");
    }

    /**
     * Mueve un modulo una posicion arriba o abajo.
     * Se intercambian los ordenes de los dos modulos implicados.
     */
    public function moverModulo(Request $request, Programa $programa, Modulo $modulo): RedirectResponse
    {
        $datos = $request->validate([
            'direccion' => ['required', 'in:arriba,abajo'],
        ]);

        $modulos = $programa->modulos; // ordenados por pivot.orden
        $posicion = $modulos->search(fn (Modulo $m) => $m->id === $modulo->id);

        if ($posicion === false) {
            return back()->with('error', 'Ese módulo no está en el programa.');
        }

        $destino = $datos['direccion'] === 'arriba' ? $posicion - 1 : $posicion + 1;

        if ($destino < 0 || $destino >= $modulos->count()) {
            return back(); // ya esta en el extremo, no hay nada que hacer
        }

        // Importante: los datos del pivote (el 'orden') solo vienen en las
        // instancias de la relacion. El $modulo que inyecta la ruta NO los trae.
        $actual = $modulos->get($posicion);
        $otro = $modulos->get($destino);

        // El unique(programa_id, orden) impide tener dos veces el mismo orden,
        // asi que se pasa por un valor temporal antes de intercambiar. Tiene que
        // ser positivo: el CHECK ck_pm_orden exige orden > 0, asi que se usa un
        // hueco por encima del maximo actual en lugar de un negativo.
        DB::transaction(function () use ($programa, $actual, $otro) {
            $ordenA = $actual->pivot->orden;
            $ordenB = $otro->pivot->orden;
            $temporal = $programa->siguienteOrden();

            $programa->modulos()->updateExistingPivot($actual->id, ['orden' => $temporal]);
            $programa->modulos()->updateExistingPivot($otro->id, ['orden' => $ordenA]);
            $programa->modulos()->updateExistingPivot($actual->id, ['orden' => $ordenB]);
        });

        return back()->with('exito', 'Orden actualizado.');
    }

    /** Cambia el estado comercial del programa. */
    public function cambiarEstado(Request $request, Programa $programa): RedirectResponse
    {
        $datos = $request->validate([
            'estado_comercial' => ['required', 'string'],
        ]);

        $destino = EstadoComercial::tryFrom($datos['estado_comercial']);

        if (! $destino) {
            return back()->with('error', 'Estado no válido.');
        }

        if (! $programa->estado_comercial->puedePasarA($destino)) {
            return back()->with(
                'error',
                "No se puede pasar de {$programa->estado_comercial->etiqueta()} a {$destino->etiqueta()}."
            );
        }

        if ($destino === EstadoComercial::Abierto) {
            // RN 2.4: datos completos.
            if (! $programa->datosCompletos()) {
                return back()->with('error', 'Para abrir el programa falta: '.implode(', ', $programa->datosFaltantes()).'.');
            }

            // RN 2.5: no puede abrirse con menos modulos que cantidad_modulos.
            if (! $programa->estructuraCompleta()) {
                return back()->with(
                    'error',
                    'No se puede abrir el programa: tiene '.$programa->indicadorEstructura()
                    .'. Completa la estructura primero.'
                );
            }
        }

        // RN 2.6
        if ($destino === EstadoComercial::Borrador && $programa->tieneActividad()) {
            return back()->with('error', 'No se puede volver a borrador: el programa ya tiene cohortes abiertas.');
        }

        $modulosAbiertos = 0;

        if ($destino === EstadoComercial::Abierto) {
            // Al abrir el programa se abren tambien sus modulos en borrador:
            // sin eso no se podria crear la cohorte (RN 3.2).
            $enBorrador = $programa->modulos()
                ->where('estado_comercial', EstadoComercial::Borrador)
                ->get();

            $incompletos = $enBorrador->reject(fn (Modulo $modulo) => $modulo->datosCompletos());

            if ($incompletos->isNotEmpty()) {
                return back()->with(
                    'error',
                    'No se puede abrir el programa: a estos módulos les faltan datos (horas o precio): '
                    .$incompletos->pluck('nombre')->join(', ').'.'
                );
            }

            $modulosAbiertos = $enBorrador->count();
        }

        DB::transaction(function () use ($programa, $destino, $modulosAbiertos) {
            $programa->update(['estado_comercial' => $destino]);

            if ($modulosAbiertos > 0) {
                Modulo::whereIn('id', $programa->modulos()->select('modulos.id'))
                    ->where('estado_comercial', EstadoComercial::Borrador)
                    ->update(['estado_comercial' => EstadoComercial::Abierto]);
            }
        });

        return back()->with(
            'exito',
            "Programa ahora en estado {$destino->etiqueta()}."
            .($modulosAbiertos > 0 ? " También se abrieron {$modulosAbiertos} módulo(s) que estaban en borrador." : '')
        );
    }

    /**
     * Los campos propios del programa. Cuando el formulario envia la lista de
     * modulos, cantidad_modulos se deduce de ella: ya no se escribe a mano.
     *
     * @param  array<string, mixed>  $datos
     * @return array<string, mixed>
     */
    private function datosDelPrograma(array $datos): array
    {
        $programa = Arr::except($datos, ['modulos', 'modulos_enviados']);

        if (! empty($datos['modulos_enviados'])) {
            $programa['cantidad_modulos'] = max(1, count($datos['modulos'] ?? []));
        } elseif (! isset($programa['cantidad_modulos'])) {
            unset($programa['cantidad_modulos']);
        }

        return $programa;
    }

    /**
     * Catalogo para elegir modulos existentes sin salir del formulario.
     *
     * @return Collection<int, Modulo>
     */
    private function catalogoDeModulos(): Collection
    {
        return Modulo::orderBy('codigo')->get(['id', 'codigo', 'nombre', 'horas', 'precio']);
    }

    /**
     * Deja el programa con exactamente estos modulos, en este orden. Los que
     * traen id ya existen; los demas se crean en borrador.
     *
     * @param  array<int, array{id?: int|null, codigo?: string|null, nombre?: string|null, horas?: int|string|null, precio?: float|string|null}>  $modulos
     */
    private function guardarModulos(Programa $programa, array $modulos): void
    {
        // Se quitan todos primero: reordenar en sitio chocaria con el
        // unique(programa_id, orden).
        $programa->modulos()->detach();

        // validated() arma el arreglo regla por regla y puede desordenar los
        // indices; el orden del programa es el de la lista enviada.
        foreach (collect($modulos)->sortKeys()->values() as $posicion => $item) {
            $moduloId = $item['id']
                ?? Modulo::create(Arr::only($item, ['codigo', 'nombre', 'horas', 'precio']))->id;

            $programa->modulos()->attach($moduloId, ['orden' => $posicion + 1]);
        }
    }

    /** RN 2.8: hay alumnos inscritos en grupos de este modulo dentro del programa. */
    private function tieneInscritos(Programa $programa, Modulo $modulo): bool
    {
        return DB::table('matriculas')
            ->join('grupos', 'grupos.id', '=', 'matriculas.grupo_id')
            ->whereIn('grupos.cohorte_id', $programa->cohortes()->select('id'))
            ->where('grupos.modulo_id', $modulo->id)
            ->exists();
    }

    private function mensajeDeGuardado(Programa $programa, string $accion): string
    {
        $asignados = $programa->modulosAsignados();

        return "Programa {$accion} con {$asignados} módulo(s).";
    }

    /** Deja los ordenes como 1,2,3... sin huecos. */
    private function recompactarOrden(Programa $programa): void
    {
        $modulos = $programa->modulos()->get();

        // Primero se aparcan por encima del maximo actual para no chocar con el
        // unique(programa_id, orden). No se usan negativos porque el CHECK
        // ck_pm_orden solo admite orden > 0.
        $offset = (int) $programa->modulos()->max('orden');

        foreach ($modulos as $i => $modulo) {
            $programa->modulos()->updateExistingPivot($modulo->id, ['orden' => $offset + $i + 1]);
        }

        foreach ($modulos as $i => $modulo) {
            $programa->modulos()->updateExistingPivot($modulo->id, ['orden' => $i + 1]);
        }
    }
}
