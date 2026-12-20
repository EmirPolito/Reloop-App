# Pedidos

Pedir en las publicaciones de venta y comida: elegir productos y cantidades, ver el resumen, elegir cómo se paga y mandar el pedido al chat con el vendedor.

## Dónde se ve

- **Publicación** (`marketplace/PantallaDetallePublicacion.tsx`): la lista de productos, el resumen desplegable y la barra fija con el total y "Siguiente".
- **Drawer de pago**: se abre con "Siguiente". Lleva efectivo o transferencia, la descripción (obligatoria) y "Enviar".
- **Chat**: el pedido llega como ticket (`PedidoChat`): el cabezal negro con el ticket, "Pedido" y su estado; en el papel, la foto y el nombre de la publicación (al tocarlos se abre), hora, pago, los artículos (con su foto si la tienen), el total y la "Ubicación de entrega": lo que el comprador escribió en el drawer (dónde va a estar; ahí va el vendedor). Si es por transferencia, al vendedor le recuerda mandar su tarjeta desde la billetera.
- **Aceptar o rechazar**: el vendedor responde con ✕ (rojo) o ✓ (verde) en el cabezal. Ya respondido, sale la pastilla "Aceptado" o "Rechazado" con ⇆ para cambiar de opinión; el comprador ve la pastilla sin ⇆. Rechazado, el papel se apaga. Al comprador le llega la notificación ("Aceptó tu pedido de…"), sin banner si tiene ese chat abierto.

## Dónde está cada cosa

| Archivo                         | Qué tiene                                                                                                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logica/formatoPedido.ts`       | Tipos, totales, formato de dinero, qué falta para mandar y cómo se lee de Firestore. Pruebas en `tests/domain.test.ts`.                                        |
| `hooks/useMandarPedido.ts`      | Abre o crea el chat ligado a la publicación (sin el mensaje de interés), manda el pedido y lleva a la conversación.                                            |
| `logica/colores.ts`             | El azul de pedir (`#11A8FF`) y los colores de la publicación, el pedido y las reseñas en claro y oscuro.                                                       |
| `components/ListaProductos.tsx` | Cada producto, sin tarjeta ni borde: foto, nombre con X, descripción corta, precio y cantidad (− y +).                                                         |
| (resumen)                       | El resumen del pedido se arma en el detalle de la publicación.                                                                                                 |
| `components/SheetPago.tsx`      | El drawer "Método de pago": opciones separadas con su círculo (palomita al elegir) y la descripción. Usa el `SheetEditar` de perfil, en la capa `HOST_SESION`. |
| `components/IconosPago.tsx`     | Efectivo (insignia amarilla con $ blanco) y transferencia (tarjeta en rosa rojizo).                                                                            |
| `components/PedidoChat.tsx`     | El ticket del pedido en el chat, con su estado.                                                                                                                |
| `components/IconosPedido.tsx`   | El ticket del cabezal y los botones de responder: la palomita en su círculo y la X con el mismo estilo.                                                        |

## Cómo funciona

- **Sin productos aparte**, la publicación misma es lo único que se pide, hasta las unidades disponibles. Con productos, hasta `MAX_POR_ITEM` de cada uno.
- **El pedido** se guarda en el mensaje (`pedido`: productos, total, método y descripción). Las reglas revisan su forma.
- **El estado** (`pedido.estado`: `aceptado` o `rechazado`; sin él, pendiente) solo lo pone quien recibió el pedido. `inventarioAplicado` registra si la aceptación ya descontó existencias y evita restaurar inventario de pedidos antiguos que no lo descontaban (`responderPedido`).
- Quien publica no ve los controles para pedir en su propia publicación.
