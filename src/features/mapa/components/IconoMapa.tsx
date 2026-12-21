import Svg, { G, Path } from "react-native-svg";

import type { IconProps } from "@/components/iconos/iconosBarraPerfil";

/** Pin del mapa del campus, con la misma firma que los demás iconos de ReLoop */
export function IconoMapa({ size = 24, color = "#FFFFFF" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={color}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.25 13.495C10.741 13.495 9.51302 12.268 9.51302 10.759C9.51302 9.25 10.741 8.022 12.25 8.022C13.759 8.022 14.986 9.25 14.986 10.759C14.986 12.268 13.759 13.495 12.25 13.495ZM17.864 4.652C16.333 3.073 14.339 2.203 12.25 2.203C10.159 2.203 8.16502 3.073 6.63302 4.653C5.07802 6.257 4.22402 8.412 4.29102 10.566C4.48002 16.67 11.67 21.423 11.977 21.622L12.246 21.797L12.518 21.625C12.824 21.431 20.019 16.793 20.209 10.565C20.275 8.412 19.42 6.256 17.864 4.652Z"
      />
    </Svg>
  );
}

/** El mismo pin, sin relleno */
export function IconoMapaLinea({ size = 24, color = "#FFFFFF" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G transform="translate(4 1)">
        <Path
          fill={color}
          fillRule="evenodd"
          d="M8.2495,1 C12.7985,1 16.4995,4.729 16.4995,9.313 C16.4995,14.948 10.0435,20.5 8.2495,20.5 C6.4555,20.5 -0.0005,14.948 -0.0005,9.313 C-0.0005,4.729 3.7005,1 8.2495,1 Z M8.2495,2.5 C4.5275,2.5 1.4995,5.557 1.4995,9.313 C1.4995,14.092 7.1235,18.748 8.2495,18.996 C9.3755,18.747 14.9995,14.091 14.9995,9.313 C14.9995,5.557 11.9715,2.5 8.2495,2.5 Z M8.2505,6 C10.0425,6 11.5005,7.458 11.5005,9.251 C11.5005,11.043 10.0425,12.5 8.2505,12.5 C6.4585,12.5 5.0005,11.043 5.0005,9.251 C5.0005,7.458 6.4585,6 8.2505,6 Z M8.2505,7.5 C7.2855,7.5 6.5005,8.285 6.5005,9.251 C6.5005,10.216 7.2855,11 8.2505,11 C9.2155,11 10.0005,10.216 10.0005,9.251 C10.0005,8.285 9.2155,7.5 8.2505,7.5 Z"
        />
      </G>
    </Svg>
  );
}

/** Un mapa de papel doblado en tres (el del nav), de línea */
export function IconoMapaPlegadoLinea({
  size = 24,
  color = "#FFFFFF",
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        stroke={color}
        strokeWidth={1.83}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 7.2L9 4L15 7L21 4V16.8L15 20L9 17L3 20ZM9 4V17M15 7V20"
      />
    </Svg>
  );
}

/** El mismo mapa doblado, relleno: cada doblez separado por un hueco */
export function IconoMapaPlegado({ size = 24, color = "#FFFFFF" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={color}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
        d="M3 7.2L7.4 4.9V17.7L3 20ZM10 4.6L14 6.6V19.4L10 17.4ZM16.6 6.2L21 4V16.8L16.6 19.1Z"
      />
    </Svg>
  );
}
