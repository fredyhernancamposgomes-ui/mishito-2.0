# Taller Salvaje

Vertical slice de un juego **2D top-down cozy** con mundo por biomas, recolección,
crafteo, automatización, oleadas nocturnas y jefe.
Hecho con **Godot 4.7** y arte placeholder generado por código.

![Vista del prototipo](docs/preview.png)

La mochila se abre con el icono o con Tab/I, y muestra cada material con su cantidad:

![Mochila con iconos](docs/preview_mochila.png)

El banco de trabajo lista las recetas con icono, costo y botón de crear:

![Banco de trabajo](docs/preview_crafteo.png)

El taller funcionando: taladro → horno → cofre, con la cadena produciendo sola:

![Taller automático](docs/preview_taller.png)

La noche trae oleadas; cada tres noches aparece el Devorador:

![Oleada nocturna y jefe](docs/preview_oleada.png)

Un bosque de cristal al amanecer, con niebla y cerezos cerca:

![Bosque de cristal](docs/preview_cristal.png)

De noche el mundo se tiñe de azul y la luz del jugador ilumina el camino:

![Noche con luciérnagas](docs/preview_noche.png)

Las tierras altas se levantan en terrazas de roca: los acantilados bloquean el paso
y algunas laderas tienen rampas transitables.

![Tierras altas y acantilados](docs/preview_montana.png)

La mina abandonada aparece cerca del spawn, con montículo, vigas de madera, riel y
una etiqueta que solo se muestra al acercarse.

![Entrada de la mina abandonada](docs/preview_mina.png)

## Cómo ejecutarlo

La forma más rápida: doble clic en **`run.bat`**.

O abrí Godot 4.7, importá esta carpeta (`C:\videjuegos proyecto`) buscando
`project.godot` y presioná **F5**.

También desde consola:

```powershell
& "C:\Users\carlos\AppData\Local\Programs\Godot\Godot_v4.7.2-stable_win64.exe" --path "C:\videjuegos proyecto"
```

Para correr el test automático: doble clic en **`test.bat`** (o `godot --headless --path . -- --test`).
Son **58 chequeos**: mundo, biomas, agua y nado, clima, día/noche, relieve de
montañas, acantilados y rampas, estructuras, construcción, cadena de producción,
combate, jefe, objetivos, guardado y paneles de UI.

El diseño completo, alcance por fases y decisiones técnicas están en
**[`docs/DISENO.md`](docs/DISENO.md)**. La expansión de exploración (montañas,
minas, mazmorras, criaturas y crafteo 3×3) está definida en
**[`docs/DISENO_EXPLORACION.md`](docs/DISENO_EXPLORACION.md)**.

## Controles

| Entrada | Acción |
|---|---|
| WASD / flechas | Mover |
| Shift | Correr |
| E / Espacio | Recolectar recurso o retirar lo producido por una máquina |
| Clic izquierdo / F | Atacar |
| B | Abrir/cerrar modo construcción |
| 1–3 (en construcción) | Elegir taladro, horno o cofre |
| Clic izquierdo (en construcción) | Colocar la máquina |
| Esc (en construcción) | Salir del modo construcción |
| C | Abrir/cerrar banco de trabajo |
| Tab / I | Abrir/cerrar mochila |
| F1 | Abrir/cerrar ayuda |
| Esc | Cerrar cualquier panel |
| 1–9 | Elegir herramienta o arma |
| F5 | Guardar |
| F9 | Cargar |

## Qué incluye este vertical slice

- Mundo por chunks con semilla (sin borde; se generan 3×3 alrededor del jugador).
- **Protagonista pato** con sprites de caminata/nado, sombra y balanceo.
- **Física real**: árboles, rocas y máquinas son sólidos; el agua no bloquea pero
  frena y activa la animación de nado.
- **12 biomas** con paleta y vegetación propias: pradera, bosque, bosque otoñal,
  bosque de cerezos, pantano, desierto, tundra nevada, tierras altas, bosque de
  cristal, tierras de brasas, playa, agua y aguas profundas.
- **Relieve por niveles 0–3**: las tierras altas se vuelven roca, los acantilados
  tienen colisión y las rampas marcadas con escalones permiten subir.
- **Generador de estructuras data-driven** (`data/structures.json`): la mina
  abandonada y las ruinas antiguas se colocan de forma determinista, con muros
  sólidos y entrada visible. La mina garantizada se ubica cerca del spawn.
- Ríos y lagos por ruido, con orillas, agua poco profunda y espuma.
- **Clima dinámico** según el bioma: lluvia, tormenta, nieve, niebla, pétalos,
  hojas, luciérnagas, polvo, ceniza y destellos de cristal.
- **Ciclo día/noche** de 8 minutos con tinte de pantalla y luz del jugador.
- Árboles, rocas, cactus, cristales, hongos y juncos recolectables, con dureza,
  tamaño variable y herramienta recomendada.
- **UI con iconos**: estado con acceso a mochila, vida, hotbar de 9 ranuras,
  avisos de contexto, objetivos y ayuda F1. Nada depende de memorizar letras.
- **Mochila cerrable** con grilla de 20 slots, iconos, cantidades y tooltips.
- **Banco de trabajo** con tarjetas de receta, iconos, costos y botón “Crear”.
- Inventario, hotbar y **ocho recetas**: hacha/pico de piedra, espada, pala,
  antorcha, linterna de cristal y versiones de lingote para hacha y pico.
- **Construcción** con fantasma y validación: taladro, horno y cofre.
- **Automatización a ticks fijos de 10 Hz**: el taladro produce mineral, el horno
  lo convierte en lingote y el cofre almacena lo producido.
- **Combate**: vida del jugador, ataque cuerpo a cuerpo con herramienta o arma,
  muerte y rescate en el taller.
- **Oleadas nocturnas** de brutos y un **jefe cada tres noches** (el Devorador).
- **Cadena de objetivos** visible en la HUD: taladro → lingote → sobrevivir la
  noche → derrotar al jefe.
- Guardado/carga v2 en `user://savegame.json`: inventario, mundo, máquinas,
  progreso, vida, día y hora. También guarda al cerrar.
- Viñeta atmosférica y sprites pixel art placeholder.

## Argumentos de depuración

Se pasan después de `--`, por ejemplo:

```powershell
.\herramientas\bin\godot.cmd --path . -- --seed=12345 --at=60,-684 --time=0.34 --weather=fog --shot
```

| Argumento | Efecto |
|---|---|
| `--seed=N` | Semilla fija del mundo (misma semilla, mismo mundo) |
| `--at=X,Y` | Aparecer en el tile X,Y |
| `--mine` | Aparecer frente a la mina abandonada garantizada |
| `--ruin` | Aparecer frente a las ruinas antiguas garantizadas |
| `--mountain` | Aparecer en un acantilado de tierras altas |
| `--time=0..1` | Hora del ciclo (0.5 = mediodía, 0.0 = medianoche) |
| `--weather=rain\|snow\|fog\|petals\|leaves\|fireflies\|dust\|ash\|sparkles\|storm\|clear` | Forzar clima |
| `--fresh` | Ignorar la partida guardada y empezar de cero |
| `--demo` | Construir un taller de demostración y simular 24 s de producción |
| `--wave` | Forzar una oleada de brutos cerca del jugador |
| `--boss` | Forzar una oleada con el Devorador |
| `--sim=SEGUNDOS` | Adelantar la simulación de máquinas sin esperar |
| `--bench=SEGUNDOS` | Medir FPS promedio, imprimir `BENCH avg_fps=...` y salir |
| `--fps` | Mostrar FPS en la HUD |
| `--shot` | Guardar `user://shot.png` y salir |
| `--shot-inv` | Abrir la mochila con materiales y sacar captura |
| `--shot-craft` | Abrir el banco de trabajo con materiales y sacar captura |
| `--test` | Correr el test de humo |

`godot --headless --path . --script res://scripts/scan_biomes.gd -- --seed=12345`
lista la proporción de biomas y sugiere coordenadas pintorescas.

## Estructura

```
data/        items, recetas, máquinas, enemigos y objetivos en JSON
scenes/      main.tscn
scripts/     main, world, world_gen, chunk, structure, structure_gen,
             weather, day_night, player, resource_node, hud, art,
             game_data, game_state, machine, machine_manager, enemy,
             wave_manager, objectives, smoke_test
docs/        diseño y capturas
```

## Roadmap

1. **Fase 0:** mundo, biomas, clima, día/noche, recolección, crafteo y guardado. ✅
2. **Fase 1 (parcial):** construcción, cofres, combate, oleadas y jefe. ✅
3. **Fase 1.5 (en curso):** relieve de montañas, acantilados, rampas y generador de
   estructuras con mina y ruinas. La mina completa (interior, vetas, derrumbe) y la
   Mazmorra de raíces llegan después. 🔄
4. **Fase 2:** cintas, energía y más máquinas; simulación ya preparada. ⬜
5. **Fase 3:** más biomas, moneda local, NPCs y plantas de procesamiento. ⬜
6. **Fase 4:** co-op 2–4 jugadores con servidor autoritativo. ⬜
7. **Fase 5:** contenido, balance, pulido y export a Android. ⬜

La exportación a Android está pendiente: faltan los *export templates* de Godot
4.7.2 y el Android SDK en esta máquina.

## Licencia

Código bajo **MIT** (ver [`LICENSE`](LICENSE)). Las referencias de diseño y las
herramientas usadas están aclaradas en [`THIRD_PARTY.md`](THIRD_PARTY.md).
No se copió código ni assets de otros juegos.

## Nota sobre el arte

Los sprites de `scripts/art.gd` son placeholders. Para arte real, reemplazá
`Art.texture_for()` y `Art.make_player()` por `load("res://art/...png")`.
