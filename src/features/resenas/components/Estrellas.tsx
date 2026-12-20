import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { INTER } from "@/features/perfil/editar/editarTema";
import { Text } from "@/components/ui/Texto";
import { etiquetaEstrellas } from "../logica/formatoResena";

const AMARILLO = "#F59E0B";
const PASOS = [1, 2, 3, 4, 5] as const;

/** Iconly Light-Outline/Star */
const CONTORNO =
  "M11.7499161,4.5 C11.6589161,4.5 11.4349161,4.525 11.3159161,4.763 L9.48991609,8.414 C9.20091609,8.991 8.64391609,9.392 7.99991609,9.484 L3.91191609,10.073 C3.64191609,10.112 3.54991609,10.312 3.52191609,10.396 C3.49691609,10.477 3.45691609,10.683 3.64291609,10.861 L6.59891609,13.701 C7.06991609,14.154 7.28391609,14.807 7.17191609,15.446 L6.47591609,19.456 C6.43291609,19.707 6.58991609,19.853 6.65991609,19.903 C6.73391609,19.959 6.93191609,20.07 7.17691609,19.942 L10.8319161,18.047 C11.4079161,17.75 12.0939161,17.75 12.6679161,18.047 L16.3219161,19.941 C16.5679161,20.068 16.7659161,19.957 16.8409161,19.903 C16.9109161,19.853 17.0679161,19.707 17.0249161,19.456 L16.3269161,15.446 C16.2149161,14.807 16.4289161,14.154 16.8999161,13.701 L19.8559161,10.861 C20.0429161,10.683 20.0029161,10.476 19.9769161,10.396 C19.9499161,10.312 19.8579161,10.112 19.5879161,10.073 L15.4999161,9.484 C14.8569161,9.392 14.2999161,8.991 14.0109161,8.413 L12.1829161,4.763 C12.0649161,4.525 11.8409161,4.5 11.7499161,4.5 M6.94691609,21.5 C6.53391609,21.5 6.12391609,21.37 5.77291609,21.114 C5.16691609,20.67 4.86991609,19.937 4.99891609,19.199 L5.69491609,15.189 C5.72091609,15.04 5.66991609,14.889 5.55991609,14.783 L2.60391609,11.943 C2.05991609,11.422 1.86491609,10.652 2.09491609,9.937 C2.32691609,9.214 2.94091609,8.697 3.69791609,8.589 L7.78591609,8 C7.94391609,7.978 8.07991609,7.881 8.14791609,7.743 L9.97491609,4.091 C10.3119161,3.418 10.9919161,3 11.7499161,3 L11.7499161,3 C12.5079161,3 13.1879161,3.418 13.5249161,4.091 L15.3529161,7.742 C15.4219161,7.881 15.5569161,7.978 15.7139161,8 L19.8019161,8.589 C20.5589161,8.697 21.1729161,9.214 21.4049161,9.937 C21.6349161,10.652 21.4389161,11.422 20.8949161,11.943 L17.9389161,14.783 C17.8289161,14.889 17.7789161,15.04 17.8049161,15.188 L18.5019161,19.199 C18.6299161,19.938 18.3329161,20.671 17.7259161,21.114 C17.1109161,21.565 16.3099161,21.626 15.6309161,21.272 L11.9779161,19.379 C11.8349161,19.305 11.6639161,19.305 11.5209161,19.379 L7.86791609,21.273 C7.57591609,21.425 7.26091609,21.5 6.94691609,21.5";
/** Iconly Bold/Star (ya movida a su lugar en el viewBox de 24) */
const RELLENA =
  "M15.9188758,11.82 C15.6598758,12.071 15.5408758,12.434 15.5998758,12.79 L16.4888758,17.71 C16.5638758,18.127 16.3878758,18.549 16.0388758,18.79 C15.6968758,19.04 15.2418758,19.07 14.8688758,18.87 L10.4398758,16.56 C10.2858758,16.478 10.1148758,16.434 9.93987581,16.429 L9.66887581,16.429 C9.57487581,16.443 9.48287581,16.473 9.39887581,16.519 L4.96887581,18.84 C4.74987581,18.95 4.50187581,18.989 4.25887581,18.95 C3.66687581,18.838 3.27187581,18.274 3.36887581,17.679 L4.25887581,12.759 C4.31787581,12.4 4.19887581,12.035 3.93987581,11.78 L0.32887581,8.28 C0.0268758104,7.987 -0.0781241896,7.547 0.0598758104,7.15 C0.19387581,6.754 0.53587581,6.465 0.94887581,6.4 L5.91887581,5.679 C6.29687581,5.64 6.62887581,5.41 6.79887581,5.07 L8.98887581,0.58 C9.04087581,0.48 9.10787581,0.388 9.18887581,0.31 L9.27887581,0.24 C9.32587581,0.188 9.37987581,0.145 9.43987581,0.11 L9.54887581,0.07 L9.71887581,0 L10.1398758,0 C10.5158758,0.039 10.8468758,0.264 11.0198758,0.6 L13.2388758,5.07 C13.3988758,5.397 13.7098758,5.624 14.0688758,5.679 L19.0388758,6.4 C19.4588758,6.46 19.8098758,6.75 19.9488758,7.15 C20.0798758,7.551 19.9668758,7.991 19.6588758,8.28 L15.9188758,11.82 Z";

/** La estrella de Iconly: de contorno o rellena, del mismo tamaño */
function IconoEstrella({
  llena,
  tamano,
  color,
}: {
  llena: boolean;
  tamano: number;
  color: string;
}) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
      {llena ? (
        <Path d={RELLENA} fill={color} transform="translate(2, 2.5)" />
      ) : (
        <Path d={CONTORNO} fill={color} />
      )}
    </Svg>
  );
}

function Estrella({
  paso,
  valor,
  tamano,
  hueco,
  apagada,
  onElegir,
}: {
  paso: number;
  valor: number;
  tamano: number;
  hueco: number;
  apagada: string;
  onElegir?: (valor: number) => void;
}) {
  const escala = useSharedValue(1);
  const llena = valor >= paso;

  // Al elegir, las estrellas llenas "saltan" una tras otra, en ola
  useEffect(() => {
    if (!onElegir || !llena) return;
    escala.set(
      withDelay(
        (paso - 1) * 45,
        withSequence(
          withTiming(1.18, { duration: 110 }),
          withSpring(1, { duration: 320, dampingRatio: 0.7 }),
        ),
      ),
    );
  }, [valor, llena, paso, onElegir, escala]);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ scale: escala.get() }],
  }));

  const icono = (
    <Animated.View style={estilo}>
      <IconoEstrella
        llena={llena}
        tamano={tamano}
        color={llena ? AMARILLO : apagada}
      />
    </Animated.View>
  );
  if (!onElegir) return icono;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: valor === paso }}
      accessibilityLabel={`${etiquetaEstrellas(paso)}, ${paso} de 5 estrellas`}
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onElegir(paso);
      }}
      onPressIn={() => escala.set(withTiming(0.86, { duration: 90 }))}
      onPressOut={() => escala.set(withSpring(1, { duration: 260 }))}
      // El área de toque llega hasta la mitad del hueco y es más alta que la estrella
      hitSlop={{ left: hueco / 2, right: hueco / 2, top: 8, bottom: 8 }}
    >
      {icono}
    </Pressable>
  );
}

/**
 * Estrellas de 1 a 5 (iconos de Iconly). Con `onChange` se eligen (cada una es un botón de radio,
 * con la palabra del valor a un lado); sin él solo se muestran. Las dos formas miden igual.
 */
export function Estrellas({
  valor,
  onChange,
  tamano,
  hueco = 8,
  mostrarEtiqueta = false,
  colorApagada = "#D1D5DB",
  colorEtiqueta = "#6B7280",
  tamanoEtiqueta = 14,
}: {
  valor: number;
  onChange?: (valor: number) => void;
  tamano: number;
  hueco?: number;
  mostrarEtiqueta?: boolean;
  colorApagada?: string;
  colorEtiqueta?: string;
  tamanoEtiqueta?: number;
}) {
  return (
    <View
      accessibilityRole={onChange ? "radiogroup" : "image"}
      accessibilityLabel={onChange ? "Calificación" : `${valor} de 5 estrellas`}
      style={styles.fila}
    >
      <View style={[styles.estrellas, { gap: hueco }]}>
        {PASOS.map((paso) => (
          <Estrella
            key={paso}
            paso={paso}
            valor={valor}
            tamano={tamano}
            hueco={hueco}
            apagada={colorApagada}
            onElegir={onChange}
          />
        ))}
      </View>
      {mostrarEtiqueta ? (
        <Text
          numberOfLines={1}
          style={[
            INTER.medium,
            { color: colorEtiqueta, fontSize: tamanoEtiqueta },
          ]}
        >
          {etiquetaEstrellas(valor)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Si no cabe, la palabra baja completa debajo de las estrellas
  fila: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 10,
  },
  estrellas: { flexDirection: "row", alignItems: "center" },
});
