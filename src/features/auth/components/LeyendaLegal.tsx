import { Pressable, StyleSheet, View } from "react-native";

import { IconoCheck } from "@/components/iconos/iconosApp";
import { Text } from "@/components/ui/Texto";
import { BLANCO, ROJO_ERROR, SOMBRA_TEXTO } from "./estilosAuth";

export type DocumentoLegal = "privacidad" | "terminos";

/**
 * La leyenda del registro: casilla, "Acepto la Política de privacidad y los Términos y
 * condiciones", con cada documento como enlace. En rojo si se intentó registrar sin aceptar.
 */
export function LeyendaLegal({
  marcada,
  error,
  claro,
  onMarcar,
  onAbrir,
}: {
  marcada: boolean;
  error: boolean;
  /** Sobre el degradado blanco: textos y casilla oscuros */
  claro: boolean;
  onMarcar: () => void;
  onAbrir: (documento: DocumentoLegal) => void;
}) {
  return (
    <View style={styles.leyenda}>
      <Casilla
        marcada={marcada}
        error={error}
        onPress={onMarcar}
        claro={claro}
      />
      <Text style={[styles.leyendaTexto, claro && styles.textoClaro]}>
        Acepto la{" "}
      </Text>
      <EnlaceLegal
        texto="Política de privacidad"
        error={error}
        claro={claro}
        onPress={() => onAbrir("privacidad")}
      />
      <Text style={[styles.leyendaTexto, claro && styles.textoClaro]}>
        {" "}
        y los{" "}
      </Text>
      <EnlaceLegal
        texto="Términos y condiciones"
        error={error}
        claro={claro}
        onPress={() => onAbrir("terminos")}
      />
    </View>
  );
}

/**
 * Casilla de aceptación translúcida con borde blanco; marcada, blanca con la palomita oscura.
 * Es propia (no la de HeroUI) para controlar colores y tamaño igual en Android, iOS y web.
 */
function Casilla({
  marcada,
  error = false,
  claro = false,
  onPress,
}: {
  marcada: boolean;
  /** Sobre el degradado blanco: borde oscuro y, marcada, fondo oscuro */
  claro?: boolean;
  /** Borde rojo: se intentó registrar sin aceptar */
  error?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcada }}
      accessibilityLabel="Acepto la Política de privacidad y los Términos y condiciones"
      accessibilityHint={
        error ? "Marca la casilla para poder crear la cuenta" : undefined
      }
      hitSlop={10}
      onPress={onPress}
      style={[
        styles.casilla,
        claro && styles.casillaClara,
        error && styles.casillaError,
        marcada && styles.casillaMarcada,
        marcada && claro && styles.casillaMarcadaClara,
      ]}
    >
      {marcada ? (
        <IconoCheck size={12} color={claro ? BLANCO : "#18181B"} />
      ) : null}
    </Pressable>
  );
}

/**
 * Enlace dentro de la leyenda legal. Sustituye a `LinkButton` de HeroUI: su `Button` base
 * calcula un color de resaltado del tema que en web no se puede leer y llena la consola
 * de errores, aunque el resaltado esté desactivado.
 */
function EnlaceLegal({
  texto,
  error = false,
  claro = false,
  onPress,
}: {
  texto: string;
  /** Texto oscuro sobre el degradado blanco */
  claro?: boolean;
  /** En rojo junto con la casilla: se intentó registrar sin aceptar */
  error?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={texto}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.6 }}
    >
      <Text
        style={[
          styles.enlace,
          claro && styles.textoClaro,
          error && styles.enlaceError,
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Casilla y texto en una sola línea que se parte si no cabe; cada línea queda centrada
  leyenda: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    marginTop: 16,
  },
  casilla: {
    width: 16,
    height: 16,
    marginRight: 7,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.7)",
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  casillaClara: {
    borderColor: "rgba(0, 0, 0, 0.45)",
    backgroundColor: BLANCO,
  },
  casillaError: {
    borderColor: ROJO_ERROR,
  },
  casillaMarcada: {
    backgroundColor: BLANCO,
    borderColor: BLANCO,
  },
  casillaMarcadaClara: {
    backgroundColor: "#101010",
    borderColor: "#101010",
  },
  // Textos oscuros sobre el degradado blanco
  textoClaro: {
    color: "#101010",
    textShadowColor: "transparent",
    textShadowRadius: 0,
  },
  leyendaTexto: {
    fontFamily: "Inter_400Regular",
    fontSize: 13.5,
    lineHeight: 21,
    color: "#ffffffeb",
    ...SOMBRA_TEXTO,
  },
  enlace: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13.5,
    lineHeight: 20,
    color: BLANCO,
    ...SOMBRA_TEXTO,
  },
  enlaceError: {
    color: "#e13b3bff",
  },
});
