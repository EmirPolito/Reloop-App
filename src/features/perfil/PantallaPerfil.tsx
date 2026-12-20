import { StyleSheet, View } from "react-native";
import { useSeguidores } from "./hooks/useSeguidores";
import { useSiguiendo } from "./hooks/useSiguiendo";
import { useProfile } from "./logica/ProveedorPerfil";

import { useUserProducts } from "@/features/marketplace/hooks/usePublicacionesDeUsuario";
import { averageRatingLabel } from "@/features/marketplace/logica/reglasPublicacion";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";

import { TarjetaPremium } from "@/features/premium/components/TarjetaPremium";
import { useIsPremium } from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { AjustesPerfil } from "./5-ajustes";
import { VistaPerfil } from "./VistaPerfil";

/**
 * Perfil propio: portada que colapsa en header, avatar, nombre con la insignia Premium,
 * @username y publicaciones. Debajo de las publicaciones: el banner de ReLoop Premium y,
 * después, General (con Editar perfil), Legal y Cerrar sesión.
 */
export function PantallaPerfil() {
  const { isDark } = useAppTheme();
  const { profile } = useProfile();
  const { uid } = useSessionUser();
  const { products: mine, status: mineStatus } = useUserProducts(uid);
  const { followersCount, followerIds } = useSeguidores(uid);
  const followingIds = useSiguiendo(uid);
  const { openProduct, openPremium, openFollows } = useNavegacion();
  const premium = useIsPremium(uid);

  return (
    <VistaPerfil
      profile={profile}
      isDark={isDark}
      placeholder="icono"
      premium={premium}
      stats={{
        publicaciones: mine.length,
        seguidores: followersCount,
        seguidoresIds: followerIds,
        seguidosIds: followingIds,
        reputacion: averageRatingLabel(mine),
      }}
      onSeguidores={() => openFollows(uid)}
      publicaciones={{
        items: mine,
        status: mineStatus,
        isOwn: true,
        onOpen: openProduct,
      }}
      pie={
        <>
          <View style={styles.premium}>
            <TarjetaPremium
              activa={premium}
              isDark={isDark}
              onPress={openPremium}
            />
          </View>
          <AjustesPerfil isDark={isDark} />
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  // Mismo margen lateral que las tarjetas de General y Legal, y la separación entre tarjetas
  // Más separado de las publicaciones
  premium: { paddingHorizontal: 15, marginTop: 108 },
});
