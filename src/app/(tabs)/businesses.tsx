import { useRouter } from 'expo-router';
import { MapPin, Store } from 'lucide-react-native';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PublicContentScreen } from '@/components/conectamx/public-content-screen';
import { buildSearchExpression, getContentHref } from '@/lib/public-content';
import type { BusinessRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

export default function BusinessesScreen() {
  const router = useRouter();
  const loadPage = useCallback(async (search: string, from: number, to: number) => {
    let request = supabase.from('businesses').select('*').eq('status', 'published');

    if (search) {
      request = request.or(buildSearchExpression(search, ['name', 'category', 'municipality']));
    }

    return await request.order('created_at', { ascending: false }).range(from, to);
  }, []);

  const renderItem = (business: BusinessRow) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver negocio ${business.name}, giro ${business.category}, ${business.municipality}`}
      onPress={() => router.push(getContentHref('businesses', business.id))}
      className="min-h-24 flex-row items-start gap-3 rounded-2xl border border-border bg-card p-4">
      <Store size={20} color="#1B3B2E" />
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">{business.name}</Text>
        <Text className="mt-1 text-sm text-muted-foreground">{business.category}</Text>
        <View className="mt-3 flex-row items-center gap-1">
          <MapPin size={15} color="#5F6B62" />
          <Text className="text-xs text-muted-foreground">{business.municipality}</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <PublicContentScreen
      title="Negocios"
      description="Encuentra negocios locales aprobados en tu municipio."
      searchPlaceholder="Buscar por negocio, municipio o giro"
      emptyMessage="Aún no hay negocios aprobados que coincidan con tu búsqueda."
      loadPage={loadPage}
      renderItem={renderItem}
      keyExtractor={(business) => business.id}
    />
  );
}
