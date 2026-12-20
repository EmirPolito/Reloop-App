# Chats

La lista de chats, la conversación y la búsqueda de personas para escribirles.

Las rutas que lo muestran:

- **Lista:** `src/app/(app)/(tabs)/chats.tsx`.
- **Conversación:** `src/app/(app)/chat/[id].tsx`.
- **Búsqueda:** `src/app/(app)/buscar-chats.tsx`.

## Dónde está cada cosa

### Lista de chats

Los archivos numerados siguen el orden de la pantalla, de arriba hacia abajo.

| Archivo             | Qué tiene                                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `PantallaChats.tsx` | El archivo que junta todo: filtros, selección para eliminar y qué se muestra. **Empieza por aquí.**                                          |
| `1-barra.tsx`       | Volver (o cancelar la selección), el título, buscar y eliminar. En modo selección, el bote es el destino al que vuelan los chats eliminados. |
| `2-seguidos.tsx`    | El carrusel de las personas que sigues, para escribirles rápido.                                                                             |
| `3-filtros.tsx`     | Las píldoras Todos, Sin leer y Publicaciones.                                                                                                |
| `4-lista.tsx`       | La tarjeta con los chats, que se deslizan a la izquierda para eliminarlos, y su esqueleto de carga.                                          |

### Conversación y búsqueda

| Archivo                                 | Qué tiene                                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `conversacion/PantallaConversacion.tsx` | Una conversación: junta sus secciones, el visor de fotos y las hojas. Sube con el teclado.                                  |
| `conversacion/1-cabecera.tsx`           | Volver, el avatar y el nombre, y la billetera de tarjetas (de `src/features/tarjetas`) a la derecha.                        |
| `conversacion/2-mensajes.tsx`           | Las burbujas; las tuyas se deslizan para eliminarlas.                                                                       |
| `conversacion/3-caja-mensaje.tsx`       | La caja para escribir. Lo que va en `encima` (el botón de pedir calificación) queda anclado arriba del input y sube con él. |
| `buscar/PantallaBuscarChats.tsx`        | Buscar personas para escribirles: junta sus secciones.                                                                      |
| `buscar/1-barra.tsx`                    | Volver y el título.                                                                                                         |
| `buscar/2-recientes.tsx`                | Sin nada escrito: las búsquedas recientes, que se vuelven polvo al quitarlas.                                               |
| `buscar/3-resultados.tsx`               | Con algo escrito: las personas encontradas, la carga o el aviso.                                                            |
| `buscar/components/FilasBuscar.tsx`     | Las filas de texto y de persona, y la X para quitarlas.                                                                     |
| `components/`                           | Las piezas que comparten las pantallas de chats.                                                                            |

Las piezas de `components/`:

- **`BurbujaMensaje`:** cada mensaje, con su texto y sus fotos. Los mensajes con tarjeta, pedido o solicitud de calificación se dibujan sin burbuja, con `TarjetaChat`, `PedidoChat` (de `pedidos`) y `SolicitudChat` (de `resenas`).
- **`BotonEnviar`:** el botón de enviar de la caja.
- **`VisorImagenes`:** el visor de fotos a pantalla completa.
- **`FilaChat`:** un chat en la lista.
- **`IconosChats` e `IconosConversacion`:** los iconos.

### Datos y reglas

| Archivo                         | Qué tiene                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logica/ProveedorChats.tsx`     | Los chats en vivo y sus acciones: enviar, mandar una tarjeta, marcar como leído y eliminar (`useChats`, `useChatActions`).                                    |
| `logica/repositorioChats.ts`    | Las lecturas y escrituras en Firestore.                                                                                                                       |
| `logica/mapeoChats.ts`          | Convierte los documentos de Firestore en chats y mensajes. Tiene pruebas en `tests/domain.test.ts`.                                                           |
| `logica/filtrosChats.ts`        | Filtra chats por texto.                                                                                                                                       |
| `logica/medidasConversacion.ts` | Altos de la cabecera y de la tarjeta de la conversación.                                                                                                      |
| `hooks/`                        | `useMensajesConversacion` (los mensajes en vivo), `useMensajesSinLeer` (cuántos sin leer tiene cada chat) y `useAbrirChat` (abre o crea el chat con alguien). |

## Cómo funciona

- **Lista ligera.** Cada fila encuentra la categoría de su publicación en un mapa por id, sin recorrer todas las publicaciones. La función que dibuja las filas y las opciones de los filtros no se crean de nuevo en cada dibujo.
- **Eliminar.** Al deslizar un chat se elimina uno. En modo selección se eliminan varios: los primeros vuelan al bote y el resto solo se quita. Se borran solo para ti.
- **Conversación.** La lista se muestra hasta que queda en el último mensaje, para que no brinque.
  - Con el teclado sube con una transformación en el hilo de UI.
  - Solo se animan los mensajes que llegan después de abrirla.
- **Carga.** La lista, la conversación y la búsqueda muestran esqueletos con el `Skeleton` de HeroUI mientras cargan.

## Cambios comunes

- **Filtros de la lista:** `opciones` y `visibleChats` en `PantallaChats.tsx`.
- **Esquinas de la tarjeta o espacio sobre el nav:** `RADIO_TARJETA` en `4-lista.tsx` y `ESPACIO_ABAJO` en `PantallaChats.tsx`.
- **Altos de la conversación:** `logica/medidasConversacion.ts`.
