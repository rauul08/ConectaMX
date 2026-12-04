import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Search } from 'lucide-react-native';

import { ConectaHeader } from '@/components/conectamx/header';
import { publicPageSize } from '@/lib/public-content';

export type PublicPageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

type PublicContentScreenProps<T> = {
  title: string;
  description: string;
  searchPlaceholder: string;
  emptyMessage: string;
  notice?: string;
  loadPage: (
    search: string,
    from: number,
    to: number,
  ) => Promise<PublicPageResult<T>>;
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T) => string;
};

export function PublicContentScreen<T>({
  title,
  description,
  searchPlaceholder,
  emptyMessage,
  notice,
  loadPage,
  renderItem,
  keyExtractor,
}: PublicContentScreenProps<T>) {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    let active = true;
    const currentRequestId = ++requestId.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMessage('');
      setItems([]);
      setHasMore(false);

      try {
        const result = await loadPage(search.trim(), 0, publicPageSize - 1);
        if (!active || currentRequestId !== requestId.current) return;
        if (result.error) {
          console.error(`Could not load ${title.toLowerCase()}:`, result.error);
          setErrorMessage('No se pudo cargar el contenido. Revisa tu conexión e inténtalo de nuevo.');
          return;
        }

        const page = result.data ?? [];
        setItems(page);
        setHasMore(page.length === publicPageSize);
      } catch (error) {
        if (!active || currentRequestId !== requestId.current) return;
        console.error(`Could not load ${title.toLowerCase()}:`, error);
        setErrorMessage('No se pudo cargar el contenido. Revisa tu conexión e inténtalo de nuevo.');
      } finally {
        if (active && currentRequestId === requestId.current) setLoading(false);
      }
    }, search.trim() ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadPage, retryCount, search, title]);

  const loadMore = async () => {
    if (loading || loadingMore || !hasMore) return;
    const activeRequestId = requestId.current;
    setLoadingMore(true);
    setErrorMessage('');

    try {
      const result = await loadPage(
        search.trim(),
        items.length,
        items.length + publicPageSize - 1,
      );
      if (activeRequestId !== requestId.current) return;
      if (result.error) {
        console.error(`Could not load more ${title.toLowerCase()}:`, result.error);
        setErrorMessage('No se pudieron cargar más resultados. Inténtalo de nuevo.');
        return;
      }
      const page = result.data ?? [];
      setItems((current) => [...current, ...page]);
      setHasMore(page.length === publicPageSize);
    } catch (error) {
      if (activeRequestId !== requestId.current) return;
      console.error(`Could not load more ${title.toLowerCase()}:`, error);
      setErrorMessage('No se pudieron cargar más resultados. Inténtalo de nuevo.');
    } finally {
      if (activeRequestId === requestId.current) setLoadingMore(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 28 }}>
        <View className="px-5 pt-5">
          <Text className="text-2xl font-bold text-foreground">{title}</Text>
          <Text className="mt-1 text-sm text-muted-foreground">{description}</Text>

          {notice ? (
            <View
              accessible
              accessibilityLabel={notice}
              className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
              <Text className="text-sm leading-5 text-foreground">{notice}</Text>
            </View>
          ) : null}

          <View className="mt-4 min-h-12 flex-row items-center gap-2 rounded-xl border border-border bg-card px-4">
            <Search size={18} color="#5F6B62" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={searchPlaceholder}
              placeholderTextColor="#5F6B62"
              accessibilityLabel={searchPlaceholder}
              returnKeyType="search"
              className="min-h-12 flex-1 text-sm text-foreground"
            />
          </View>
        </View>

        <View className="mt-5 gap-3 px-5">
          {loading ? (
            <View className="items-center gap-3 py-12">
              <ActivityIndicator
                accessibilityLabel={`Cargando ${title.toLowerCase()}`}
                color="#1B3B2E"
                size="large"
              />
              <Text className="text-sm text-muted-foreground">Cargando información…</Text>
            </View>
          ) : items.length === 0 && errorMessage ? (
            <View className="items-center gap-3 rounded-2xl bg-card p-5">
              <Text accessibilityRole="alert" className="text-center text-sm text-foreground">
                {errorMessage}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver a intentar cargar la información"
                onPress={() => setRetryCount((count) => count + 1)}
                className="min-h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="font-semibold text-primary-foreground">Volver a intentar</Text>
              </Pressable>
            </View>
          ) : items.length === 0 ? (
            <Text className="rounded-2xl bg-card px-5 py-8 text-center text-sm leading-5 text-muted-foreground">
              {emptyMessage}
            </Text>
          ) : (
            <>
              {errorMessage ? (
                <View className="gap-2 rounded-xl bg-card p-3">
                  <Text accessibilityRole="alert" className="text-sm text-foreground">
                    {errorMessage}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void loadMore()}
                    className="min-h-11 justify-center rounded-lg border border-primary px-4">
                    <Text className="text-center font-semibold text-primary">
                      Volver a cargar más resultados
                    </Text>
                  </Pressable>
                </View>
              ) : null}
              {items.map((item) => (
                <View key={keyExtractor(item)}>{renderItem(item)}</View>
              ))}
              {hasMore ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Cargar más resultados de ${title.toLowerCase()}`}
                  disabled={loadingMore}
                  onPress={loadMore}
                  className="min-h-12 items-center justify-center rounded-xl border border-primary px-4">
                  {loadingMore ? (
                    <ActivityIndicator accessibilityLabel="Cargando más resultados" color="#1B3B2E" />
                  ) : (
                    <Text className="font-semibold text-primary">Ver más resultados</Text>
                  )}
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
