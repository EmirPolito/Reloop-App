import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { estaEnCajaDelCampus } from "../logica/campus";
import { ControlesMapa } from "./ControlesMapa";
import { PanelEncuentro } from "./PanelEncuentro";
import { BotonAccion, coloresMapa, margenBajoTarjeta, TarjetaMapa } from "./piezasMapa";
import { TarjetaDeslizante, ZonaTarjetas } from "./TarjetaDeslizante";
import type { Coordenada } from "../logica/geometria";
import { useEncuadre } from "../hooks/useEncuadre";
import { useEntregas } from "../hooks/useEntregas";
import { useVisibilidad } from "../hooks/useVisibilidad";
import { caminosDeCompradores, rutaDelComprador } from "../logica/simulacion";
import type { ControlMapa } from "../logica/tiposVista";
import { VistaMapa } from "./VistaMapa";

const CADA_MS = 1000;
const CAMINATA_S = 30;
const COMPRADORES = [
  { uid: "comprador-0", nombre: "Ana Torres", foto: null, orbe: 1, pide: "2 Torta, Agua fresca", categoria: "Comidas" },
  { uid: "comprador-1", nombre: "Diego Ruiz", foto: null, orbe: 4, pide: "Artículo en venta", categoria: "Ventas" },
  { uid: "comprador-2", nombre: "Sofía León", foto: null, orbe: 5, pide: "Ropa en donación", categoria: "Donaciones" },
];
/** Cuánto ha caminado cada uno (0 a 1); `null` si aún no se le acepta */
type Avances = Readonly<Record<string, number | null>>;
const AL_EMPEZAR: Avances = Object.fromEntries(COMPRADORES.map((c) => [c.uid, null]));

/** Solo en desarrollo: lo que ve un vendedor cuando tres personas inventadas le quieren comprar a la vez */
export function SimulacionVendedor({
  recorrido,
  onSalir,
  onElegir,
  onComprador,
}: {
  recorrido: readonly Coordenada[];
  onSalir: () => void;
  /** El ojo, sin nada que mostrar: abre la tarjeta para elegir */
  onElegir: () => void;
  onComprador: () => void;
}) {
  const { uid } = useSessionUser();
  const { profile } = useProfile();
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const insets = useSafeAreaInsets();
  const control = useRef<ControlMapa>(null);
  const { visible, apareces, alternar } = useVisibilidad(onElegir);
  const [altoTarjeta, setAltoTarjeta] = useState(0);
  const [avances, setAvances] = useState<Avances>(AL_EMPEZAR);

  const andando = Object.values(avances).some((a) => a !== null && a < 1);
  useEffect(() => {
    if (!andando) return;
    const reloj = setInterval(
      () =>
        setAvances((previos) =>
          Object.fromEntries(
            Object.entries(previos).map(([id, a]) => [id, a === null ? null : Math.min(1, a + 1 / CAMINATA_S)]),
          ),
        ),
      CADA_MS,
    );
    return () => clearInterval(reloj);
  }, [andando]);

  const caminos = useMemo(() => caminosDeCompradores(recorrido), [recorrido]);
  const yo = caminos[0][0];
  const abiertos = COMPRADORES.flatMap((comprador, i) => {
    const avance = avances[comprador.uid];
    if (avance === undefined) return [];
    const ruta = rutaDelComprador(caminos[i], avance ?? 0);
    return [{ ...comprador, ruta, aceptado: avance !== null, coordenada: ruta.puntos[ruta.puntos.length - 1] }];
  });
  const { elegidas, enPanel, tocar } = useEntregas(abiertos.map((c) => c.uid));
  const actual = abiertos.find((c) => c.uid === enPanel) ?? null;

  const quitar = (id: string) =>
    setAvances((previos) => Object.fromEntries(Object.entries(previos).filter(([otro]) => otro !== id)));
  useEncuadre(control, yo, actual?.coordenada ?? null, actual ? `${actual.uid}-${actual.aceptado}` : null, altoTarjeta);

  return (
    <View style={styles.pantalla}>
      <VistaMapa
        personas={abiertos}
        yo={visible ? { uid, nombre: profile.name, foto: profile.photo, orbe: profile.orb, coordenada: yo } : null}
        seleccionada={abiertos.length > 1 ? (actual?.uid ?? null) : null}
        onSeleccionar={(id) => id && tocar(id)}
        rutas={abiertos.filter((c) => elegidas.includes(c.uid)).map((c) => ({ uid: c.uid, puntos: c.ruta.puntos, marcada: c.aceptado }))}
        zona={estaEnCajaDelCampus(yo) ? null : yo}
        margenSuperior={insets.top + 70}
        margenInferior={altoTarjeta + margenBajoTarjeta(insets.bottom)}
        isDark={isDark}
        controlRef={control}
      />

      <ControlesMapa
        isDark={isDark}
        visible={apareces}
        onSalir={onSalir}
        onVisibilidad={alternar}
        onUbicarme={() => control.current?.centrarEn(yo)}
        onVerTodo={() => control.current?.encuadrar([yo, ...abiertos.filter((c) => elegidas.includes(c.uid)).map((c) => c.coordenada)])}
      />

      <ZonaTarjetas>
        {actual ? (
          <TarjetaDeslizante key="encuentro" onAlto={setAltoTarjeta}>
            <PanelEncuentro
              key={actual.uid}
              encuentro={{
                id: actual.uid,
                compradorId: actual.uid,
                vendedorId: uid,
                productId: "simulado",
                productName: actual.pide,
                punto: yo,
                estado: actual.aceptado ? "aceptado" : "pendiente",
                creadoEn: 0,
                actualizadoEn: 0,
              }}
              esComprador={false}
              otro={actual}
              interesados={abiertos}
              elegidas={elegidas}
              onCambiar={tocar}
              premium={false}
              categoria={actual.categoria}
              ruta={actual.ruta}
              faltaMiUbicacion={false}
              sinSenal={false}
              ocupado={false}
              isDark={isDark}
              onAceptar={() => setAvances((previos) => ({ ...previos, [actual.uid]: 0 }))}
              onRechazar={() => quitar(actual.uid)}
              onCancelar={() => quitar(actual.uid)}
              onTerminar={() => quitar(actual.uid)}
              onMensaje={() => Alert.alert("Aquí se abre el chat", "En la simulación no hay con quién hablar.")}
            />
          </TarjetaDeslizante>
        ) : (
          <TarjetaDeslizante key="fin" onAlto={setAltoTarjeta}>
            <TarjetaMapa isDark={isDark}>
              <Text style={[styles.titulo, { color: colores.texto }]}>Ya no hay pedidos</Text>
              <View style={styles.fila}>
                <BotonAccion texto="Ser comprador" variante="suave" isDark={isDark} onPress={onComprador} />
                <BotonAccion texto="Repetir" isDark={isDark} onPress={() => setAvances(AL_EMPEZAR)} />
              </View>
            </TarjetaMapa>
          </TarjetaDeslizante>
        )}
      </ZonaTarjetas>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  titulo: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.3 },
  fila: { flexDirection: "row", gap: 10, marginTop: 16 },
});
