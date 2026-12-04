import { useRouter } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PublicContentScreen } from '@/components/conectamx/public-content-screen';
import { buildSearchExpression, getContentHref } from '@/lib/public-content';
import type { ResourceRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

export default function EducationScreen() {
  const router = useRouter();
  const loadPage = useCallback(async (search: string, from: number, to: number) => {
    let request = supabase.from('resources').select('*').eq('status', 'published');

    if (search) {
      request = request.or(buildSearchExpression(search, ['title', 'topic']));
    }

    return await request.order('created_at', { ascending: false }).range(from, to);
  }, []);

  const renderItem = (resource: ResourceRow) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver recurso educativo ${resource.title}, tema ${resource.topic || 'general'}`}
      onPress={() => router.push(getContentHref('resources', resource.id))}
      className="min-h-24 flex-row items-start gap-3 rounded-2xl border border-border bg-card p-4">
      <BookOpen size={20} color="#1B3B2E" />
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">{resource.title}</Text>
        <Text className="mt-1 text-sm text-muted-foreground">
          {resource.topic || 'Recurso educativo'}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <PublicContentScreen
      title="Educación"
      description="Explora cursos y recursos educativos disponibles."
      searchPlaceholder="Buscar por curso o tema"
      emptyMessage="Aún no hay cursos o recursos publicados para este tema."
      loadPage={loadPage}
      renderItem={renderItem}
      keyExtractor={(resource) => resource.id}
    />
  );
}
