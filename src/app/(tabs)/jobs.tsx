import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PublicContentScreen } from '@/components/conectamx/public-content-screen';
import { buildSearchExpression, formatPublicDate, getContentHref } from '@/lib/public-content';
import type { JobRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

export default function JobsScreen() {
  const router = useRouter();
  const loadPage = useCallback(async (search: string, from: number, to: number) => {
    let request = supabase
      .from('jobs')
      .select('*')
      .eq('status', 'published')
      .gte('expiration_date', new Date().toISOString().slice(0, 10));

    if (search) {
      request = request.or(buildSearchExpression(search, ['title', 'company', 'municipality']));
    }

    return await request.order('created_at', { ascending: false }).range(from, to);
  }, []);

  const renderItem = (job: JobRow) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver vacante ${job.title} en ${job.company}, ${job.municipality}`}
      onPress={() => router.push(getContentHref('jobs', job.id))}
      className="min-h-24 rounded-2xl border border-border bg-card p-4">
      <Text className="text-base font-semibold text-foreground">{job.title}</Text>
      <Text className="mt-1 text-sm text-muted-foreground">{job.company}</Text>
      <View className="mt-3 flex-row items-center gap-1">
        <MapPin size={15} color="#5F6B62" />
        <Text className="text-xs text-muted-foreground">{job.municipality}</Text>
      </View>
      <Text className="mt-3 text-xs leading-5 text-muted-foreground">
        Fuente: {job.source}
      </Text>
      <Text className="text-xs text-muted-foreground">
        Vigente hasta el {formatPublicDate(job.expiration_date)}
      </Text>
    </Pressable>
  );

  return (
    <PublicContentScreen
      title="Empleo"
      description="Encuentra vacantes publicadas en tu comunidad."
      searchPlaceholder="Buscar por puesto, empresa o municipio"
      emptyMessage="Aún no hay vacantes publicadas que coincidan con tu búsqueda."
      notice="ConectaMX comparte información de vacantes, pero no garantiza la obtención de empleo."
      loadPage={loadPage}
      renderItem={renderItem}
      keyExtractor={(job) => job.id}
    />
  );
}
