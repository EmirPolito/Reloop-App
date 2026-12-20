# Inicio (home)

La primera pestaña de la app. Arriba, fijo, el logo con la campana. Debajo, una sola lista: el buscador en blanco y, desde la curva, la zona gris con las categorías, los anuncios y las publicaciones, que pasan por debajo del header al hacer scroll.

La ruta que la muestra es `src/app/(app)/(tabs)/index.tsx`.

## Dónde está cada cosa

Los archivos numerados siguen el orden en que aparecen en la pantalla, de arriba hacia abajo.

| Archivo                              | Qué tiene                                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `PantallaInicio.tsx`                 | El archivo que junta todo: lee las publicaciones y arma la lista. **Empieza por aquí.**                               |
| `1-cabecera.tsx`                     | El header fijo: el logo (el de Verificar correo, teñido según el tema) y la campana. Se achican un poco al bajar.     |
| `2-buscador.tsx`                     | El buscador gris con frases que cambian; al tocarlo lleva al módulo de búsqueda.                                      |
| `3-categorias.tsx`                   | La curva donde empieza la zona gris y las categorías en cuadros redondeados. Tocar una filtra la lista.               |
| `4-anuncios.tsx`                     | Los anuncios en un carrusel que avanza solo, parejo y sin pausas. Se esconden mientras hay una categoría elegida.     |
| `5-titulo.tsx`                       | "Todas las publicaciones" (o "Filtrada por…") y cuántas hay.                                                          |
| `6-filas.tsx`                        | Las filas de la lista: las destacadas (Premium), las gratis de dos en dos y los avisos de vacío y de error. |
| `7-esqueleto.tsx`                    | Las tarjetas de carga (el `Skeleton` de HeroUI) mientras llegan las publicaciones.                                    |
| `logica/filasInicio.ts`              | Qué filas lleva la lista y en qué orden. Lógica pura, con pruebas en `tests/domain.test.ts`.                          |
| `estilos.ts`                         | Los colores de las dos zonas (`coloresInicio`) y los estilos que dependen del tema (`useEstilosInicio`).              |
| `components/PlaceholderRotativo.tsx` | Las frases que cambian dentro del buscador.                                                                           |
| `components/TarjetaPublicacion.tsx`  | La tarjeta de una publicación; también la usan búsqueda, favoritos y perfil.                                          |

## Cómo funciona

- **Una sola lista.** Del buscador a las publicaciones, todo son filas de la misma `FlatList`, y solo se dibujan las que están cerca de la pantalla. La lista empieza debajo de la hora; lo que pasa por ahí se recorta.
- **Header fijo.** Siempre a la vista, sin línea. Al bajar, el logo y la campana se achican un poco siguiendo al dedo, en el hilo de UI.
- **Dos zonas.** Arriba en blanco (gris oscuro en modo oscuro) y, desde la curva (`CurvaZonaGris`), la zona gris hasta el final.
- **Anuncios.** Van dos veces seguidas y se desplazan con `useFrameCallback` solo con el inicio a la vista. Con una categoría elegida no se ponen (`buildHomeFeedRows` recibe `conAnuncios`); al quitarla vuelven.
- **Dos tipos de publicación.** Las de quien tiene Premium van en **Destacadas**: una fila con desplazamiento lateral, con la foto en toda la tarjeta y la info dentro (`FilaDestacadas`, con `TarjetaPublicacion`). Las de cuenta gratis van debajo, de dos en dos, en un cuadro con la foto arriba y la info abajo (`components/TarjetaGratis.tsx`). Ver `buildHomeFeedRows`.
- **Al cambiar de categoría.** Las publicaciones salen (se desvanecen y bajan un poco), se aplica el filtro y el contenido nuevo sube suave a su lugar (`elegirCategoria` en `PantallaInicio.tsx` y `ConTransicionFiltro` en `6-filas.tsx`).
- **Pausa al desplazar.** Mientras la lista se mueve, el brillo de las insignias y las frases del buscador se detienen (`PausaBrilloContext`).

## Cambios comunes

- **Colores de las dos zonas o de la palabra resaltada:** `coloresInicio` en `estilos.ts`.
- **Forma de la curva:** el `Path` y `ALTO_CURVA` en `3-categorias.tsx`.
- **Frases del buscador:** `FRASES_BUSQUEDA` en `busqueda/logica/frasesBusqueda.ts`.
- **Transición del header:** `TRAMO`, `ESCALA_LOGO` y `ESCALA_CAMPANA` en `1-cabecera.tsx`.
- **Anuncios:** imágenes y links en `ANUNCIOS`; velocidad en `VELOCIDAD`; tamaño en `medidas` (`4-anuncios.tsx`).
- **Separación del título de las publicaciones:** `encabezadoSeccion.marginTop` en `estilos.ts`.
