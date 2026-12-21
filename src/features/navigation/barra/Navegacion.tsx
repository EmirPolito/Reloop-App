import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import type { Tab } from "@/features/navigation/logica/rutas";
import { useLatestRef } from "@/hooks/useUltimoValor";
import { BotonPestana, PESTANAS, type IdPestana } from "./1-pestanas";
import { BotonCrear } from "./2-crear";
import {
  APARECER,
  CURVA_SEDOSA,
  MARGEN_CAPSULA,
  TIMING_PILDORA,
  bottomInsetBarra,
  crearEstilos,
} from "./estilos";
import { SuperficieCristal } from "./SuperficieCristal";

export interface NavegacionProps {
  activeTab: Tab | null;
  onNavigate: (tab: Tab) => void;
  isDark?: boolean;
  hasUnreadChats?: boolean;
  onOpenNotifications?: () => void;
  onOpenMap?: () => void;
  /** El mapa del campus es solo para miembros: sin él, su hueco no sale */
  mapaDisponible?: boolean;
  /** Apareces en el mapa */
  mapaActivo?: boolean;
  /** Hay una solicitud de encuentro esperando respuesta */
  avisarMapa?: boolean;
  notificacionesActivas?: boolean;
  unreadNotifications?: number;
}

/** Espera antes de cambiar de pantalla: la píldora arranca su animación sin tirones */
const RETRASO_NAVEGAR = 45;

/**
 * El nav de abajo (ver `README.md`): la cápsula de cristal con las pestañas y una píldora que
 * marca la activa (la última es la campana de notificaciones), y a su derecha el botón de crear, que lleva directo a elegir qué publicar
 * (ya sin menú de anuncio o publicación). La píldora se puede arrastrar
 * entre pestañas; al soltarla, navega a la pestaña donde quedó.
 */
function NavegacionBase({
  activeTab,
  onNavigate,
  isDark = false,
  hasUnreadChats = false,
  onOpenNotifications,
  onOpenMap,
  mapaDisponible = false,
  mapaActivo = false,
  avisarMapa = false,
  notificacionesActivas = false,
  unreadNotifications = 0,
}: NavegacionProps) {
  const styles = useMemo(() => crearEstilos(isDark), [isDark]);
  const insets = useSafeAreaInsets();
  const bottomInset = bottomInsetBarra(insets.bottom);

  const pestanas = useMemo(
    () =>
      mapaDisponible ? PESTANAS : PESTANAS.filter((tab) => tab.id !== "mapa"),
    [mapaDisponible],
  );
  const ultimaPestana = pestanas.length - 1;

  // En notificaciones se marca la campana (no es una pestaña de la ruta)
  const actual: IdPestana | null = notificacionesActivas
    ? "notificaciones"
    : activeTab;
  // La pestaña tocada se marca antes de que la ruta cambie; se olvida al llegar
  const [pendingTab, setPendingTab] = useState<IdPestana | null>(null);

  const [tabPrevia, setTabPrevia] = useState(actual);
  if (tabPrevia !== actual) {
    setTabPrevia(actual);
    setPendingTab(null);
  }

  const tabEfectivo = pendingTab ?? actual;
  const indiceTab = pestanas.findIndex((tab) => tab.id === tabEfectivo);
  const crearActivo = tabEfectivo === "create";
  // -1: ninguna pestaña de la cápsula (la píldora se oculta)
  const huecoActivo = crearActivo ? -1 : indiceTab;

  const huecoAnterior = useRef(huecoActivo);
  // La navegación pedida: se hace un momento después (ver `navegarDesacoplado`)
  const [salto, setSalto] = useState<{ tab: IdPestana } | null>(null);
  const navegarRef = useLatestRef(onNavigate);
  const notificacionesRef = useLatestRef(onOpenNotifications);
  const mapaRef = useLatestRef(onOpenMap);

  // La píldora: dónde está, a dónde va, si se ve y si se está arrastrando
  const posicion = useSharedValue(Math.max(huecoActivo, 0));
  const destino = useSharedValue(Math.max(huecoActivo, 0));
  const indicadorVisible = useSharedValue(huecoActivo >= 0 ? 1 : 0);
  const arrastrando = useSharedValue(0);
  const inicioArrastre = useSharedValue(0);
  const anchoHueco = useSharedValue(0);
  const [anchoCapsula, setAnchoCapsula] = useState(0);
  const anchoPildora =
    Math.max(anchoCapsula - MARGEN_CAPSULA * 2, 0) / pestanas.length;
  useEffect(() => {
    anchoHueco.set(anchoPildora);
  }, [anchoHueco, anchoPildora]);
  const presionado = useSharedValue(-1);

  /** Mueve la píldora de forma continua y sedosa hacia el objetivo */
  const moverSuave = useCallback(
    (objetivo: number, desdeVisible: boolean) => {
      cancelAnimation(posicion);
      destino.set(objetivo);

      if (!desdeVisible) {
        posicion.set(objetivo);
      } else {
        posicion.set(withTiming(objetivo, TIMING_PILDORA));
      }
      indicadorVisible.set(withTiming(1, APARECER));
    },
    [posicion, destino, indicadorVisible],
  );

  useEffect(() => {
    if (huecoActivo >= 0) {
      if (huecoAnterior.current !== huecoActivo) {
        moverSuave(huecoActivo, huecoAnterior.current >= 0);
      }
    } else {
      indicadorVisible.set(withTiming(0, APARECER));
    }
    huecoAnterior.current = huecoActivo;
  }, [huecoActivo, moverSuave, indicadorVisible]);

  const medirCapsula = useCallback(
    (e: LayoutChangeEvent) => setAnchoCapsula(e.nativeEvent.layout.width),
    [],
  );

  /**
   * Desacopla ligeramente el cambio de pantalla para que la animación nativa arranque
   * completamente libre de tirones antes de montar la nueva ruta.
   */
  const navegarDesacoplado = useCallback(
    (tabId: IdPestana) => setSalto({ tab: tabId }),
    [],
  );
  // Un salto nuevo cancela el anterior que aún no se hacía (igual al desmontar)
  useEffect(() => {
    if (!salto) return;
    const temporizador = setTimeout(() => {
      if (salto.tab === "notificaciones") notificacionesRef.current?.();
      else if (salto.tab === "mapa") mapaRef.current?.();
      else navegarRef.current(salto.tab);
    }, RETRASO_NAVEGAR);
    return () => clearTimeout(temporizador);
  }, [salto, navegarRef, notificacionesRef, mapaRef]);

  /** Tocar una pestaña (o soltar la píldora en ella, o el botón de crear): navega si es otra */
  const irAPestana = useCallback(
    (tabId: IdPestana) => {
      if (tabId === "mapa") {
        // Se abre encima sin marcarse: la píldora (si se arrastró hasta aquí) vuelve a la activa
        if (huecoActivo >= 0) moverSuave(huecoActivo, true);
        else indicadorVisible.set(withTiming(0, APARECER));
        navegarDesacoplado(tabId);
      } else if (tabId !== actual) {
        setPendingTab(tabId);
        navegarDesacoplado(tabId);
      } else {
        setPendingTab(null);
      }
    },
    [actual, huecoActivo, indicadorVisible, moverSuave, navegarDesacoplado],
  );
  const irAHueco = useCallback(
    (hueco: number) => {
      const tab = pestanas[hueco];
      if (tab) irAPestana(tab.id);
    },
    [irAPestana, pestanas],
  );

  /** Arrastrar la píldora: la sigue con resistencia en los bordes y al soltar elige un hueco */
  const arrastre = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .onStart((e) => {
          const ancho = anchoHueco.get();
          if (ancho <= 0) return;

          cancelAnimation(posicion);
          arrastrando.set(
            withTiming(1, { duration: 130, easing: CURVA_SEDOSA }),
          );

          // Sin píldora visible (en crear): aparece bajo el dedo
          if (indicadorVisible.get() < 0.5) {
            const indiceToque = Math.min(
              Math.max(Math.floor((e.x - MARGEN_CAPSULA) / ancho), 0),
              ultimaPestana,
            );
            posicion.set(indiceToque);
            destino.set(indiceToque);
            indicadorVisible.set(withTiming(1, APARECER));
          }

          inicioArrastre.set(posicion.get());
        })
        .onUpdate((e) => {
          const ancho = anchoHueco.get();
          if (ancho <= 0) return;

          const crudo = inicioArrastre.get() + e.translationX / ancho;
          let conResistencia = crudo;
          if (crudo < 0) {
            conResistencia = crudo * 0.22;
          } else if (crudo > ultimaPestana) {
            conResistencia = ultimaPestana + (crudo - ultimaPestana) * 0.22;
          }

          posicion.set(conResistencia);
          destino.set(conResistencia);
        })
        .onEnd((e) => {
          const ancho = anchoHueco.get();
          if (ancho <= 0) return;

          // Un poco de impulso: un arrastre rápido avanza al siguiente hueco
          const impulso = Math.max(Math.min(e.velocityX * 0.0001, 0.35), -0.35);
          const objetivo = Math.min(
            Math.max(Math.round(posicion.get() + impulso), 0),
            ultimaPestana,
          );

          destino.set(objetivo);
          posicion.set(withTiming(objetivo, TIMING_PILDORA));
          arrastrando.set(
            withTiming(0, { duration: 160, easing: CURVA_SEDOSA }),
          );

          scheduleOnRN(irAHueco, objetivo);
        })
        .onFinalize(() => {
          arrastrando.set(
            withTiming(0, { duration: 160, easing: CURVA_SEDOSA }),
          );
        }),
    [
      anchoHueco,
      arrastrando,
      destino,
      irAHueco,
      indicadorVisible,
      inicioArrastre,
      posicion,
      ultimaPestana,
    ],
  );

  /** Toques y arrastre de la cápsula: el toque marca el hueco presionado y navega al soltar */
  const gestoCapsula = useMemo(() => {
    const huecoEn = (x: number) => {
      "worklet";
      const ancho = anchoHueco.get();
      if (ancho <= 0) return -1;
      return Math.min(
        Math.max(Math.floor((x - MARGEN_CAPSULA) / ancho), 0),
        ultimaPestana,
      );
    };
    const toque = Gesture.Tap()
      .maxDistance(12)
      .onBegin((e) => {
        presionado.set(huecoEn(e.x));
      })
      .onEnd((e, exito) => {
        const hueco = huecoEn(e.x);
        if (exito && hueco >= 0) scheduleOnRN(irAHueco, hueco);
      })
      .onFinalize(() => {
        presionado.set(-1);
      });
    return Gesture.Race(arrastre, toque);
  }, [arrastre, anchoHueco, presionado, irAHueco, ultimaPestana]);

  /**
   * Deformación líquida automática y orgánica: se estira suavemente según la distancia
   * instantánea al destino y vuelve a 1.0 de forma continua, sin saltos.
   */
  const indicadorStyle = useAnimatedStyle(() => {
    const ancho = anchoHueco.get();
    const lift = arrastrando.get();
    const distancia = Math.min(Math.abs(destino.get() - posicion.get()), 1.5);
    const estirarFluido = distancia * 0.09;

    return {
      opacity: ancho > 0 ? indicadorVisible.get() : 0,
      transform: [
        { translateX: posicion.get() * ancho },
        { scaleX: 1 + 0.04 * lift + estirarFluido },
        { scaleY: 1 + 0.03 * lift - estirarFluido * 0.35 },
      ],
    };
  });

  return (
    <View pointerEvents="box-none" style={styles.contenedorPantalla}>
      <View style={[styles.navigationRow, { bottom: bottomInset }]}>
        <GestureDetector gesture={gestoCapsula}>
          <View style={[styles.sombra, styles.capsulaSombra]}>
            <View
              accessibilityRole="tablist"
              onLayout={medirCapsula}
              style={styles.capsula}
            >
              <SuperficieCristal isDark={isDark} styles={styles} />

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.indicador,
                  { width: anchoPildora },
                  indicadorStyle,
                ]}
              />

              {pestanas.map((tab, indice) => (
                <BotonPestana
                  key={tab.id}
                  tab={tab}
                  indice={indice}
                  selected={tabEfectivo === tab.id}
                  posicion={posicion}
                  indicadorVisible={indicadorVisible}
                  showBadge={
                    (tab.id === "chats" && hasUnreadChats) ||
                    (tab.id === "mapa" && avisarMapa) ||
                    (tab.id === "notificaciones" && unreadNotifications > 0)
                  }
                  mapaActivo={mapaActivo}
                  isDark={isDark}
                  onPress={irAPestana}
                  presionado={presionado}
                  styles={styles}
                />
              ))}
            </View>
          </View>
        </GestureDetector>

        <BotonCrear
          selected={crearActivo}
          // Directo a elegir qué publicar
          onPress={() => irAPestana("create")}
          isDark={isDark}
          styles={styles}
        />
      </View>
    </View>
  );
}

export const Navegacion = memo(NavegacionBase);

export default Navegacion;
