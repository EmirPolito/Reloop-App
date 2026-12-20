import { useDissolveSuave as useDissolve } from "@/components/ui/disolverSuave";
import {
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { PressableScale } from "@/components/PresionableEscala";
import { PressableSuave } from "@/components/PresionableSuave";
import { AppIcon } from "@/components/ui/IconoApp";
import { GROSOR_LUPA } from "@/components/ui/PildoraCristal";
import { Text } from "@/components/ui/Texto";
import { EASE_OUT } from "@/constants/animaciones";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import { conArroba } from "@/features/perfil/logica/nombreUsuario";

export const LADO_AVATAR = 44;
/** Las recientes que quedan se acomodan suave cuando una se va */
const ACOMODO = LinearTransition.duration(240).easing(EASE_OUT);

/**
 * Una búsqueda reciente que se puede quitar: al pedirlo se vuelve polvo (efecto Dust de
 * dissolve-ui) y, cuando termina, se quita de verdad y las demás suben suave.
 */
export function FilaConPolvo({
  onQuitar,
  children,
}: {
  onQuitar: () => void;
  children: (quitarConPolvo: () => void) => ReactNode;
}) {
  const { ref, dissolving, dissolve } = useDissolve();
  const [quitando, setQuitando] = useState(false);

  const quitarConPolvo = async () => {
    if (quitando) return;
    setQuitando(true);
    try {
      await dissolve({ preset: "dust", grain: 3, duration: 1500 });
    } catch {
      // El efecto es solo visual (en la web no puede capturar la fila): se quita igual
    }
    onQuitar();
  };

  return (
    <Animated.View layout={ACOMODO}>
      <View
        // Los tipos de dissolve-ui declaran el ref con View como tipo, no como componente
        ref={ref as unknown as RefObject<ComponentRef<typeof View>>}
        collapsable={false}
        style={{ opacity: dissolving ? 0 : 1 }}
      >
        {children(() => void quitarConPolvo())}
      </View>
    </Animated.View>
  );
}

/** X de una reciente: círculo gris con la X blanca, igual que en la búsqueda del inicio */
function BotonQuitar({
  etiqueta,
  gris,
  onPress,
}: {
  etiqueta: string;
  gris: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      hitSlop={12}
      onPress={onPress}
      scaleTo={0.9}
      style={[styles.quitar, { backgroundColor: gris }]}
    >
      <AppIcon name="close" size={9} color="#FFFFFF" />
    </PressableScale>
  );
}

/** Un texto buscado: lupa y el texto; tocarlo lo vuelve a buscar */
export function FilaTexto({
  texto,
  colorTexto,
  gris,
  isDark,
  onPress,
  onQuitar,
}: {
  texto: string;
  colorTexto: string;
  gris: string;
  isDark: boolean;
  onPress: (texto: string) => void;
  onQuitar: () => void;
}) {
  return (
    <PressableSuave
      accessibilityRole="button"
      accessibilityLabel={`Buscar ${texto}`}
      onPress={() => onPress(texto)}
      style={styles.fila}
    >
      <View
        style={[
          styles.lupa,
          { backgroundColor: isDark ? "#1E293B" : "#EFEFF2" },
        ]}
      >
        <IconoBusqueda size={20} color={colorTexto} grosorExtra={GROSOR_LUPA} />
      </View>
      <Text
        numberOfLines={1}
        style={[styles.nombre, styles.textoReciente, { color: colorTexto }]}
      >
        {texto}
      </Text>
      <BotonQuitar
        etiqueta={`Quitar ${texto} de recientes`}
        gris={gris}
        onPress={onQuitar}
      />
    </PressableSuave>
  );
}

/** Una persona: avatar (con insignia), nombre y @usuario; en recientes, con su X */
export function FilaPersona({
  uid,
  texto,
  gris,
  onPress,
  onQuitar,
}: {
  uid: string;
  texto: string;
  gris: string;
  onPress: (uid: string, nombre: string) => void;
  onQuitar?: () => void;
}) {
  const perfil = usePerfilDe(uid);
  const nombre = perfil?.name ?? "";
  const arroba = perfil?.username ? conArroba(perfil.username) : null;

  return (
    <PressableSuave
      accessibilityRole="button"
      accessibilityLabel={`Escribir a ${nombre}`}
      onPress={() => onPress(uid, nombre)}
      style={styles.fila}
    >
      <AvatarVendedor
        ownerId={uid}
        fallbackName={nombre}
        size={LADO_AVATAR}
        ajusteInsignia={{ escala: 0.45, right: 0, bottom: -5 }}
      />
      <View style={styles.textos}>
        <Text numberOfLines={1} style={[styles.nombre, { color: texto }]}>
          {nombre}
        </Text>
        {arroba ? (
          <Text numberOfLines={1} style={[styles.usuario, { color: gris }]}>
            {arroba}
          </Text>
        ) : null}
      </View>
      {onQuitar ? (
        <BotonQuitar
          etiqueta={`Quitar a ${nombre} de recientes`}
          gris={gris}
          onPress={onQuitar}
        />
      ) : null}
    </PressableSuave>
  );
}

export const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  lupa: {
    width: LADO_AVATAR,
    height: LADO_AVATAR,
    borderRadius: LADO_AVATAR / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { flex: 1, minWidth: 0, gap: 1 },
  nombre: { fontFamily: "Inter_600SemiBold", fontSize: 14.5 },
  textoReciente: { flex: 1 },
  usuario: { fontFamily: "Inter_400Regular", fontSize: 13 },
  quitar: {
    width: 20,
    height: 20,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.6,
  },
});
