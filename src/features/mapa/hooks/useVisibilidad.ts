import { Alert } from "react-native";

import { useMapa, useMapaAcciones } from "../logica/ProveedorMapa";
import { productosEnMapa } from "../logica/reglasMapa";

/**
 * El botón del ojo: si alguien puede verte (`apareces`) y cómo cambiarlo. `visible` es solo que
 * aceptaste aparecer: sin nada que mostrar, nadie te ve y al tocar el ojo se elige qué mostrar.
 */
export function useVisibilidad(onElegir: () => void) {
  const { config, permiso, apareces, misPublicaciones, ocultos } = useMapa();
  const { mostrarme, ocultarme } = useMapaAcciones();
  const visible = config.visible && permiso === "concedido";
  const muestraAlgo = productosEnMapa(misPublicaciones, ocultos ?? []).length > 0;

  const alternar = async () => {
    if (apareces) {
      if (!(await ocultarme())) Alert.alert("No se pudo ocultar tu ubicación", "Inténtalo de nuevo.");
      return;
    }
    if (!visible) {
      const resultado = await mostrarme();
      if (resultado !== "ok") {
        Alert.alert("No se pudo activar tu ubicación", "Revisa el permiso y que la ubicación del teléfono esté encendida.");
        return;
      }
    }
    if (misPublicaciones.length === 0) {
      Alert.alert("Aún no tienes qué mostrar", "Publica algo que se entregue en persona y podrás aparecer en el mapa.");
    } else if (!muestraAlgo) {
      onElegir();
    }
  };
  return { visible, apareces, alternar };
}
