import { memo } from "react";
import { StyleSheet } from "react-native";

import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { GROSOR_LUPA } from "@/components/ui/PildoraCristal";
import {
  ETIQUETA_BUSQUEDA,
  PISTA_BUSQUEDA,
} from "@/features/busqueda/logica/frasesBusqueda";
import { PlaceholderRotativo } from "./components/PlaceholderRotativo";
import { coloresInicio } from "./estilos";

/**
 * El buscador gris. No se escribe aquí: con sus frases que van cambiando, al tocarlo lleva
 * al módulo de búsqueda (allá el input ya no tiene animación).
 */
export const BuscadorInicio = memo(function BuscadorInicio({
  onBuscar,
}: {
  onBuscar: () => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresInicio(isDark);

  return (
    <PressableScale
      accessibilityRole="search"
      accessibilityLabel={ETIQUETA_BUSQUEDA}
      accessibilityHint={PISTA_BUSQUEDA}
      onPress={onBuscar}
      scaleTo={0.98}
      style={[styles.buscador, { backgroundColor: c.campo }]}
    >
      <IconoBusqueda size={20} color={c.suave} grosorExtra={GROSOR_LUPA} />
      <PlaceholderRotativo style={[styles.frase, { color: c.suave }]} />
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  buscador: {
    marginTop: 8,
    height: 50,
    borderRadius: 25,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  frase: { fontFamily: "Inter_400Regular", fontSize: 15 },
});
