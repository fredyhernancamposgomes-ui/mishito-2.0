# Terceros y referencias

Taller Salvaje es **MIT** y su código es propio. No se copió código ni assets de
los juegos o repositorios que se usaron como referencia de diseño.

## Motor

- **Godot Engine 4.7** — licencia MIT.
  <https://godotengine.org/license>

## Referencias de diseño (sin código ni assets incluidos)

Estos juegos se estudiaron para entender mecánicas, curvas y estructura de
contenido. Se reimplementaron las ideas en GDScript y se tradujeron datos de
balance a JSON propio:

- **Core Keeper** (Pugstorm) — progresión, automatización y biomas.
- **Necesse** (Fair Games) — exploración, combate y gestión de base.
- **Graveyard Keeper** (Lazy Bear Games) — cadenas de producción y humor.

## Referencias open source (solo estudio)

Se leyó su diseño y datos para inspirar mecánicas; **no se portó su código**.
Sus licencias no se aplican a este proyecto:

- **Mindustry** (GPLv3) — cadenas de producción y ratios.
- **Cataclysm: Dark Days Ahead** (CC-BY-SA) — recetas, materiales y progresión.
- **Shattered Pixel Dungeon** (GPLv3) — curvas de daño y generación.
- **Stendhal** (GPLv2) — economía y misiones.

## Herramientas

Ver [`herramientas/LEEME.md`](herramientas/LEEME.md). Todas son open source o
gratuitas: Godot, Python/Pillow, ImageMagick, FFmpeg, 7-Zip, Git LFS, GitHub CLI,
Tiled, Krita, Audacity y LMMS.

## Arte y audio

Todo el arte del prototipo se genera por código en `scripts/art.gd`. No hay
sprites, música ni sonidos de terceros incluidos en el repositorio.
