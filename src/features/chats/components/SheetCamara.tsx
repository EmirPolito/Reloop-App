import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { Text } from "@/features/shared/Text";
import { CamaraCircular } from "@/features/perfil/editar/CamaraCircular";
import { INTER, coloresEditar } from "@/features/perfil/editar/editarTema";
import { HOST_SESION, SheetEditar } from "@/features/perfil/editar/SheetEditar";

/** Aire a cada lado del cuadro dentro de la card (que ya va separada 8 de la pantalla) */
const MARGEN_CUADRO = 18;
const LADO_MAXIMO = 380;
const RADIO_CUADRO = 28;

/**
 * Tomar una foto para el chat: la misma cámara que la foto de perfil, pero en un cuadro grande
 * con esquinas redondas (con la cámara trasera) que llena el ancho de la card. Al tomarla se
 * muestra en el mismo cuadro con "Repetir" (vuelve a la cámara) y "Enviar".
 */
export function SheetCamara({
  visible,
  isDark,
  onClose,
  onEnviar,
}: {
  visible: boolean;
  isDark: boolean;
  onClose: () => void;
  onEnviar: (uri: string) => void;
}) {
  const { width } = useWindowDimensions();
  const lado = Math.min(width - 16 - MARGEN_CUADRO * 2, LADO_MAXIMO);
  const c = coloresEditar(isDark);
  const [foto, setFoto] = useState<string | null>(null);

  const cerrar = () => {
    setFoto(null);
    onClose();
  };
  const enviar = () => {
    if (!foto) return;
    setFoto(null);
    onEnviar(foto);
  };

  return (
    <SheetEditar
      visible={visible}
      titulo="Tomar foto"
      isDark={isDark}
      onClose={cerrar}
      hostName={HOST_SESION}
      // El cuadro de la cámara no arrastra el drawer: solo la línea de arriba
      permitirArrastrarContenido={false}
    >
      {/* Montada solo abierta: al cerrar se apaga la cámara */}
      {visible && foto ? (
        <View style={styles.wrap}>
          <Image
            source={{ uri: foto }}
            contentFit="cover"
            transition={0}
            accessibilityLabel="Foto tomada"
            style={{
              width: lado,
              height: lado,
              borderRadius: RADIO_CUADRO,
              backgroundColor: c.avatarFondo,
            }}
          />
          <View style={[styles.acciones, { width: lado }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setFoto(null)}
              style={[
                styles.boton,
                { backgroundColor: isDark ? "#22304A" : "#EDEDED" },
              ]}
            >
              <Text style={[INTER.medium, styles.texto, { color: c.texto }]}>
                Repetir
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={enviar}
              style={[
                styles.boton,
                { backgroundColor: isDark ? "#F1F5F9" : "#1C1C1E" },
              ]}
            >
              <Text
                style={[
                  INTER.medium,
                  styles.texto,
                  { color: isDark ? "#101010" : "#FFFFFF" },
                ]}
              >
                Enviar
              </Text>
            </Pressable>
          </View>
        </View>
      ) : visible ? (
        <CamaraCircular
          isDark={isDark}
          marco={{ lado, radio: RADIO_CUADRO }}
          textoPermiso="Permite el acceso a la cámara para mandar una foto."
          onTomada={(tomada) => setFoto(tomada.uri)}
        />
      ) : null}
    </SheetEditar>
  );
}

const styles = StyleSheet.create({
  // Mismo hueco y aire que la cámara, para que el drawer no cambie de alto al tomar la foto
  wrap: { alignItems: "center", gap: 22, paddingTop: 6 },
  acciones: { flexDirection: "row", gap: 12, height: 68, alignItems: "center" },
  boton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  texto: { fontSize: 14.5 },
});
