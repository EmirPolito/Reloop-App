import { Skeleton } from "heroui-native";
import { StyleSheet, View } from "react-native";

import { IllustratedEmptyState } from "@/components/ui/EstadoVacioIlustrado";
import { BulkSearchIcon } from "../components/IconosChats";
import {
  FilaPersona,
  LADO_AVATAR,
  styles as filas,
} from "./components/FilasBuscar";

/** Con algo escrito: las personas encontradas, filas de carga mientras busca, o un aviso */
export function ResultadosBuscar({
  encontrados,
  estado,
  texto,
  gris,
  onEscribir,
}: {
  encontrados: string[];
  estado: "cargando" | "listo" | "error";
  texto: string;
  gris: string;
  onEscribir: (uid: string, nombre: string) => void;
}) {
  if (encontrados.length > 0) {
    return encontrados.map((uid) => (
      <FilaPersona
        key={uid}
        uid={uid}
        texto={texto}
        gris={gris}
        onPress={onEscribir}
      />
    ));
  }
  if (estado === "cargando") {
    // Mientras busca: filas de carga (el `Skeleton` de HeroUI) del tamaño de las reales
    return (
      <View accessibilityLabel="Buscando personas" style={styles.cargando}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={filas.fila}>
            <Skeleton
              className="rounded-full"
              style={{ width: LADO_AVATAR, height: LADO_AVATAR }}
            />
            <View style={[filas.textos, { gap: 8 }]}>
              <Skeleton className="h-2.5 w-1/2 rounded-md" />
              <Skeleton className="h-2.5 w-1/3 rounded-md" />
            </View>
          </View>
        ))}
      </View>
    );
  }
  return (
    <IllustratedEmptyState
      icon={<BulkSearchIcon size={80} />}
      title={
        estado === "error" ? "No pudimos buscar personas" : "Sin resultados"
      }
      message={
        estado === "error"
          ? "Revisa tu conexión e inténtalo de nuevo."
          : "Prueba con otro nombre o @usuario."
      }
      style={styles.vacio}
    />
  );
}

const styles = StyleSheet.create({
  cargando: { paddingTop: 8 },
  vacio: { paddingTop: 80 },
});
