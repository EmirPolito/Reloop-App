import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { BotonVolver, LADO_VOLVER } from "@/components/ui/BotonVolver";
import { Text } from "@/components/ui/Texto";

/** Barra superior con botón "Volver" y título centrado. */
export function BackHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { styles, isDark } = useAppTheme();
  return (
    <View style={[styles.backHeader, { paddingTop: insets.top }]}>
      <BotonVolver onPress={onBack} color={isDark ? "#FFFFFF" : "#23242C"} />
      <Text numberOfLines={1} style={styles.backTitle}>
        {title}
      </Text>
      <View style={{ width: LADO_VOLVER }} />
    </View>
  );
}
