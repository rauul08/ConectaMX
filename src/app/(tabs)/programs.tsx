import { useRouter } from 'expo-router';
import { Landmark } from 'lucide-react-native';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PublicContentScreen } from '@/components/conectamx/public-content-screen';
import { buildSearchExpression, formatPublicDate, getContentHref } from '@/lib/public-content';
import type { ProgramRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

export default function ProgramsScreen() {
  const router = useRouter();
  const loadPage = useCallback(async (search: string, from: number, to: number) => {
    let request = supabase
      .from('programs')
      .select('*')
      .eq('status', 'published')
      .gte('expiration_date', new Date().toISOString().slice(0, 10));

    if (search) {
      request = request.or(buildSearchExpression(search, ['name', 'agency', 'requirements']));
    }

    return await request.order('created_at', { ascending: false }).range(from, to);
  }, []);

  const renderItem = (program: ProgramRow) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver apoyo ${program.name} de ${program.agency}`}
      onPress={() => router.push(getContentHref('programs', program.id))}
      className="min-h-24 rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-start gap-3">
        <Landmark size={20} color="#1B3B2E" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">{program.name}</Text>
          <Text className="mt-1 text-sm text-muted-foreground">{program.agency}</Text>
          <Text className="mt-3 text-xs text-muted-foreground">
            Vigente hasta el {formatPublicDate(program.expiration_date)}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <PublicContentScreen
      title="Apoyos"
      description="Consulta programas y apoyos con información de su dependencia."
      searchPlaceholder="Buscar apoyo, dependencia o requisito"
      emptyMessage="Aún no hay apoyos publicados que coincidan con tu búsqueda."
      notice="La información de los programas se comparte como orientación. ConectaMX no garantiza la obtención de un apoyo."
      loadPage={loadPage}
      renderItem={renderItem}
      keyExtractor={(program) => program.id}
    />
  );
}
