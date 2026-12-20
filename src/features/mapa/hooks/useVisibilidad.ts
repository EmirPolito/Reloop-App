import { Alert } from "react-native";

import { useMapa, useMapaAcciones } from "../logica/ProveedorMapa";

/** El botón del ojo: si apareces en el mapa y cómo cambiarlo */
export function useVisibilidad() {
  const { config, permiso } = useMapa();
  const { mostrarme, ocultarme } = useMapaAcciones();
  const visible = config.visible && permiso === "concedido";

  const alternar = async () => {
    if (visible) {
      if (!(await ocultarme())) Alert.alert("No se pudo ocultar tu ubicación", "Inténtalo de nuevo.");
    } else {
      const resultado = await mostrarme();
      if (resultado !== "ok") Alert.alert("No se pudo activar tu ubicación", "Revisa el permiso y que la ubicación del teléfono esté encendida.");
    }
  };
  return { visible, alternar };
}
