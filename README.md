<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/sergiofy-icon-dark.svg">
    <img src="public/sergiofy-icon.svg" alt="" width="96" height="96">
  </picture>
</p>

<h1 align="center">Sergiofy</h1>

Reproductor de música en el navegador que arma tu cola de reproducción a partir de enlaces de YouTube. Pegas uno o varios enlaces y se suman a la lista sin interrumpir lo que está sonando.

**Pruébalo aquí: <https://sergiobytes.github.io/music-player-sergiobytes/>**

## Tecnologías

- [TypeScript](https://www.typescriptlang.org/) en modo `strict`, sin frameworks: el DOM se maneja a mano.
- [Vite](https://vite.dev/) para el servidor de desarrollo y el build.
- [Tailwind CSS v4](https://tailwindcss.com/) con variables CSS para los 12 temas.
- [Vitest](https://vitest.dev/) con [happy-dom](https://github.com/capricorn86/happy-dom) para las pruebas.
- [API del reproductor IFrame de YouTube](https://developers.google.com/youtube/iframe_api_reference) y oEmbed para títulos.
- GitHub Actions + GitHub Pages: pruebas, verificación de tipos, build y despliegue en cada push a `main`.

## Características

- **Cola de reproducción**: pega uno o varios enlaces a la vez (separados por espacios, comas o saltos de línea).
- **Playlists completas**: pega el enlace de una playlist pública y todos sus videos se suman a la cola.
- **La cola avanza sola**: cuando una canción termina, sale de la lista y empieza la siguiente.
- **Historial "Escuchadas"**: las canciones que terminan quedan en la pestaña *Escuchadas* (las últimas 50, sin repetir) para volver a agregarlas a la cola con un clic.
- **Playlists guardadas**: en la pestaña *Playlists* puedes crear una playlist vacía e ir agregándole canciones, o empezarla con tu cola o con enlaces de YouTube.
  - Agrega canciones pegando enlaces dentro de la playlist, o con el botón **Agregar a playlist** de cualquier canción de la cola, de *Escuchadas* o de *Sonando ahora*.
  - **Reproducir** reemplaza la cola (con opción de deshacer) y **Agregar** la suma al final. Tocar una canción de la playlist la reproduce desde ahí.
  - Se pueden renombrar, eliminar (con deshacer) y respaldar: **Exportar** descarga un archivo `.json` e **Importar** lo restaura, por ejemplo en otro navegador.
- **Controles completos**: reproducir/pausa, anterior, siguiente, barra de progreso y volumen con botón de silencio.
- **Aleatorio y repetición**: repetir una sola canción, o repetir toda la lista (en ese modo las canciones no se quitan al terminar).
- **Reordenar arrastrando** las canciones de la lista (con mouse).
- **Deshacer**: al quitar una canción o vaciar la lista aparece un aviso con el botón *Deshacer*; vaciar la lista además pide confirmación.
- **Recuerda tu sesión**: la cola, la canción actual, el historial, el volumen y los modos se guardan en el `localStorage` del navegador (claves `rola-state-v1`, `rola-playlists-v1` y `rola-theme`; conservan el nombre anterior de la app, Rola, para no perder lo ya guardado).
- **12 temas de color**: 9 oscuros (Atardecer, Medianoche, Bosque, Neón, Océano, Cereza, Café, Grafito y Alto contraste) y 3 claros (Claro, Lavanda y Menta).
- **Diseño adaptable**: funciona en teléfonos, tablets y escritorio.
- **Atajos de teclado** para controlar la música sin usar el mouse.
- Si un video no permite reproducirse fuera de YouTube, se marca y se salta automáticamente.

## Enlaces compatibles

| Formato             | Ejemplo                                       |
| ------------------- | --------------------------------------------- |
| Video normal        | `https://www.youtube.com/watch?v=dQw4w9WgXcQ` |
| Enlace corto        | `https://youtu.be/dQw4w9WgXcQ`                |
| Shorts              | `https://www.youtube.com/shorts/<id>`         |
| YouTube Music       | `https://music.youtube.com/watch?v=<id>`      |
| Embed / live        | `https://www.youtube.com/embed/<id>`          |
| ID del video, solo  | `dQw4w9WgXcQ`                                 |
| Playlist completa   | `https://www.youtube.com/playlist?list=<id>`  |

De cada playlist se agregan como máximo los primeros 200 videos, que es lo que permite leer el reproductor de YouTube. Un enlace de video que trae `&list=…` (por ejemplo, uno copiado mientras suena una playlist) agrega solo ese video. Para agregar la playlist completa, usa el enlace de la playlist (botón **Compartir** en la página de la playlist).

## Atajos de teclado

| Tecla               | Acción             |
| ------------------- | ------------------ |
| `Espacio`           | Reproducir / pausa |
| `Shift` + `→`       | Siguiente          |
| `Shift` + `←`       | Anterior           |
| `M`                 | Silenciar          |
| `Enter`             | Agregar los enlaces escritos (en el campo de texto) o reproducir la canción seleccionada (en la lista) |

## Requisitos

- [Node.js](https://nodejs.org/) 22.12 o superior (Vitest 5 ya no funciona con Node 20)
- npm

## Empezar

```bash
# Clonar el repositorio
git clone https://github.com/sergiobytes/music-player-sergiobytes.git
cd music-player-sergiobytes

# Instalar dependencias
npm install

# Servidor de desarrollo en http://localhost:5173
npm run dev
```

## Scripts

| Comando              | Descripción                                                    |
| -------------------- | -------------------------------------------------------------- |
| `npm run dev`        | Inicia el servidor de desarrollo con recarga en vivo           |
| `npm test`           | Corre las pruebas una vez                                      |
| `npm run test:watch` | Corre las pruebas y las repite al guardar cambios              |
| `npm run typecheck`  | Verifica los tipos con `tsc` (no genera archivos)              |
| `npm run build`      | Verifica los tipos y genera la versión de producción en `dist/` |
| `npm run preview`    | Sirve localmente la versión compilada de `dist/`               |

## Pruebas

Las pruebas viven junto al código (`src/core/*.test.ts`) y cubren la lógica sin pantalla:

- **`youtube`**: todos los formatos de enlace de la tabla de arriba, los enlaces que deben rechazarse y la lectura de playlists.
- **`queue`**: agregar, quitar, vaciar, reordenar y reemplazar la cola, con sus "deshacer".
- **`playlists`**: crear, renombrar, eliminar, y que exportar e importar conserve los datos.

La API de YouTube se reemplaza por un doble ([`src/test/fake-youtube.ts`](src/test/fake-youtube.ts)) y happy-dom da `localStorage` y `document`, así que las pruebas no usan la red.

## Despliegue en GitHub Pages

El sitio se publica en <https://sergiobytes.github.io/music-player-sergiobytes/> mediante el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que corre las pruebas, verifica los tipos, compila el proyecto y lo despliega en GitHub Pages cada vez que se hace push a `main`. Si una prueba o la verificación de tipos falla, no se despliega. También se puede ejecutar a mano desde la pestaña [Actions](https://github.com/sergiobytes/music-player-sergiobytes/actions) con *Run workflow*.

Si haces un fork, activa Pages en tu copia: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Tu sitio quedará en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

Vite está configurado con `base: './'` (rutas relativas), así que el sitio funciona en la subruta del repositorio sin cambiar nada.

## Estructura del proyecto

```
.
├── .github/workflows/deploy.yml   # Despliegue automático a GitHub Pages
├── public/                        # Se copia tal cual al sitio publicado
│   ├── favicon.svg, favicon-32.png
│   ├── apple-touch-icon.png       # Ícono al agregar la app a la pantalla de inicio en iOS
│   ├── manifest.webmanifest       # Nombre e íconos para Android y "Instalar app"
│   ├── icon-192.png, icon-512.png, sergiofy-icon.svg
│   ├── maskable-512.png, sergiofy-maskable.svg   # Versión que Android recorta a su forma
│   └── sergiofy-icon-dark.svg     # Variante oscura (se usa en este README)
├── src/
│   ├── main.ts                    # Punto de entrada: conecta las vistas con el estado y arranca el reproductor
│   ├── types.ts                   # Tipos compartidos: canción, cola, historial, estado, playlist
│   ├── youtube-iframe.d.ts        # Tipos de la API de YouTube que usa Sergiofy
│   ├── style.css                  # Tailwind, variables de los temas y componentes
│   ├── core/                      # Lógica y datos, sin tocar la pantalla
│   │   ├── state.ts               # Estado guardado (cola, historial, preferencias) y aviso de cambios
│   │   ├── youtube.ts             # Enlaces, lectura de playlists de YouTube y títulos
│   │   ├── player.ts              # Reproductor de YouTube y control de la reproducción
│   │   ├── queue.ts               # Agregar, quitar, vaciar, reordenar y reemplazar la cola
│   │   ├── playlists.ts           # Playlists guardadas y su respaldo
│   │   ├── demo.ts                # Playlist de ejemplo de la primera visita
│   │   └── *.test.ts              # Pruebas de los módulos anteriores
│   ├── test/
│   │   └── fake-youtube.ts        # Doble de la API de YouTube para las pruebas
│   └── ui/                        # Pantalla: cada vista se dibuja y maneja sus eventos
│       ├── dom.ts                 # Utilidades compartidas (elementos tipados, formato, íconos)
│       ├── tabs.ts                # Pestañas y playlist abierta
│       ├── toast.ts, dialogs.ts   # Avisos y diálogo de playlist
│       ├── themes.ts              # Temas de color y su menú
│       ├── now-playing.ts         # Panel "Sonando ahora"
│       ├── controls.ts            # Barra del reproductor y atajos de teclado
│       ├── add-form.ts            # Campo para pegar enlaces
│       ├── queue-view.ts          # Pestaña Cola (y el botón de la playlist de ejemplo)
│       ├── recent-view.ts         # Pestaña Escuchadas
│       ├── playlists-view.ts      # Pestaña Playlists (lista y detalle)
│       ├── playlist-actions.ts    # Acciones sobre playlists
│       └── playlist-picker.ts     # Menú "Agregar a playlist"
├── index.html                     # Estructura de la interfaz
├── tsconfig.json                  # TypeScript estricto; tsc solo verifica, Vite compila
└── vite.config.js                 # Vite, Tailwind y la configuración de Vitest
```

Los módulos de `core/` cambian el estado y llaman a `commit()`; las vistas de `ui/` están suscritas y se vuelven a dibujar con cada cambio.

### Playlist de ejemplo

En la primera visita (sin nada guardado en el navegador), la cola vacía ofrece **Cargar playlist de ejemplo**. Carga las canciones de [`src/core/demo.ts`](src/core/demo.ts) sin empezar a reproducir. Para configurarla, agrega IDs de video a esa lista; deben ser videos que permitan inserción en otros sitios. Mientras la lista esté vacía, el botón no aparece.

### Agregar un tema

1. En [`src/style.css`](src/style.css), copia un bloque `[data-theme="..."]` con un nuevo nombre y cambia sus colores.
2. En [`src/ui/themes.ts`](src/ui/themes.ts), agrega el tema al arreglo `THEMES` con su `id`, `name`, `dark` (`true` si es oscuro, para agruparlo en el menú) y los tres colores de muestra.

## Notas

- La reproducción usa la [API del reproductor IFrame de YouTube](https://developers.google.com/youtube/iframe_api_reference), por lo que se necesita conexión a internet.
- Algunos videos tienen la inserción desactivada por su autor; esos no se pueden reproducir aquí y se saltan.
- Los títulos y nombres de canal se obtienen del servicio oEmbed de YouTube y se guardan junto con la cola.
- En teléfonos, el volumen se controla con los botones del dispositivo, y reordenar arrastrando no está disponible en pantallas táctiles.
- Las playlists viven solo en el navegador donde se crearon. Para pasarlas a otro dispositivo o tener un respaldo, usa **Exportar** e **Importar**.
