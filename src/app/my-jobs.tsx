import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/handyhub/screen-header';
import { showAlert } from '@/lib/alert';
import type { UserRole } from '@/lib/store';
import { getSession } from '@/lib/store';
import type { JobRequestRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

type RequestStatus = JobRequestRow['status'];

const requestTabs: { key: RequestStatus; label: string }[] = [
  { key: 'ongoing', label: 'En curso' },
  { key: 'requested', label: 'Solicitadas' },
  { key: 'completed', label: 'Completadas' },
];

const statusStyles: Record<RequestStatus, { pill: string; text: string; label: string }> = {
  ongoing: { pill: 'bg-primary/10', text: 'text-primary', label: 'En curso' },
  requested: { pill: 'bg-accent', text: 'text-accent-foreground', label: 'Solicitada' },
  completed: { pill: 'bg-muted', text: 'text-muted-foreground', label: 'Completada' },
};

export default function MyJobsScreen() {
  const [tab, setTab] = useState<RequestStatus>('requested');
  const [role, setRole] = useState<UserRole>('client');
  const [items, setItems] = useState<JobRequestRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) {
      console.error('Could not load current user:', userError);
      showAlert('No se pudo consultar la cuenta', 'Inténtalo de nuevo más tarde.');
      setLoaded(true);
      return;
    }
    if (!userData.user) {
      setItems([]);
      setLoaded(true);
      return;
    }

    const { data, error } = await supabase
      .from('job_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Could not load job requests:', error);
      showAlert('No se pudieron cargar las solicitudes', 'Inténtalo de nuevo más tarde.');
      setLoaded(true);
      return;
    }
    setItems(data ?? []);
    setLoaded(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    getSession().then((session) => setRole(session?.role ?? 'client'));
  }, []);

  const visibleItems = items.filter((item) => item.status === tab);

  const acceptRequest = async (id: string, service: string) => {
    const { error } = await supabase.rpc('accept_job_request', { p_request_id: id });
    if (error) {
      console.error('Could not accept job request:', error);
      showAlert('No se pudo aceptar la solicitud', 'La solicitud podría haber cambiado. Inténtalo de nuevo.');
      return;
    }
    showAlert('Solicitud aceptada', `${service} pasó a En curso.`);
    void load();
  };

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Mis solicitudes" back="/home" />
      {!loaded ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator accessibilityLabel="Cargando solicitudes" color="#1B3B2E" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-5 py-5" contentContainerStyle={{ paddingBottom: 24 }}>
          <View className="flex-row gap-2 rounded-xl bg-card p-1">
            {requestTabs.map((requestTab) => (
              <Pressable
                key={requestTab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === requestTab.key }}
                accessibilityLabel={requestTab.label}
                onPress={() => setTab(requestTab.key)}
                className={cn(
                  'min-h-11 flex-1 justify-center rounded-lg py-2',
                  tab === requestTab.key && 'bg-primary',
                )}>
                <Text
                  className={cn(
                    'text-center text-xs font-medium',
                    tab === requestTab.key
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground',
                  )}>
                  {requestTab.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-5 gap-3">
            {visibleItems.map((request) => {
              const style = statusStyles[request.status];
              return (
                <View key={request.id} className="rounded-2xl bg-card p-4">
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-foreground">
                        {request.category}
                      </Text>
                      <Text className="mt-1 text-xs text-muted-foreground">
                        {request.description || 'Sin descripción'}
                      </Text>
                      <Text className="mt-1 text-xs text-muted-foreground">
                        {[request.preferred_date || 'Fecha flexible', request.preferred_time]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                    <View className={cn('rounded-full px-2.5 py-1', style.pill)}>
                      <Text className={cn('text-[10px] font-semibold', style.text)}>
                        {style.label}
                      </Text>
                    </View>
                  </View>
                  {role === 'worker' && request.status === 'requested' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Aceptar solicitud de ${request.category}`}
                      onPress={() => acceptRequest(request.id, request.category)}
                      className="mt-3 min-h-11 self-start justify-center rounded-lg bg-primary px-4">
                      <Text className="text-xs font-semibold text-primary-foreground">
                        Aceptar solicitud
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            {visibleItems.length === 0 ? (
              <Text className="pt-10 text-center text-sm text-muted-foreground">
                Todavía no hay solicitudes en esta sección.
              </Text>
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
