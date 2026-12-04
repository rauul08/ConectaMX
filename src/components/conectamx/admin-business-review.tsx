import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { getContentStatusLabel } from '@/lib/public-content';
import type { BusinessRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

export function AdminBusinessReview() {
  const [businesses, setBusinesses] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Could not load businesses for review:', error);
      setErrorMessage('No se pudieron cargar los negocios pendientes.');
    } else {
      setBusinesses(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadBusinesses(), 0);
    return () => clearTimeout(timer);
  }, [loadBusinesses]);

  const reviewBusiness = async (businessId: string, status: 'published' | 'rejected') => {
    setBusyId(businessId);
    const { error } = await supabase
      .from('businesses')
      .update({ status })
      .eq('id', businessId);
    setBusyId('');
    if (error) {
      console.error('Could not update business review status:', error);
      setErrorMessage('No se pudo actualizar el estado del negocio.');
      return;
    }
    await loadBusinesses();
  };

  return (
    <View className="gap-3">
      <Text className="text-sm leading-5 text-muted-foreground">
        Al aprobar, el negocio aparecerá en el directorio. Si su dueño lo edita, volverá a revisión.
      </Text>
      {loading ? (
        <ActivityIndicator accessibilityLabel="Cargando negocios pendientes" color="#1B3B2E" className="mt-5" />
      ) : errorMessage ? (
        <View className="rounded-xl bg-card p-4">
          <Text accessibilityRole="alert" className="text-sm text-foreground">{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadBusinesses()}
            className="mt-3 min-h-11 items-center justify-center rounded-xl border border-primary px-4">
            <Text className="font-semibold text-primary">Volver a intentar</Text>
          </Pressable>
        </View>
      ) : businesses.length === 0 ? (
        <Text className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
          No hay negocios pendientes de revisión.
        </Text>
      ) : (
        businesses.map((business) => (
          <View key={business.id} className="rounded-2xl border border-border bg-card p-4">
            <Text className="text-base font-semibold text-foreground">{business.name}</Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {business.category} · {business.municipality}
            </Text>
            <Text className="mt-2 text-sm text-foreground">Contacto: {business.contact}</Text>
            <Text className="mt-1 text-xs text-primary">
              Estado: {getContentStatusLabel(business.status)}
            </Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Aprobar y publicar ${business.name}`}
                disabled={busyId === business.id}
                onPress={() => void reviewBusiness(business.id, 'published')}
                className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 disabled:opacity-50">
                {busyId === business.id ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-semibold text-primary-foreground">Aprobar</Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Rechazar ${business.name}`}
                disabled={busyId === business.id}
                onPress={() => void reviewBusiness(business.id, 'rejected')}
                className="min-h-11 flex-1 items-center justify-center rounded-xl border border-destructive px-3 disabled:opacity-50">
                <Text className="font-semibold text-destructive">Rechazar</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
