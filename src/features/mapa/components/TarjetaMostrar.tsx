import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { productBadgeLabel } from "@/features/marketplace/logica/reglasPublicacion";
import type { Product } from "@/features/marketplace/logica/tipos";
import { formatearDinero } from "@/features/pedidos/logica/formatoPedido";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { idOpcion, productosEnMapa } from "../logica/reglasMapa";
import { IconoOjo } from "./IconoOjo";
import { BotonAccion, coloresMapa, TarjetaMapa } from "./piezasMapa";

/** Al entrar al mapa, quien vende elige qué publicaciones y opciones suyas se ven (empiezan apagadas) */
export function TarjetaMostrar({
  productos,
  ocultos: guardados,
  isDark,
  onGuardar,
  onCerrar,
}: {
  productos: readonly Product[];
  ocultos: readonly string[];
  isDark: boolean;
  onGuardar: (ocultos: string[]) => void;
  /** Se queda como estaba */
  onCerrar: () => void;
}) {
  const colores = coloresMapa(isDark);
  const { height } = useWindowDimensions();
  const [ocultos, setOcultos] = useState<readonly string[]>(guardados);
  const alternar = (id: string) =>
    setOcultos((actual) => (actual.includes(id) ? actual.filter((otro) => otro !== id) : [...actual, id]));
  const mostradas = productosEnMapa(productos, ocultos).length;

  return (
    <TarjetaMapa isDark={isDark}>
      <View style={estilos.cabecera}>
        <View style={estilos.textos}>
          <Text style={[estilos.titulo, { color: colores.texto }]}>¿Qué quieres mostrar?</Text>
          <Text style={[estilos.sub, { color: colores.suave }]}>Solo sales en el mapa si eliges algo. Toca el ojo para mostrarlo</Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={onCerrar}
          hitSlop={8}
          style={[estilos.cerrar, { backgroundColor: colores.dato }]}
        >
          <Ionicons name="close" size={18} color={colores.texto} />
        </PressableScale>
      </View>

      <ScrollView style={[estilos.lista, { maxHeight: height * 0.4 }]} showsVerticalScrollIndicator={false}>
        {productos.map((producto) => {
          const visible = !ocultos.includes(producto.id);
          return (
            <View key={producto.id} style={[estilos.publicacion, { backgroundColor: colores.dato }]}>
              <Fila
                nombre={producto.name}
                detalle={productBadgeLabel(producto)}
                foto={producto.imageUri}
                visible={visible}
                isDark={isDark}
                onPress={() => alternar(producto.id)}
              />
              {visible
                ? producto.options.map((opcion) => {
                    const id = idOpcion(producto.id, opcion.id);
                    return (
                      <View key={id} style={[estilos.opcion, { borderTopColor: colores.borde }]}>
                        <Fila
                          nombre={opcion.name}
                          detalle={producto.category === "donacion" ? null : formatearDinero(opcion.price)}
                          foto={opcion.imageUri ?? producto.imageUri}
                          lado={40}
                          visible={!ocultos.includes(id)}
                          isDark={isDark}
                          onPress={() => alternar(id)}
                        />
                      </View>
                    );
                  })
                : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={estilos.pie}>
        <BotonAccion
          texto={mostradas > 0 ? `Mostrar ${mostradas} en el mapa` : "No mostrar nada"}
          isDark={isDark}
          onPress={() => onGuardar([...ocultos])}
        />
      </View>
    </TarjetaMapa>
  );
}

/** Una publicación o una de sus opciones, con su ojo */
function Fila({
  nombre,
  detalle,
  foto,
  lado = 50,
  visible,
  isDark,
  onPress,
}: {
  nombre: string;
  detalle: string | null;
  foto: string | null;
  /** De la foto */
  lado?: number;
  visible: boolean;
  isDark: boolean;
  onPress: () => void;
}) {
  const colores = coloresMapa(isDark);
  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityState={{ checked: visible }}
      accessibilityLabel={`Mostrar ${nombre} en el mapa`}
      onPress={onPress}
      scaleTo={0.98}
      style={estilos.fila}
    >
      <View style={[estilos.contenido, !visible && estilos.apagado]}>
        <View style={[estilos.foto, { width: lado, height: lado }]}>
          {foto ? (
            <Image
              source={{ uri: optimizedImageUrl(foto, lado * 3) ?? foto }}
              contentFit="cover"
              cachePolicy="memory-disk"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
        </View>
        <View style={estilos.textos}>
          <Text numberOfLines={1} style={[estilos.nombre, { color: colores.texto }]}>
            {nombre}
          </Text>
          {detalle ? <Text style={[estilos.sub, { color: colores.suave }]}>{detalle}</Text> : null}
        </View>
      </View>
      <View style={[estilos.ojo, { backgroundColor: isDark ? colores.relleno : colores.tarjeta }]}>
        <IconoOjo abierto={visible} size={19} color={visible ? colores.texto : colores.suave} />
      </View>
    </PressableScale>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: "row", alignItems: "center", gap: 12 },
  textos: { flex: 1, gap: 2 },
  titulo: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.3 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  cerrar: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  lista: { flexGrow: 0, marginTop: 12 },
  fila: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  contenido: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  apagado: { opacity: 0.4 },
  foto: { borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(120,120,128,0.2)" },
  nombre: { fontFamily: "Inter_500Medium", fontSize: 13.5 },
  ojo: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  publicacion: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  // Un poco adentro: son de la publicación de arriba
  opcion: { marginLeft: 14, borderTopWidth: StyleSheet.hairlineWidth },
  pie: { flexDirection: "row", marginTop: 6 },
});
