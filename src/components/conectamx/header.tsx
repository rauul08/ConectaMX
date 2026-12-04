import { Link } from 'expo-router';
import type { Href } from 'expo-router';
import { Search, UserRound } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function ConectaHeader() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-row items-center justify-between border-b border-border bg-background px-5 pb-3"
      style={{ paddingTop: Math.max(insets.top, 8) }}>
      <Link href="/home" asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Ir al inicio de ConectaMX"
          className="min-h-11 justify-center">
          <Text className="text-xl font-bold text-primary">ConectaMX</Text>
        </Pressable>
      </Link>
      <View className="flex-row items-center gap-2">
        <Link href={'/search' as Href} asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Buscar vacantes, apoyos, cursos y negocios"
            className="h-11 w-11 items-center justify-center rounded-full bg-card">
            <Search size={20} color="#1B3B2E" />
          </Pressable>
        </Link>
        <Link href="/profile" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Abrir cuenta"
            className="h-11 w-11 items-center justify-center rounded-full bg-card">
            <UserRound size={20} color="#1B3B2E" />
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
