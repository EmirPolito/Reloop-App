/**
 * Lo que mide de ancho una tarjeta dentro de la conversación (pedido, calificación), según la
 * pantalla: igual las mías que las recibidas. La lista tiene 17 de cada lado; las recibidas
 * llevan a la izquierda el avatar (34) y su separación (8) (`BurbujaMensaje`), y las mías dejan
 * ese mismo hueco del otro lado.
 */
export function anchoTarjetaChat(pantalla: number): number {
  return Math.floor(pantalla - 34 - 42);
}
