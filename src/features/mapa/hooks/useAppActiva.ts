import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** `true` mientras la app está en primer plano: en segundo plano no se rastrea ni se publica */
export function useAppActiva(): boolean {
  const [activa, setActiva] = useState(AppState.currentState === "active");
  useEffect(() => {
    const suscripcion = AppState.addEventListener("change", (estado) =>
      setActiva(estado === "active"),
    );
    return () => suscripcion.remove();
  }, []);
  return activa;
}
