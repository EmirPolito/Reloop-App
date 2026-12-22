# Inicio (home)

La primera pestaña de la app. Arriba, fijo, el logo a la izquierda y, a la derecha, la lupa (abre la búsqueda), el corazón (abre favoritos) y el avatar (abre el perfil). Solo esa parte es azul; debajo va una hoja blanca (negra en oscuro) de esquinas redondeadas con una sola lista: los anuncios, las categorías, las publicaciones destacadas y las demás. Las notificaciones están en el nav.

La ruta que la muestra es `src/app/(app)/(tabs)/index.tsx`.

## Dónde está cada cosa

Los archivos numerados siguen el orden en que aparecen en la pantalla, de arriba hacia abajo.

| Archivo                             | Qué tiene                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `PantallaInicio.tsx`                | El archivo que junta todo: lee las publicaciones y los anuncios y arma la lista. **Empieza por aquí.**       |
| `1-cabecera.tsx`                    | El header fijo: el logo, la lupa, el corazón (sin fondo) y el avatar.                                   |
| `3-categorias.tsx`                  | "Categorías", "Todas" (quita el filtro) y los iconos, sin fondo (gris el elegido). Tocar uno filtra la lista.   |
| `4-anuncios.tsx`                    | Los anuncios de Premium, de uno en uno con desplazamiento lateral. Se pliegan al elegir una categoría.    |
| `6-filas.tsx`                       | Las filas de la lista: las destacadas (Premium), las gratis de dos en dos y los avisos de vacío y de error.  |
| `7-esqueleto.tsx`                   | Las tarjetas de carga (el `Skeleton` de HeroUI) mientras llegan las publicaciones.                           |
| `logica/filasInicio.ts`             | Qué filas lleva la lista y en qué orden. Lógica pura, con pruebas en `tests/domain.test.ts`.                 |
| `estilos.ts`                        | Los colores del inicio (`coloresInicio`) y los estilos que dependen del tema (`useEstilosInicio`).           |
| `components/TarjetaPublicacion.tsx` | La tarjeta con la foto completa y la info dentro: las destacadas; también la usan búsqueda, favoritos y perfil. |

Los anuncios viven en `features/anuncios` (datos, reglas, tarjeta y la pantalla para crearlos).

## Cómo funciona

- **Una sola lista.** Todo son filas de la misma `FlatList`, y solo se dibujan las que están cerca de la pantalla. La hoja recorta la lista en sus esquinas de arriba.
- **Header fijo.** Siempre a la vista. Es lo único azul (`components/FondoInicio.tsx`), con el logo, los iconos y la hora en blanco; el azul sigue un poco por detrás de la hoja (`RADIO_HOJA`), cuyo borde de arriba son olas (`components/OlaHoja.tsx`). No cambia al hacer scroll; solo su polvo se acelera al jalar para actualizar (`useRelojHeader`).
- **Jalar para actualizar.** En iPhone la rueda es propia (`components/RuedaActualizar.tsx`): un círculo de pedazos que se llenan al jalar; llena (`JALON_COMPLETO`), al soltar gira y se actualiza. En Android es la del sistema (`RefreshControl`). Las publicaciones ya llegan en vivo: esto confirma con el servidor que están al día (`refresh`) y, si no hay conexión, avisa.
- **Volver arriba.** Tras bajar una pantalla y media sale una flecha sobre el botón de crear (`components/BotonArriba.tsx`). Al tocarla la lista no recorre todo (se verían huecos en blanco): se desvanece, aparece arriba y aterriza suave.
- **Anuncios.** Solo los de quien tiene Premium vigente (`useAnuncios`). Van en una pila: el de enfrente completo y hasta dos detrás asomando por arriba. Al pasar, el de enfrente sale de lado (en zigzag, o hacia donde se arrastre) y vuelve al fondo, así que la pila nunca se vacía. La flecha ↗ de arriba a la derecha abre su link (la imagen no). Si no hay ninguno no se ponen (`conAnuncios`); con una categoría elegida se pliegan suave sin desmontarse (así al regresar no parpadean) y la lista vuelve arriba. Con más de uno pasan solos cada 4.5 s y abajo va una pastilla que dice en cuál vas (1/3).
- **Dos tipos de publicación.** Las de quien tiene Premium van en **Publicaciones destacadas**: una fila con desplazamiento lateral, con la foto en toda la tarjeta y la info dentro (`FilaDestacadas`, sin negritas y con la píldora de quien vende más grande: `semibold` y `encabezadoGrande`). Las de cuenta gratis van debajo, con el título "Todas las publicaciones" (o el nombre de la categoría elegida), de dos en dos, con la tarjeta de "Lo más destacado" de la búsqueda (`busqueda/components/TarjetaDestacada.tsx`).
- **Al cambiar de categoría.** Las publicaciones salen (se desvanecen y bajan un poco), se aplica el filtro y el contenido nuevo sube suave a su lugar (`elegirCategoria` en `PantallaInicio.tsx` y `ConTransicionFiltro` en `6-filas.tsx`).
- **Pausa al desplazar.** Mientras la lista se mueve, el brillo de las insignias se detiene (`PausaBrilloContext`).

## Cambios comunes

- **Colores del fondo:** el azul y su polvo brillante, en `components/FondoInicio.tsx`; el blanco o negro de la hoja, en `coloresInicio` (`estilos.ts`).
- **Alto del header:** `ALTO_CABECERA` en `1-cabecera.tsx`; qué tan suave es su azul, `VELO` en `components/FondoInicio.tsx`.
- **Tamaño de los anuncios:** `PROPORCION_ANUNCIO` en `anuncios/components/TarjetaAnuncio.tsx`.
- **Ancho de las destacadas:** `ANCHO_DESTACADA` en `6-filas.tsx`.
