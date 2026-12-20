import type { ItemPedido, Pedido } from "@/features/pedidos/logica/formatoPedido";
import type { ProductOption } from "./tipos";

const MAX_EXISTENCIAS = 9999;

export interface InventarioProducto {
  name: string;
  price: number;
  availableQuantity: number;
  options: ProductOption[];
}

export interface CambioInventario {
  availableQuantity: number;
  options: ProductOption[];
  agotado: boolean;
}

/** Ajusta el inventario al aceptar un pedido o al revertir una aceptación. */
export function cambiarInventarioPorPedido(
  inventario: InventarioProducto,
  pedido: Pedido,
  accion: "descontar" | "restaurar",
): CambioInventario {
  const unidades = new Map<string, number>();
  for (const item of pedido.items) {
    if (!Number.isInteger(item.cantidad) || item.cantidad < 1) {
      throw new Error("El pedido contiene una cantidad no válida.");
    }
    if (item.precio < 0 || !Number.isFinite(item.precio)) {
      throw new Error("El pedido contiene un precio no válido.");
    }

    if (inventario.options.length === 0) {
      if (item.nombre !== inventario.name || item.precio !== inventario.price) {
        throw new Error("El pedido ya no coincide con esta publicación.");
      }
      unidades.set("principal", (unidades.get("principal") ?? 0) + item.cantidad);
      continue;
    }

    const opcion = resolverOpcion(item, inventario.options);
    unidades.set(opcion.id, (unidades.get(opcion.id) ?? 0) + item.cantidad);
  }

  const totalPedido = [...unidades.values()].reduce(
    (total, cantidad) => total + cantidad,
    0,
  );
  if (totalPedido === 0) {
    throw new Error("El pedido no contiene unidades.");
  }
  const signo = accion === "descontar" ? -1 : 1;
  const disponible = inventario.availableQuantity + signo * totalPedido;
  if (accion === "descontar" && disponible < 0) {
    throw new Error("Ya no hay suficientes unidades disponibles.");
  }
  validarExistencias(disponible);
  let options = inventario.options;

  if (inventario.options.length > 0) {
    const opcionesConCantidad = inventario.options.every(
      (opcion) =>
        opcion.available !== undefined &&
        Number.isInteger(opcion.available) &&
        opcion.available >= 0,
    );
    if (opcionesConCantidad) {
      options = inventario.options.map((opcion) => {
        const cambio = (unidades.get(opcion.id) ?? 0) * signo;
        const nuevo = (opcion.available ?? 0) + cambio;
        if (accion === "descontar" && nuevo < 0) {
          throw new Error(`Ya no hay suficientes unidades de ${opcion.name}.`);
        }
        validarExistencias(nuevo);
        return { ...opcion, available: nuevo };
      });
    }
  }

  return {
    availableQuantity: disponible,
    options,
    agotado:
      accion === "descontar" &&
      inventario.availableQuantity > 0 &&
      disponible === 0,
  };
}

function resolverOpcion(
  item: ItemPedido,
  opciones: readonly ProductOption[],
): ProductOption {
  if (item.opcionId) {
    const opcion = opciones.find((actual) => actual.id === item.opcionId);
    if (
      !opcion ||
      opcion.name !== item.nombre ||
      opcion.price !== item.precio
    ) {
      throw new Error("Una opción del pedido ya no existe en la publicación.");
    }
    return opcion;
  }

  const coincidencias = opciones.filter(
    (opcion) => opcion.name === item.nombre && opcion.price === item.precio,
  );
  if (coincidencias.length !== 1) {
    throw new Error("No se pudo identificar una opción de este pedido.");
  }
  return coincidencias[0];
}

function validarExistencias(cantidad: number) {
  if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > MAX_EXISTENCIAS) {
    throw new Error("La cantidad disponible ya no es válida.");
  }
}
