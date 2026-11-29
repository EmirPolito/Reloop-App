import { useId } from "react";
import Svg, { Circle, G, Mask, Path, Rect } from "react-native-svg";

/** Iconly Light-Outline/Ticket (acostado; el icono lo dibuja parado) */
const TICKET =
  "M17.451,0.9997 C19.683,0.9997 21.499,2.7977 21.499,5.0067 L21.5,7.6007 C21.5,7.7987 21.421,7.9907 21.28,8.1307 C21.14,8.2717 20.949,8.3507 20.75,8.3507 C19.963,8.3507 19.323,8.9787 19.323,9.7507 C19.323,10.5227 19.963,11.1507 20.75,11.1507 C21.164,11.1507 21.5,11.4867 21.5,11.9007 L21.5,14.4927 C21.5,16.7017 19.684,18.4997 17.452,18.4997 L4.048,18.4997 C1.816,18.4997 0,16.7017 0,14.4927 L0,11.9007 C0,11.4867 0.336,11.1507 0.75,11.1507 C1.537,11.1507 2.177,10.5227 2.177,9.7507 C2.177,9.0007 1.563,8.4347 0.75,8.4347 C0.551,8.4347 0.36,8.3557 0.22,8.2147 C0.079,8.0747 0,7.8827 0,7.6847 L0.001,5.0067 C0.001,2.7977 1.817,0.9997 4.049,0.9997 L17.451,0.9997 Z M17.451,2.4997 L13.349,2.4997 L13.3496,4.4209 C13.3496,4.8349 13.0136,5.1709 12.5996,5.1709 C12.1856,5.1709 11.8496,4.8349 11.8496,4.4209 L11.849,2.4997 L4.049,2.4997 C2.644,2.4997 1.501,3.6247 1.501,5.0067 L1.5,7.0247 C2.767,7.3357 3.677,8.4217 3.677,9.7507 C3.677,11.0927 2.751,12.2247 1.5,12.5537 L1.5,14.4927 C1.5,15.8747 2.643,16.9997 4.048,16.9997 L11.849,16.9997 L11.8496,15.5112 C11.8496,15.0962 12.1856,14.7612 12.5996,14.7612 C13.0136,14.7612 13.3496,15.0962 13.3496,15.5112 L13.349,16.9997 L17.452,16.9997 C18.857,16.9997 20,15.8747 20,14.4927 L20,12.5537 C18.749,12.2247 17.823,11.0927 17.823,9.7507 C17.823,8.4077 18.748,7.2767 20,6.9477 L19.999,5.0067 C19.999,3.6247 18.856,2.4997 17.451,2.4997 Z M12.5996,6.5042 C13.0136,6.5042 13.3496,6.8402 13.3496,7.2542 L13.3496,12.0752 C13.3496,12.4892 13.0136,12.8252 12.5996,12.8252 C12.1856,12.8252 11.8496,12.4892 11.8496,12.0752 L11.8496,7.2542 C11.8496,6.8402 12.1856,6.5042 12.5996,6.5042 Z";

/** Círculo con la palomita recortada; su trazo largo sale por arriba a la derecha */
const PALOMITA =
  "M12.7193 15.8427L12.5043 16.2237H11.6643L11.4113 15.8877C11.3963 15.8647 9.9093 13.6427 7.9873 12.4267L7.3523 12.0267L8.1543 10.7587L8.7873 11.1587C10.1723 12.0337 11.3223 13.3117 12.0003 14.1647C13.0653 12.5597 15.5593 9.21667 19.3843 6.50567C17.5973 4.24367 14.8363 2.78467 11.7373 2.78467C6.3613 2.78467 1.9873 7.15867 1.9873 12.5347C1.9873 17.9107 6.3613 22.2847 11.7373 22.2847C17.1133 22.2847 21.4873 17.9107 21.4873 12.5347C21.4873 10.7977 21.0253 9.16967 20.2263 7.75567C15.3933 11.2017 12.7483 15.7917 12.7193 15.8427Z";

/** El círculo de la palomita (para la X y para el relleno de adentro) */
const CENTRO = { x: 11.737, y: 12.535 };
const RADIO = 9.75;

export function IconoTicket({
  size = 18,
  color,
}: {
  size?: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Girado 90° sobre su centro: el ticket queda parado */}
      <G transform="rotate(90 11.75 12.75) translate(1, 3)">
        <Path d={TICKET} fill={color} />
      </G>
    </Svg>
  );
}

/**
 * La palomita en su círculo. Con `relleno`, lo recortado dentro del círculo se ve de ese color
 * (p. ej. blanco sobre el cabezal negro); lo que sale del círculo deja ver el fondo.
 */
export function IconoPalomita({
  size = 24,
  color,
  relleno,
}: {
  size?: number;
  color: string;
  relleno?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {relleno ? (
        <Circle cx={CENTRO.x} cy={CENTRO.y} r={RADIO - 1} fill={relleno} />
      ) : null}
      <Path d={PALOMITA} fill={color} fillRule="evenodd" clipRule="evenodd" />
    </Svg>
  );
}

/**
 * La X con el estilo de la palomita: el círculo con la X recortada, y su brazo de arriba a la
 * derecha sale del círculo como el trazo largo de la palomita.
 */
export function IconoTache({
  size = 24,
  color,
  relleno,
}: {
  size?: number;
  color: string;
  relleno?: string;
}) {
  // El id de la máscara, único por icono y sin los ":" de `useId` (no van en `url(#...)`)
  const id = `tache${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const brazo = 3.3;
  const salida = 8.2;
  const { x, y } = CENTRO;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Mask id={id} x="0" y="0" width="24" height="24">
        <Rect x="0" y="0" width="24" height="24" fill="#FFFFFF" />
        <Path
          d={`M${x - brazo} ${y - brazo} L${x + brazo} ${y + brazo} M${x - brazo} ${y + brazo} L${x + salida} ${y - salida}`}
          stroke="#000000"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Mask>
      {relleno ? <Circle cx={x} cy={y} r={RADIO - 1} fill={relleno} /> : null}
      <Circle cx={x} cy={y} r={RADIO} fill={color} mask={`url(#${id})`} />
    </Svg>
  );
}
