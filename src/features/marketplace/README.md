# Publicaciones (marketplace)

Las publicaciones de la app: sus tipos, reglas, filtros, repositorio y proveedor, y la pantalla de detalle de una publicación.

La ruta del detalle es `src/app/(app)/product/[id].tsx`.

## Detalle de la publicación

Los archivos numerados siguen el orden en que aparecen en la pantalla, de arriba hacia abajo.

| Archivo                          | Qué tiene                                                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `PantallaDetallePublicacion.tsx` | El archivo que junta todo: lee la publicación, guarda lo elegido y el total, y abre el pago. **Empieza por aquí.**     |
| `1-cabecera.tsx`                 | Volver, el avatar de quien vende al centro y reportar.                                                                 |
| `2-galeria.tsx`                  | La foto cuadrada (o varias, deslizables).                                                                              |
| `3-titulo.tsx`                   | Tarjeta blanca con el título, la calificación a su derecha (venta y comida) y la descripción.                          |
| `4-detalles.tsx`                 | Las tarjetas de categoría y ubicación.                                                                                 |
| `5-opciones.tsx`                 | "Opciones" y las tarjetas para elegir cuántos de cada uno (venta y comida, no en lo propio).                           |
| `6-resenas.tsx`                  | El promedio, el reparto por estrellas y cada reseña (venta y comida).                                                  |
| `7-contacto.tsx`                 | "Chat" y "Pedir" en donaciones, intercambios y adopciones, en lugar de las opciones y las reseñas.                     |
| `8-barra-pedido.tsx`             | La barra flotante de abajo: el total, el corazón y la flecha que abre el pago (`SheetPago` de `pedidos`).              |
| `estilosDetalle.ts`       | Medidas que comparten las secciones: el margen de los lados y las esquinas de las tarjetas.                            |
| `components/`                    | Piezas del detalle y de otros módulos: galería, avatar de quien vende, iconos, esqueleto de carga, acciones y edición. |

## El resto del módulo

- `logica/`: tipos, categorías, reglas, filtros del inicio, inventario, mapeadores, repositorio y `ProveedorPublicaciones`.
- `hooks/`: leer publicaciones (todas, por id, de un usuario), favoritos y reportar.
