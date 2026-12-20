import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { UserAvatar } from "@/components/ui/AvatarUsuario";
import { IconoChatLinea } from "@/components/iconos/iconosApp";
import { Text } from "@/components/ui/Texto";
import { distanciaCorta, formatearDuracion } from "../logica/geometria";
import type { Ruta } from "../logica/ruta";
import type { Encuentro } from "../logica/tiposMapa";
import type { PersonaMapa } from "../logica/tiposVista";
import { IconoMapa } from "../IconoMapa";
import { IconoCategoria, IconoTiempo } from "./iconosTarjeta";
import {
  BotonAccion,
  COLOR_DATO,
  COLOR_DISPONIBLE,
  COLOR_ENCUENTRO,
  coloresMapa,
  TarjetaMapa,
  Dato,
  NombreConInsignia,
} from "./piezasMapa";

type Colores = ReturnType<typeof coloresMapa>;

/** A esta distancia ya se ven */
const CERCA_M = 25;

/**
 * El encuentro en curso, en la parte de abajo del mapa: la solicitud (el vendedor responde),
 * la espera (el comprador puede retirarla) o el encuentro aceptado con lo que falta para verse
 * y los botones para cancelar o terminar.
 */
export function PanelEncuentro({
  encuentro,
  esComprador,
  otro,
  interesados,
  elegidas,
  onCambiar,
  premium,
  categoria,
  ruta,
  faltaMiUbicacion,
  sinSenal,
  ocupado,
  isDark,
  onAceptar,
  onRechazar,
  onCancelar,
  onTerminar,
  onMensaje,
}: {
  encuentro: Encuentro;
  esComprador: boolean;
  otro: PersonaMapa;
  /** Todas las personas con un encuentro abierto, contando esta */
  interesados: readonly PersonaMapa[];
  /** Aquellas cuya ruta se ve en el mapa */
  elegidas?: readonly string[];
  /** Suma o quita su ruta y muestra su encuentro */
  onCambiar: (uid: string) => void;
  premium: boolean;
  /** La de lo que se pidió; `null` si ya no existe */
  categoria: string | null;
  /** El camino entre los dos; `null` si falta la posición de alguno */
  ruta: Ruta | null;
  /** Aún no hay lectura del GPS propio */
  faltaMiUbicacion: boolean;
  /** La otra persona dejó de mandar su posición: se ve la última */
  sinSenal: boolean;
  ocupado: boolean;
  isDark: boolean;
  onAceptar: () => void;
  onRechazar: () => void;
  onCancelar: () => void;
  onTerminar: () => void;
  onMensaje: () => void;
}) {
  const colores = coloresMapa(isDark);
  const primerNombre = otro.nombre.split(" ")[0];
  const pendiente = encuentro.estado === "pendiente";

  // Terminar quita la línea a los dos: si aún están lejos, se confirma
  const terminar = () => {
    if (ruta && ruta.metros < CERCA_M) return onTerminar();
    Alert.alert(
      "¿Ya se vieron?",
      ruta
        ? `Todavía están a ${distanciaCorta(ruta.metros)}. Si sigues, la línea se quita para los dos.`
        : "Si sigues, la línea se quita para los dos.",
      [
        { text: "Aún no", style: "cancel" },
        { text: "Sí, ya nos vimos", onPress: onTerminar },
      ],
    );
  };

  const datos = (
    <View style={estilos.datos}>
      <Dato
        icono={IconoTiempo}
        color={COLOR_DATO.tiempo}
        valor={ruta ? formatearDuracion(ruta.segundos) : "—"}
        etiqueta="A pie"
        isDark={isDark}
      />
      <Dato
        icono={IconoMapa}
        color={COLOR_DATO.distancia}
        tamano={21}
        valor={ruta ? distanciaCorta(ruta.metros) : "—"}
        etiqueta="Distancia"
        isDark={isDark}
      />
      <Dato
        icono={IconoCategoria}
        color={colores.texto}
        valor={categoria ?? "—"}
        etiqueta="Categoría"
        isDark={isDark}
      />
    </View>
  );

  return (
    <TarjetaMapa isDark={isDark}>
      {interesados.length > 1 ? (
        <View style={estilos.interesados}>
          <View>
            <Text style={[estilos.sub, { color: colores.suave }]}>{interesados.length} encuentros</Text>
            <Text style={[estilos.sub, { color: colores.suave }]}>Toca para ver una o varias rutas</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.avatares}>
            {interesados.map((persona) => {
              const elegida = elegidas?.includes(persona.uid) ?? persona.uid === otro.uid;
              return (
                <PressableScale
                  key={persona.uid}
                  accessibilityRole="button"
                  accessibilityState={{ selected: elegida }}
                  accessibilityLabel={`Ruta de ${persona.nombre}`}
                  onPress={() => onCambiar(persona.uid)}
                  style={[estilos.aro, { borderColor: elegida ? COLOR_ENCUENTRO : "transparent", opacity: elegida ? 1 : 0.45 }]}
                >
                  <UserAvatar photo={persona.foto} orb={persona.orbe} name={persona.nombre} size={32} />
                </PressableScale>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
      <View style={estilos.cabecera}>
        <UserAvatar photo={otro.foto} orb={otro.orbe} name={otro.nombre} size={42} />
        <View style={estilos.textos}>
          <NombreConInsignia nombre={otro.nombre} premium={premium} isDark={isDark} />
          <View style={estilos.estado}>
            <View style={[estilos.punto, { backgroundColor: pendiente ? COLOR_ENCUENTRO : COLOR_DISPONIBLE }]} />
            <Text style={[estilos.sub, { color: colores.suave }]}>{pendiente ? "Pendiente" : "En camino"}</Text>
          </View>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Escribirle a ${otro.nombre}`}
          onPress={onMensaje}
          hitSlop={6}
          style={[estilos.mensaje, { backgroundColor: colores.dato }]}
        >
          <IconoChatLinea size={19} color={colores.texto} />
        </PressableScale>
      </View>

      {/* Quien vende los necesita para decidir; quien compra los acaba de ver */}
      {pendiente && !esComprador ? datos : null}

      {pendiente ? (
        <View style={estilos.pasos}>
          <Paso
            hecho
            titulo={esComprador ? "Solicitud enviada" : "Solicitud recibida"}
            detalle={`${esComprador ? "Pediste" : "Quiere"}: ${encuentro.productName}`}
            colores={colores}
          />
          <Paso
            actual
            titulo={esComprador ? `Respuesta de ${primerNombre}` : "Tu respuesta"}
            detalle="Al aceptar, comparten su ubicación solo durante el encuentro"
            colores={colores}
          />
          <Paso ultimo titulo="Encuentro" detalle={esComprador ? "Verás en vivo cómo se acerca; tú también puedes caminar" : "Sigue la línea del mapa hasta llegar"} colores={colores} />
        </View>
      ) : (
        <>
          <Avance
            ruta={ruta}
            titulo={ruta && ruta.metros < CERCA_M ? "Ya están muy cerca" : esComprador ? `${primerNombre} va en camino` : `Vas a verte con ${primerNombre}`}
            sinRuta={faltaMiUbicacion ? "Esperando tu ubicación…" : `Esperando la ubicación de ${primerNombre}…`}
            isDark={isDark}
          />
          {datos}
          <Text style={[estilos.nota, { color: colores.suave }]}>
            {sinSenal && ruta
              ? `Sin señal de ${primerNombre}: esta es su última ubicación`
              : `${esComprador ? "Pediste" : "Te pidió"}: ${encuentro.productName}`}
          </Text>
        </>
      )}

      {pendiente && esComprador ? (
        <View style={estilos.fila}>
          <BotonAccion texto="Cancelar solicitud" variante="suave" isDark={isDark} cargando={ocupado} onPress={onCancelar} />
        </View>
      ) : pendiente ? (
        <View style={estilos.fila}>
          <BotonAccion texto="Rechazar" variante="suave" isDark={isDark} deshabilitado={ocupado} onPress={onRechazar} />
          <BotonAccion texto="Aceptar" isDark={isDark} cargando={ocupado} onPress={onAceptar} />
        </View>
      ) : (
        <View style={estilos.fila}>
          <BotonAccion texto="Cancelar" variante="suave" isDark={isDark} deshabilitado={ocupado} onPress={onCancelar} />
          <BotonAccion texto="Ya nos vimos" isDark={isDark} cargando={ocupado} onPress={terminar} />
        </View>
      )}
    </TarjetaMapa>
  );
}

/** Cuánto falta para verse, con una barra que se llena al acercarse */
function Avance({
  ruta,
  titulo,
  sinRuta,
  isDark,
}: {
  ruta: Ruta | null;
  titulo: string;
  sinRuta: string;
  isDark: boolean;
}) {
  // La mayor distancia vista es el inicio del recorrido
  const [inicio, setInicio] = useState(0);
  if (ruta && ruta.metros > inicio) setInicio(ruta.metros);
  const avance = ruta && inicio > 0 ? 1 - ruta.metros / inicio : 0;

  const llenado = useSharedValue(avance);
  useEffect(() => {
    llenado.set(withTiming(avance, { duration: 1000, easing: Easing.linear }));
  }, [avance, llenado]);
  const estiloBarra = useAnimatedStyle(() => ({ transform: [{ scaleX: llenado.get() }] }));

  return (
    <View style={[estilos.avance, { backgroundColor: isDark ? "#24272E" : "#17181B" }]}>
      <View style={estilos.avanceIcono}>
        <Ionicons name="walk" size={22} color={COLOR_ENCUENTRO} />
      </View>
      <View style={estilos.avanceTextos}>
        <Text numberOfLines={1} style={estilos.avanceTitulo}>{titulo}</Text>
        <Text style={estilos.avanceSub}>
          {ruta ? (
            <>
              <Text style={estilos.avanceCifra}>{distanciaCorta(ruta.metros)}</Text> entre ustedes
            </>
          ) : (
            sinRuta
          )}
        </Text>
        <View style={estilos.riel}>
          <Animated.View style={[estilos.barra, estiloBarra]} />
        </View>
      </View>
    </View>
  );
}

/** Un paso de la línea de tiempo */
function Paso({
  titulo,
  detalle,
  colores,
  hecho = false,
  actual = false,
  ultimo = false,
}: {
  titulo: string;
  detalle: string;
  colores: Colores;
  hecho?: boolean;
  actual?: boolean;
  ultimo?: boolean;
}) {
  return (
    <View style={estilos.paso}>
      <View style={estilos.guia}>
        <View style={[estilos.nodo, { borderColor: hecho || actual ? COLOR_ENCUENTRO : colores.borde }]}>
          {hecho ? <View style={estilos.nodoLleno} /> : null}
        </View>
        {ultimo ? null : (
          <View style={[estilos.tramo, { backgroundColor: hecho ? COLOR_ENCUENTRO : colores.borde }]} />
        )}
      </View>
      <View style={[estilos.pasoTextos, !ultimo && estilos.pasoAire]}>
        <Text style={[estilos.pasoTitulo, { color: hecho || actual ? colores.texto : colores.suave }]}>{titulo}</Text>
        <Text style={[estilos.sub, { color: colores.suave }]}>{detalle}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  interesados: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  avatares: { flexGrow: 1, justifyContent: "flex-end", gap: 4 },
  aro: { borderWidth: 2, borderRadius: 20, padding: 2 },
  cabecera: { flexDirection: "row", alignItems: "center", gap: 12 },
  textos: { flex: 1, gap: 2 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16 },
  estado: { flexDirection: "row", alignItems: "center", gap: 6 },
  mensaje: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  punto: { width: 6, height: 6, borderRadius: 3 },

  pasos: { marginTop: 18 },
  paso: { flexDirection: "row", gap: 12 },
  guia: { width: 16, alignItems: "center" },
  nodo: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  nodoLleno: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLOR_ENCUENTRO },
  tramo: { flex: 1, width: 1.5 },
  pasoTextos: { flex: 1, gap: 2 },
  pasoAire: { paddingBottom: 14 },
  pasoTitulo: { fontFamily: "Inter_500Medium", fontSize: 13.5, lineHeight: 17, letterSpacing: -0.1 },

  avance: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 20, padding: 14, marginTop: 16 },
  avanceIcono: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(245,158,11,0.14)" },
  avanceTextos: { flex: 1 },
  avanceTitulo: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#FFFFFF" },
  avanceSub: { fontFamily: "Inter_400Regular", fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 2 },
  avanceCifra: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#FFFFFF" },
  riel: { height: 3, borderRadius: 2, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.16)", marginTop: 10 },
  barra: { height: 3, borderRadius: 2, backgroundColor: COLOR_ENCUENTRO, transformOrigin: "left" },

  datos: { flexDirection: "row", gap: 8, marginTop: 12 },
  nota: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center", marginTop: 12 },

  fila: { flexDirection: "row", gap: 10, marginTop: 16 },
});
