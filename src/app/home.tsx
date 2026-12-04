import { Link, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { BookOpen, BriefcaseBusiness, HandCoins, MapPin, Search, Store } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ConectaHeader } from '@/components/conectamx/header';
import { formatPublicDate, getContentHref } from '@/lib/public-content';
import type { ContentItemType } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

type RecentItem = {
  id: string;
  type: ContentItemType;
  title: string;
  description: string;
  createdAt: string;
};

type HomeCategory = {
  label: string;
  href: Href;
  icon: LucideIcon;
};

const homeCategories: HomeCategory[] = [
  { label: 'Empleo', href: '/jobs', icon: BriefcaseBusiness },
  { label: 'Apoyos', href: '/programs' as Href, icon: HandCoins },
  { label: 'Educación', href: '/education' as Href, icon: BookOpen },
  { label: 'Negocios', href: '/businesses' as Href, icon: Store },
];

export default function HomeScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadRecentItems = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [jobs, programs, resources, businesses] = await Promise.all([
        supabase
          .from('jobs')
          .select('id, title, company, municipality, created_at')
          .eq('status', 'published')
          .gte('expiration_date', today)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('programs')
          .select('id, name, agency, created_at')
          .eq('status', 'published')
          .gte('expiration_date', today)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('resources')
          .select('id, title, topic, created_at')
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('businesses')
          .select('id, name, category, municipality, created_at')
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      const failedResult = [jobs, programs, resources, businesses].find((result) => result.error);
      if (failedResult?.error) {
        console.error('Could not load recent public content:', failedResult.error);
        setErrorMessage('No se pudieron cargar las publicaciones recientes. Inténtalo de nuevo.');
        return;
      }

      const results: RecentItem[] = [
        ...(jobs.data ?? []).map((item) => ({
          id: item.id,
          type: 'jobs' as const,
          title: item.title,
          description: `${item.company} · ${item.municipality}`,
          createdAt: item.created_at,
        })),
        ...(programs.data ?? []).map((item) => ({
          id: item.id,
          type: 'programs' as const,
          title: item.name,
          description: item.agency,
          createdAt: item.created_at,
        })),
        ...(resources.data ?? []).map((item) => ({
          id: item.id,
          type: 'resources' as const,
          title: item.title,
          description: item.topic || 'Recurso educativo',
          createdAt: item.created_at,
        })),
        ...(businesses.data ?? []).map((item) => ({
          id: item.id,
          type: 'businesses' as const,
          title: item.name,
          description: `${item.category} · ${item.municipality}`,
          createdAt: item.created_at,
        })),
      ];

      setRecentItems(
        results
          .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
          .slice(0, 8),
      );
    } catch (error) {
      console.error('Could not load recent public content:', error);
      setErrorMessage('No se pudieron cargar las publicaciones recientes. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadRecentItems(), 0);
    return () => clearTimeout(timer);
  }, [loadRecentItems]);

  const submitSearch = () => {
    const value = search.trim();
    router.push(value ? (`/search?q=${encodeURIComponent(value)}` as Href) : ('/search' as Href));
  };

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-5 pt-6">
          <Text className="text-3xl font-bold text-foreground">Encuentra oportunidades cerca de ti</Text>
          <Text className="mt-2 text-sm leading-5 text-muted-foreground">
            Consulta empleo, apoyos, educación y negocios locales. No necesitas una cuenta.
          </Text>
          <View className="mt-5 min-h-14 flex-row items-center gap-2 rounded-2xl border border-border bg-card px-4">
            <Search size={19} color="#475569" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={submitSearch}
              placeholder="¿Qué estás buscando?"
              placeholderTextColor="#475569"
              accessibilityLabel="Buscar empleo, apoyos, cursos o negocios"
              returnKeyType="search"
              className="min-h-14 flex-1 text-sm text-foreground"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Iniciar búsqueda"
              onPress={submitSearch}
              className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <Search size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <View className="mt-7 px-5">
          <Text className="text-lg font-semibold text-foreground">Explora por categoría</Text>
          <View className="mt-3 flex-row flex-wrap gap-3">
            {homeCategories.map(({ label, href, icon: Icon }) => (
              <Link key={label} href={href} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Consultar ${label}`}
                  className="min-h-24 w-[47%] flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-card p-4">
                  <Icon size={25} color="#0F5C4C" />
                  <Text className="text-sm font-semibold text-foreground">{label}</Text>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>

        <View className="mt-7 px-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-lg font-semibold text-foreground">Publicaciones recientes</Text>
              <Text className="mt-1 text-sm text-muted-foreground">
                Contenido publicado y vigente.
              </Text>
            </View>
            <MapPin size={19} color="#475569" />
          </View>

          {loading ? (
            <View className="items-center gap-3 py-10">
              <ActivityIndicator accessibilityLabel="Cargando publicaciones recientes" color="#0F5C4C" />
              <Text className="text-sm text-muted-foreground">Cargando publicaciones…</Text>
            </View>
          ) : errorMessage ? (
            <View className="mt-4 items-center gap-3 rounded-2xl bg-card p-5">
              <Text accessibilityRole="alert" className="text-center text-sm text-foreground">
                {errorMessage}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver a cargar publicaciones recientes"
                onPress={() => void loadRecentItems()}
                className="min-h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="font-semibold text-primary-foreground">Volver a intentar</Text>
              </Pressable>
            </View>
          ) : recentItems.length === 0 ? (
            <Text className="mt-4 rounded-2xl bg-card px-5 py-7 text-center text-sm leading-5 text-muted-foreground">
              Todavía no hay publicaciones disponibles. Vuelve pronto para consultar nuevas oportunidades.
            </Text>
          ) : (
            <View className="mt-4 gap-3">
              {recentItems.map((item) => (
                <Pressable
                  key={`${item.type}-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver publicación ${item.title}. ${item.description}`}
                  onPress={() => router.push(getContentHref(item.type, item.id))}
                  className="min-h-20 rounded-2xl border border-border bg-card p-4">
                  <Text className="text-base font-semibold text-foreground">{item.title}</Text>
                  <Text className="mt-1 text-sm text-muted-foreground">{item.description}</Text>
                  <Text className="mt-2 text-xs text-muted-foreground">
                    Publicado el {formatPublicDate(item.createdAt.slice(0, 10))}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
