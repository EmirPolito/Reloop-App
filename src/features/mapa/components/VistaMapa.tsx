import type { PropsVistaMapa } from "../logica/tiposVista";

/**
 * Versión sin mapa (web): `react-native-webview` solo existe en iPhone y Android. La pantalla ya
 * avisa antes de llegar aquí (`useMapa().soportado`); la versión real está en
 * `VistaMapa.native.tsx`.
 */
export function VistaMapa(props: PropsVistaMapa): null {
  void props;
  return null;
}
