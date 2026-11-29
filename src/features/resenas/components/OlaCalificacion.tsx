import { Portal } from "heroui-native/portal";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { OlaArcoiris } from "@/features/pedidos/components/OlaEnviado";
import { INTER } from "@/features/perfil/editar/editarTema";
import { HOST_SESION } from "@/features/perfil/editar/SheetEditar";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";

/** Lo que se queda el agradecimiento en pantalla después de la ola */
const ESPERA = 900;

/**
 * Al enviar una calificación desde el chat: la ola de luz del drawer del pedido nace en el botón
 * (`origen`, en coordenadas de la ventana), cubre toda la pantalla, agradece y se desvanece.
 * Mientras dura, la solicitud sigue en el chat (debajo); al terminar llama a `onFin`.
 */
export function OlaCalificacion({
  origen,
  onFin,
}: {
  origen: { x: number; y: number };
  onFin: () => void;
}) {
  const { isDark } = useAppTheme();
  // Lo que cubre la ola: el color de las tarjetas del chat
  const fondo = isDark ? "#141416" : "#FFFFFF";
  const colorTexto = isDark ? "#F5F5F5" : "#111827";
  const { width, height } = useWindowDimensions();
  const [cubierta, setCubierta] = useState(false);

  useEffect(() => {
    if (!cubierta) return;
    const t = setTimeout(onFin, ESPERA);
    return () => clearTimeout(t);
    // `onFin` cambia en cada render del chat: solo cuenta la primera
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cubierta]);

  return (
    <Portal name="ola-calificacion" hostName={HOST_SESION}>
      <Animated.View
        exiting={FadeOut.duration(280)}
        style={StyleSheet.absoluteFill}
      >
        <OlaArcoiris
          ancho={width}
          alto={height}
          origen={origen}
          fondo={fondo}
          onFin={() => setCubierta(true)}
        />
        {cubierta ? (
          <View
            accessibilityLiveRegion="polite"
            style={[StyleSheet.absoluteFill, styles.centro]}
          >
            <Animated.View entering={FadeIn.duration(260)}>
              <Text
                style={[INTER.semibold, styles.texto, { color: colorTexto }]}
              >
                ¡Gracias por tu calificación!
              </Text>
            </Animated.View>
          </View>
        ) : null}
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  centro: { alignItems: "center", justifyContent: "center", padding: 24 },
  texto: { fontSize: 20, textAlign: "center" },
});
