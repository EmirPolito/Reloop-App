import {
  DEFAULT_END,
  getVariant,
  runDissolve,
  useDissolve,
  useDissolveContext,
  VARIANT_GRAIN,
  frames,
  type DissolveOptions,
  type ViewRef,
} from "dissolve-ui";
import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";
import { Easing, makeMutable, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/**
 * En Android el lienzo de Skia del polvo tarda unos cuadros en pintar la primera vez: con
 * `useDissolve` el reloj del efecto ya corría y el inicio se perdía (casi no se veía). Aquí el
 * efecto arranca hasta que el lienzo ya está listo (la vista real sigue visible mientras).
 */
const ESPERA_LIENZO_MS = 140;
/** Granos más grandes = menos granos que calcular por cuadro: va fluido en teléfonos modestos */
const GRANO_MINIMO = 4;
/** Más corto que esto el polvo pasa sin verse */
const DURACION_MINIMA = 1000;

function useDissolveAndroid() {
  const ctx = useDissolveContext();
  const ref = useRef<ViewRef>(null);
  const [dissolving, setDissolving] = useState(false);

  const dissolve = useCallback(
    async (opts: DissolveOptions = {}) => {
      if (!ref.current) return;
      if (ctx.reduced) {
        setDissolving(true);
        opts.onArrive?.();
        return;
      }
      const preset = opts.preset ?? "dust";
      const progress = makeMutable(0);
      const res = await runDissolve(
        ctx,
        ref,
        {
          ...opts,
          duration: Math.max(opts.duration ?? 1500, DURACION_MINIMA),
          grain: Math.max(opts.grain ?? VARIANT_GRAIN[preset], GRANO_MINIMO),
        },
        { progress },
      );
      if (!res) return;
      await new Promise((r) => setTimeout(r, ESPERA_LIENZO_MS));
      // El lienzo ya muestra la copia exacta: se oculta la vista real y empieza el polvo
      setDissolving(true);
      const quitar = () => frames(2).then(res.handle.remove);
      progress.set(
        withTiming(
          getVariant(preset).end ?? DEFAULT_END,
          { duration: res.duration, easing: Easing.linear },
          (terminado) => {
            if (terminado) scheduleOnRN(quitar);
          },
        ),
      );
      // Igual que useDissolve: resuelve cuando ya se puede reclamar el espacio
      await new Promise((r) => setTimeout(r, res.duration * 0.6));
    },
    [ctx],
  );

  const reset = useCallback(() => setDissolving(false), []);
  return { ref, dissolving, dissolve, reset };
}

/** `useDissolve` de dissolve-ui, con el arranque corregido en Android (en iOS es el mismo) */
export const useDissolveSuave =
  Platform.OS === "android" ? useDissolveAndroid : useDissolve;
