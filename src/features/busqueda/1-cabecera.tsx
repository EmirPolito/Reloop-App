import { memo, type ComponentRef, type RefObject } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { MARGEN_FIJO } from "@/features/home/1-cabecera";
import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { CATEGORIES } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { AppIcon } from "@/components/ui/IconoApp";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { TextInput } from "@/components/ui/Texto";
import { NeblinaDesenfocada } from "@/components/ui/NeblinaDesenfocada";
import { GROSOR_LUPA, PildoraCristal } from "@/components/ui/PildoraCristal";
import { FilaPildoras, PildoraOpcion } from "./components/PildoraOpcion";
import { estilos, type ColoresBusqueda } from "./logica/estilos";
import {
  ETIQUETA_BUSQUEDA,
  FRASE_BUSQUEDA_FIJA,
  PISTA_BUSQUEDA,
} from "./logica/frasesBusqueda";

/** Scroll en el que la neblina termina de aparecer */
const TRAMO_NEBLINA = 24;

/**
 * Cabecera flotante del módulo: volver, la píldora del buscador (con las frases animadas
 * mientras está vacía) y, con resultados, píldoras de categorías debajo (sin píldoras sin
 * texto ni al buscar personas). Detrás, la neblina borrosa del inicio, que aparece cuando
 * hay contenido pasando por detrás.
 */
export const CabeceraBusqueda = memo(function CabeceraBusqueda({
  texto,
  onCambiarTexto,
  onEnviar,
  entradaRef,
  colores,
  buscaUsuarios,
  conResultados,
  categoria,
  onAlternarCategoria,
  onVolver,
  altoCabecera,
  onMedir,
  desplazado,
}: {
  texto: string;
  onCambiarTexto: (texto: string) => void;
  onEnviar: () => void;
  entradaRef: RefObject<ComponentRef<typeof TextInput> | null>;
  colores: ColoresBusqueda;
  buscaUsuarios: boolean;
  conResultados: boolean;
  categoria: CategoryId | null;
  onAlternarCategoria: (id: CategoryId) => void;
  onVolver: () => void;
  altoCabecera: number;
  onMedir: (event: LayoutChangeEvent) => void;
  /** Scroll de la vista de abajo: la neblina aparece al empezar a desplazarse */
  desplazado: SharedValue<number>;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();

  // Muy blanca hasta las píldoras (fila de 8 + 40 + 8 bajo el buscador), se desvanece a lo
  // largo de ellas y termina en su borde de abajo; sin píldoras, justo debajo del buscador
  const sinPildoras = buscaUsuarios || !conResultados;
  const altoNeblina = altoCabecera + (sinPildoras ? 16 : 0);
  const finBuscador = altoCabecera - (sinPildoras ? 0 : 56);
  const estiloNeblina = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(desplazado.get() / TRAMO_NEBLINA, 0), 1),
  }));

  return (
    <View pointerEvents="box-none" style={estilos.cabecera} onLayout={onMedir}>
      <Animated.View
        pointerEvents="none"
        style={[
          estilos.neblina,
          { bottom: -(altoNeblina - altoCabecera) },
          estiloNeblina,
        ]}
      >
        {altoCabecera > 0 ? (
          <NeblinaDesenfocada
            alto={altoNeblina}
            inicioVelo={sinPildoras ? finBuscador - 14 : finBuscador}
            inicioDesenfoque={
              sinPildoras ? finBuscador - 6 : (finBuscador + altoNeblina) / 2
            }
          />
        ) : null}
      </Animated.View>

      <View
        style={[estilos.filaBuscador, { paddingTop: insets.top + MARGEN_FIJO }]}
      >
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Volver"
          scaleTo={0.96}
          onPress={onVolver}
        >
          <PildoraCristal contentStyle={estilos.circulo}>
            <AppIcon name="back" size={22} color={colores.texto} />
          </PildoraCristal>
        </PressableScale>
        <PildoraCristal style={estilos.pildora}>
          <IconoBusqueda
            size={22}
            color={isDark ? "#E3DEED" : "#4A4D57"}
            grosorExtra={GROSOR_LUPA}
          />
          <View style={estilos.cajaEntrada}>
            <TextInput
              ref={entradaRef}
              accessibilityLabel={ETIQUETA_BUSQUEDA}
              accessibilityHint={PISTA_BUSQUEDA}
              value={texto}
              onChangeText={onCambiarTexto}
              onSubmitEditing={onEnviar}
              // Una frase fija, sin animar: el cambio de frases trababa la escritura
              placeholder={FRASE_BUSQUEDA_FIJA}
              placeholderTextColor={isDark ? "#B3AEC0" : "#828690"}
              autoCapitalize="none"
              autoCorrect={!buscaUsuarios}
              returnKeyType="search"
              style={[estilos.entrada, { color: colores.texto }]}
            />
          </View>
          {texto ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Borrar texto"
              hitSlop={10}
              onPress={() => onCambiarTexto("")}
              style={[
                estilos.limpiar,
                {
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.18)"
                    : "rgba(0,0,0,0.12)",
                },
              ]}
            >
              <AppIcon name="close" size={11} color={colores.texto} />
            </PressableScale>
          ) : null}
        </PildoraCristal>
      </View>

      {sinPildoras ? null : (
        <FilaPildoras>
          {CATEGORIES.map((category) => (
            <PildoraOpcion
              key={category.id}
              valor={category.id}
              etiqueta={category.label}
              seleccionado={categoria === category.id}
              isDark={isDark}
              onPress={onAlternarCategoria}
              sutil
            />
          ))}
        </FilaPildoras>
      )}
    </View>
  );
});
