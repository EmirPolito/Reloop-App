import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Linking, Platform } from "react-native";

import { useAppActiva } from "./useAppActiva";
import type { PermisoSistema } from "../logica/tiposMapa";

/** Lo que pasó al pedir ubicación */
export type ResultadoPermiso = "concedido" | PermisoSistema | "sinServicio";

function permisoDe(respuesta: Location.LocationPermissionResponse): PermisoSistema {
  if (respuesta.granted) return "concedido";
  if (respuesta.status === Location.PermissionStatus.UNDETERMINED) return "pendiente";
  return respuesta.canAskAgain ? "denegado" : "bloqueado";
}

/**
 * Permiso de ubicación del SISTEMA (iPhone/Android), aparte de lo que la persona aceptó en
 * ReLoop. Se vuelve a leer al regresar a la app: pudo cambiarlo en Ajustes.
 */
export function usePermisoUbicacion(habilitado: boolean) {
  const [permiso, setPermiso] = useState<PermisoSistema>("pendiente");
  const [serviciosActivos, setServiciosActivos] = useState(true);
  const appActiva = useAppActiva();

  useEffect(() => {
    if (!habilitado || !appActiva || Platform.OS === "web") return;
    let vigente = true;
    Promise.all([
      Location.getForegroundPermissionsAsync(),
      Location.hasServicesEnabledAsync(),
    ])
      .then(([respuesta, servicios]) => {
        if (!vigente) return;
        setPermiso(permisoDe(respuesta));
        setServiciosActivos(servicios);
      })
      .catch((error) => console.warn("No se pudo leer el permiso de ubicación.", error));
    return () => {
      vigente = false;
    };
  }, [habilitado, appActiva]);

  /** Pregunta al sistema si hace falta y devuelve cómo quedó */
  const pedir = useCallback(async (): Promise<ResultadoPermiso> => {
    const servicios = await Location.hasServicesEnabledAsync();
    setServiciosActivos(servicios);
    let respuesta = await Location.getForegroundPermissionsAsync();
    if (!respuesta.granted && respuesta.canAskAgain) {
      respuesta = await Location.requestForegroundPermissionsAsync();
    }
    const resultado = permisoDe(respuesta);
    setPermiso(resultado);
    if (resultado === "concedido" && !servicios) return "sinServicio";
    return resultado;
  }, []);

  const abrirAjustes = useCallback(() => {
    Linking.openSettings().catch(() => {});
  }, []);

  return { permiso, serviciosActivos, pedir, abrirAjustes, appActiva };
}
