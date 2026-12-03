# Gbarrantes25.github.io — Portafolio "BI Operations"

Portafolio profesional de **Giancarlo Barrantes**, consultor de Business
Intelligence y Data Analytics (Lima, Perú). Sitio estático publicado en
GitHub Pages, construido **100% con HTML5 semántico, CSS3 moderno y
JavaScript (ES6+) puro** — sin frameworks ni librerías de UI.

## Estructura del proyecto

```
Gbarrantes25.github.io/
├── index.html                # Página principal (secciones 01-06)
├── styles.css                # Design system mobile-first (tokens en :root)
├── app.js                    # Interactividad modular (15 módulos comentados)
├── terminos.html             # Términos y Condiciones (24 cláusulas + índice)
├── privacidad.html           # Política de Privacidad
├── sitemap.xml               # Mapa del sitio
├── README.md
└── Assets/
    └── Img/                  # Logo, iconos de stack, capturas y og-image
```

Separación clara de responsabilidades: estructura en el HTML, presentación
en `styles.css` (única hoja, organizada por componentes con índice) y
comportamiento en `app.js` (módulos aislados: un falle uno, el resto sigue).

## Identidad visual

- **Concepto**: "centro de mando de datos" — tema oscuro premium con acentos
  neón en azul, turquesa, púrpura y magenta.
- **Tipografías**: Space Grotesk (títulos) · Inter (texto) · JetBrains Mono
  (datos, etiquetas y consola). Cargadas de forma no bloqueante.
- **Firma visual**: consola SQL interactiva en el hero que consulta el propio
  portafolio, fondo de partículas de datos en canvas, ticker infinito de
  tecnologías y grid bento en "Sobre mí".

## Design system (styles.css)

- **Tokens en `:root`**: color (superficies, texto, acentos, estados),
  escala tipográfica fluida con `clamp()`, escala de espaciado, radios,
  sombras, curvas de movimiento (`--tr`, `--tr-bounce`) y escala de capas.
- **Mobile-first**: los estilos base apuntan a móvil y crecen con
  `@media (min-width: …)` junto a cada componente
  (breakpoints 480 · 600 · 768 · 940 · 1080).
- **Contraste AA**: `--faint` se aclaró de `#616e8b` a `#7e8aa6` para
  superar 4.5:1 sobre el fondo.

## Funcionalidades (app.js)

- Consola SQL con efecto de tipeo, resaltado de sintaxis y gráfico de barras
  animado (datos reales del portafolio leídos del propio HTML).
- Estado de disponibilidad en vivo según hora de Lima (UTC-5) y feriados.
- Contadores animados, reveal reversible al hacer scroll y scrollspy con
  `aria-current`.
- Servicios: selector de modalidad `<select>` nativo (Excel / Power BI /
  Híbrida / Python) que intercambia los alcances de los planes dashboard.
- Filtro de proyectos por dificultad con región `aria-live` que anuncia
  cuántos proyectos quedan visibles.
- Formulario de contacto con **validación en tiempo real** (mensajes inline
  vinculados con `aria-describedby`, estados `aria-invalid` y `.valid`) y
  **EmailJS cargado bajo demanda**: el SDK se descarga con el primer foco
  del formulario, no en la carga inicial.
- Botón "volver arriba", menú móvil accesible (Escape, clic fuera,
  `visibility` para retirar el foco de los enlaces cerrados).
- Ambos selectores miden su opción activa y ajustan su ancho en cualquier
  pantalla (nunca desbordan; recorte «…» como red de seguridad).

## Compatibilidad móvil (Android / iOS)

- **Aro del logo y ticker animados por `requestAnimationFrame`**, no por
  animaciones CSS: en Android el ahorro de batería o "Quitar animaciones"
  congelan las animaciones CSS; el motor JS sigue funcionando, se pausa
  fuera de pantalla y respeta el modo ligero.
- **Scroll suave garantizado por JS**: el navegador puede ignorar
  `scroll-behavior:smooth`; el bucle rAF interpola la posición (con easing),
  compensa la altura del navbar y cede ante el gesto del usuario.
- **`prefers-reduced-motion` como MODO LIGERO**, no apagado: se conservan
  fundidos y ambiente lento del ticker.
- Imágenes con `loading="lazy"`, `decoding="async"` y atributos
  `width`/`height` (evita el salto de layout). Nada desborda el contenedor
  en pantallas de 320px.

## Accesibilidad

Skip-link, landmarks semánticos, `aria-*` en controles dinámicos, foco
visible, contraste AA, formularios con errores anunciados y respaldo sin
JavaScript (contenido siempre visible, valores finales en contadores).

## Correcciones respecto a la versión anterior

1. `scripts.js` tenía **errores de sintaxis** (`MOD_LABELod]`, un `[`
   perdido en la lista de validación y selectores malformados como
   `'aref^="#"]'`) que impedían parsear el archivo completo: el sitio
   quedaba sin JS y el contenido `.reveal` invisible. Reparados.
2. `.plan-details ul[hidden]` estaba corrupto (`.plan-details ulidden]`):
   las listas de TODAS las modalidades se mostraban a la vez. Reparado.
3. Los hover de GitHub/LinkedIn/TikTok (`.social-row a[href*=…]`) estaban
   mal escritos y el navegador descartaba las reglas. Reparados.
4. `var(--tr-bounce)` se usaba sin estar definida: las transiciones de
   `.nav-cta` y `.p-link` se perdían en silencio. Ahora está declarada.
5. Duplicidad eliminada: dos bloques de scrollbar contradictorios, dos
   gestores de scroll suave que se pisaban y código comentado muerto.
6. El selector de servicios decía «Filtrar» igual que el de proyectos:
   ahora dice «Modalidad».

## Stack

- HTML5 → estructura semántica
- CSS3 → design system responsive (mobile-first), grid/flexbox, glassmorphism
- JavaScript (vanilla ES6+) → canvas, animaciones, EmailJS e interacciones
- EmailJS → envío del formulario sin backend (cargado bajo demanda)
- GitHub Pages → hosting y despliegue continuo
