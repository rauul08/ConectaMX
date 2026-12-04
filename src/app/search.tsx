import { useLocalSearchParams, useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ConectaHeader } from '@/components/conectamx/header';
import { buildSearchExpression, getContentHref } from '@/lib/public-content';
import type { ContentItemType } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

type SearchResult = {
  id: string;
  type: ContentItemType;
  title: string;
  subtitle: string;
};

const resultGroups: { type: ContentItemType; title: string }[] = [
  { type: 'jobs', title: 'Empleo' },
  { type: 'programs', title: 'Apoyos' },
  { type: 'resources', title: 'Educación' },
  { type: 'businesses', title: 'Negocios' },
];

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(params.q ?? ''), 0);
    return () => clearTimeout(timer);
  }, [params.q]);

  useEffect(() => {
    const search = query.trim();
    let active = true;
    if (!search) return () => {
      active = false;
    };

    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMessage('');
      const today = new Date().toISOString().slice(0, 10);
      try {
        const [jobs, programs, resources, businesses] = await Promise.all([
          supabase
            .from('jobs')
            .select('id, title, company, municipality')
            .eq('status', 'published')
            .gte('expiration_date', today)
            .or(buildSearchExpression(search, ['title', 'company', 'municipality']))
            .order('created_at', { ascending: false })
            .limit(5),
          supabase
            .from('programs')
            .select('id, name, agency')
            .eq('status', 'published')
            .gte('expiration_date', today)
            .or(buildSearchExpression(search, ['name', 'agency', 'requirements']))
            .order('created_at', { ascending: false })
            .limit(5),
          supabase
            .from('resources')
            .select('id, title, topic')
            .eq('status', 'published')
            .or(buildSearchExpression(search, ['title', 'topic']))
            .order('created_at', { ascending: false })
            .limit(5),
          supabase
            .from('businesses')
            .select('id, name, category, municipality')
            .eq('status', 'published')
            .or(buildSearchExpression(search, ['name', 'category', 'municipality']))
            .order('created_at', { ascending: false })
            .limit(5),
        ]);

        if (!active) return;
        const failedResult = [jobs, programs, resources, businesses].find((result) => result.error);
        if (failedResult?.error) {
          console.error('Could not search public content:', failedResult.error);
          setErrorMessage('No se pudo completar la búsqueda. Revisa tu conexión e inténtalo de nuevo.');
          setResults([]);
        } else {
          setResults([
            ...(jobs.data ?? []).map((item) => ({
              id: item.id,
              type: 'jobs' as const,
              title: item.title,
              subtitle: `${item.company} · ${item.municipality}`,
            })),
            ...(programs.data ?? []).map((item) => ({
              id: item.id,
              type: 'programs' as const,
              title: item.name,
              subtitle: item.agency,
            })),
            ...(resources.data ?? []).map((item) => ({
              id: item.id,
              type: 'resources' as const,
              title: item.title,
              subtitle: item.topic || 'Recurso educativo',
            })),
            ...(businesses.data ?? []).map((item) => ({
              id: item.id,
              type: 'businesses' as const,
              title: item.name,
              subtitle: `${item.category} · ${item.municipality}`,
            })),
          ]);
        }
      } catch (error) {
        if (!active) return;
        console.error('Could not search public content:', error);
        setErrorMessage('No se pudo completar la búsqueda. Revisa tu conexión e inténtalo de nuevo.');
        setResults([]);
      } finally {
        if (active) {
          setSearched(true);
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, retryCount]);

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <View className="px-5 pt-5">
        <Text className="text-2xl font-bold text-foreground">Buscar</Text>
        <View className="mt-4 min-h-12 flex-row items-center gap-2 rounded-xl border border-border bg-card px-4">
          <Search size={18} color="#5F6B62" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="¿Qué estás buscando?"
            placeholderTextColor="#5F6B62"
            accessibilityLabel="Buscar en todo ConectaMX"
            returnKeyType="search"
            className="min-h-12 flex-1 text-sm text-foreground"
          />
        </View>
      </View>

      <ScrollView className="mt-5 flex-1" contentContainerStyle={{ padding: 20, paddingTop: 0 }}>
        {!query.trim() ? (
          <Text className="py-10 text-center text-sm text-muted-foreground">
            Escribe una palabra para buscar vacantes, apoyos, cursos y negocios.
          </Text>
        ) : loading ? (
          <View className="items-center gap-3 py-12">
            <ActivityIndicator accessibilityLabel="Buscando publicaciones" color="#1B3B2E" size="large" />
            <Text className="text-sm text-muted-foreground">Buscando publicaciones…</Text>
          </View>
        ) : errorMessage ? (
          <View className="items-center gap-3 rounded-2xl bg-card p-5">
            <Text accessibilityRole="alert" className="text-center text-sm text-foreground">
              {errorMessage}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetryCount((count) => count + 1)}
              className="min-h-11 justify-center rounded-xl bg-primary px-5">
              <Text className="font-semibold text-primary-foreground">Volver a intentar</Text>
            </Pressable>
          </View>
        ) : !searched ? (
          <Text className="py-10 text-center text-sm text-muted-foreground">
            Escribe una palabra para buscar vacantes, apoyos, cursos y negocios.
          </Text>
        ) : results.length === 0 ? (
          <Text className="rounded-2xl bg-card px-5 py-8 text-center text-sm leading-5 text-muted-foreground">
            No encontramos publicaciones que coincidan. Prueba con otra palabra.
          </Text>
        ) : (
          <View className="gap-5">
            {resultGroups.map((group) => {
              const groupResults = results.filter((item) => item.type === group.type);
              if (!groupResults.length) return null;
              return (
                <View key={group.type} className="gap-2">
                  <Text className="text-base font-semibold text-foreground">{group.title}</Text>
                  {groupResults.map((item) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Ver ${item.title}. ${item.subtitle}`}
                      onPress={() => router.push(getContentHref(item.type, item.id))}
                      className="min-h-16 justify-center rounded-xl border border-border bg-card p-4">
                      <Text className="font-semibold text-foreground">{item.title}</Text>
                      <Text className="mt-1 text-sm text-muted-foreground">{item.subtitle}</Text>
                    </Pressable>
                  ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
