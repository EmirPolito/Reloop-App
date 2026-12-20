import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useMemo, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  LinearTransition,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { ALTO_PILDORA, PildoraCristal } from "@/components/ui/PildoraCristal";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { TextInput } from "@/components/ui/Texto";
import { BotonEnviar } from "../components/BotonEnviar";
import { CloseXIcon } from "../components/IconosConversacion";

// Miniaturas seleccionadas sobre el input: entrada lenta y suave
const SOFT_EASE = Easing.out(Easing.cubic);
const PREVIEW_CONTAINER_IN = FadeInDown.delay(120)
  .duration(420)
  .easing(SOFT_EASE);
const PREVIEW_CONTAINER_OUT = FadeOutDown.duration(240);
const PREVIEW_ITEM_OUT = FadeOut.duration(220);
const PREVIEW_LAYOUT = LinearTransition.duration(320).easing(SOFT_EASE);

/** Lado del botón de adjuntar, dentro de la píldora del input */
const LADO_ADJUNTAR = 40;
/** La píldora del input: el alto del buscador, con el botón de adjuntar a la izquierda */
const ESTILO_INPUT = {
  height: ALTO_PILDORA,
  minHeight: ALTO_PILDORA,
  paddingLeft: (ALTO_PILDORA - 2 - LADO_ADJUNTAR) / 2,
  paddingRight: 14,
  paddingVertical: 0,
} as const;

/** Las opciones del botón +, de arriba hacia abajo (la última queda junto al +) */
type Adjuntar = "camara" | "galeria" | "archivos";
const OPCIONES: {
  id: Adjuntar;
  texto: string;
  icono: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "camara", texto: "Cámara", icono: "camera" },
  { id: "galeria", texto: "Galería", icono: "image" },
  { id: "archivos", texto: "Archivos", icono: "document-text" },
];
const LADO_OPCION = 43;
/** El + gira a × al abrir, corto y sin rebote */
const GIRO_MAS = { duration: 200, easing: Easing.out(Easing.cubic) };

/** Cuánto sube de más el composer cuando el teclado está abierto (px) */
export const HUECO_SOBRE_TECLADO = 8;

/** Claves estables para las miniaturas (así la salida y el reacomodo animan la correcta). */
function usePreviewKeys(images: string[]): string[] {
  return useMemo(() => {
    const seen: Record<string, number> = {};
    return images.map((uri) => {
      seen[uri] = (seen[uri] ?? 0) + 1;
      return `${uri}#${seen[uri]}`;
    });
  }, [images]);
}

/**
 * Zona inferior del chat: lo que va anclado encima (`encima`), fotos por enviar, campo de
 * texto, el + (cámara, galería y archivos) y enviar. Todo sube junto con el teclado.
 */
export function CajaMensaje({
  draft,
  onChangeDraft,
  onSubmit,
  onSendPress,
  sending,
  images,
  onCamara,
  onGaleria,
  onArchivos,
  onRemoveImage,
  onOpenImage,
  encima,
}: {
  draft: string;
  onChangeDraft: (text: string) => void;
  /** Tecla "enviar" del teclado. */
  onSubmit: () => void;
  /** Botón de enviar: debe ser estable para no interrumpir su animación. */
  onSendPress: () => void;
  /** Las fotos se están subiendo: el botón muestra un indicador. */
  sending: boolean;
  images: string[];
  onCamara: () => void;
  onGaleria: () => void;
  onArchivos: () => void;
  onRemoveImage: (index: number) => void;
  onOpenImage: (images: string[], index: number) => void;
  /** Anclado arriba del input (p. ej. el botón de pedir calificación) */
  encima?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const previewKeys = usePreviewKeys(images);
  // El botón + abre las opciones (cámara, galería y archivos) una encima de otra
  const [menuAbierto, setMenuAbierto] = useState(false);
  const giro = useDerivedValue(() =>
    withTiming(menuAbierto ? 45 : 0, GIRO_MAS),
  );
  const estiloMas = useAnimatedStyle(() => ({
    transform: [{ rotate: `${giro.get()}deg` }],
  }));
  const elegir = (opcion: Adjuntar) => {
    setMenuAbierto(false);
    if (opcion === "camara") onCamara();
    else if (opcion === "galeria") onGaleria();
    else onArchivos();
  };
  const fondoOpcion = isDark ? "#2A2B32" : "#FFFFFF";
  const tinta = isDark ? "#F1F5F9" : "#101010";
  // Sube el composer sobre el teclado (iOS y Android edge-to-edge); sin teclado no se mueve
  const keyboard = useAnimatedKeyboard();
  const bottomInset = insets.bottom;
  const liftStyle = useAnimatedStyle(() => ({
    transform: [
      {
        // Con el teclado abierto queda un poco más arriba de él (el hueco aparece junto con el teclado)
        translateY:
          -Math.max(keyboard.height.get() - bottomInset, 0) -
          Math.min(keyboard.height.get() / 40, 1) * HUECO_SOBRE_TECLADO,
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 5,
          paddingHorizontal: 12,
          paddingBottom: Math.max(insets.bottom, 10),
          paddingTop: 2,
        },
        liftStyle,
      ]}
    >
      {encima ? <View style={{ marginBottom: 10 }}>{encima}</View> : null}

      {/* Opciones del +: círculos uno encima de otro, sobre el botón (van dentro de la caja y
          no flotando fuera: en iPhone lo que sale de su contenedor no recibe toques) */}
      {menuAbierto ? (
        <View style={{ gap: 10, marginBottom: 12, alignItems: "flex-start" }}>
          {OPCIONES.map((opcion, i) => (
            <Animated.View
              key={opcion.id}
              // La de abajo (junto al +) sale primero
              // Fundido con un desplazamiento corto, sin resorte (antes saltaba y rebotaba)
              entering={FadeInDown.delay((OPCIONES.length - 1 - i) * 30)
                .duration(200)
                .easing(SOFT_EASE)
                .withInitialValues({ transform: [{ translateY: 8 }] })}
              exiting={FadeOutDown.duration(140)}
            >
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={opcion.texto}
                onPress={() => elegir(opcion.id)}
                scaleTo={0.92}
                style={{
                  width: LADO_OPCION,
                  height: LADO_OPCION,
                  borderRadius: LADO_OPCION / 2,
                  backgroundColor: fondoOpcion,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#000000",
                  shadowOpacity: isDark ? 0 : 0.1,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 3,
                }}
              >
                <Ionicons name={opcion.icono} size={19} color={tinta} />
              </PressableScale>
            </Animated.View>
          ))}
        </View>
      ) : null}

      {/* Previsualizador horizontal de imágenes seleccionadas (aparición suave) */}
      {images.length > 0 && (
        <Animated.ScrollView
          entering={PREVIEW_CONTAINER_IN}
          exiting={PREVIEW_CONTAINER_OUT}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ overflow: "visible" }}
          contentContainerStyle={{
            gap: 9,
            paddingHorizontal: 0,
            paddingTop: 5,
            paddingBottom: 10,
          }}
        >
          {images.map((uri, index) => (
            <Animated.View
              key={previewKeys[index]}
              entering={FadeIn.delay(220 + Math.min(index, 4) * 80)
                .duration(450)
                .easing(SOFT_EASE)}
              exiting={PREVIEW_ITEM_OUT}
              layout={PREVIEW_LAYOUT}
              style={{ position: "relative", marginTop: 5 }}
            >
              {/* Presionar para ver a pantalla completa */}
              <Pressable onPress={() => onOpenImage(images, index)}>
                <Image
                  source={{ uri }}
                  contentFit="cover"
                  transition={300}
                  style={{
                    width: 73.5,
                    height: 73.5,
                    borderRadius: 15,
                    borderWidth: 2,
                    borderColor: "#FFFFFF",
                  }}
                />
              </Pressable>

              {/* Botón × para descartar */}
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Quitar foto"
                onPress={() => onRemoveImage(index)}
                scaleTo={0.85}
                style={{
                  position: "absolute",
                  top: -6,
                  right: -6,
                  backgroundColor: "#101010",
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 0,
                  borderColor: "#FFFFFF",
                  zIndex: 20,
                }}
              >
                <CloseXIcon size={12} color="#FFFFFF" />
              </PressableScale>
            </Animated.View>
          ))}
        </Animated.ScrollView>
      )}

      {/* Fila del input + botón enviar. El input es la píldora de cristal de los buscadores */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <PildoraCristal style={{ flex: 1 }} contentStyle={ESTILO_INPUT}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              menuAbierto
                ? "Cerrar opciones"
                : "Adjuntar: cámara, galería o archivos"
            }
            accessibilityState={{ expanded: menuAbierto }}
            onPress={() => setMenuAbierto((abierto) => !abierto)}
            scaleTo={0.9}
            style={{
              width: LADO_ADJUNTAR,
              height: LADO_ADJUNTAR,
              borderRadius: LADO_ADJUNTAR / 2,
              backgroundColor: isDark ? "#ffffff14" : "#0000000d",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Animated.View style={estiloMas}>
              <Ionicons name="add" size={26} color={tinta} />
            </Animated.View>
          </PressableScale>

          <TextInput
            accessibilityLabel="Escribe un mensaje"
            value={draft}
            onChangeText={onChangeDraft}
            // Al escribir se cierran las opciones del +
            onFocus={() => setMenuAbierto(false)}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={isDark ? "#B3AEC0" : "#828690"}
            returnKeyType="send"
            onSubmitEditing={onSubmit}
            // Ocupa todo el alto de la píldora desde el primer render: con minHeight el placeholder
            // quedaba más abajo hasta enfocar. Placeholder y texto comparten letra y tamaño.
            style={{
              flex: 1,
              minWidth: 0,
              alignSelf: "stretch",
              paddingVertical: 0,
              paddingLeft: 0,
              paddingRight: 14,
              textAlignVertical: "center",
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: isDark ? "#F1F5F9" : "#101010",
            }}
          />
        </PildoraCristal>

        <BotonEnviar onPress={onSendPress} sending={sending} />
      </View>
    </Animated.View>
  );
}
