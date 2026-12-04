import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { AdminBusinessReview } from '@/components/conectamx/admin-business-review';
import { AdminContentManager } from '@/components/conectamx/admin-content-manager';
import { AdminReportReview } from '@/components/conectamx/admin-report-review';
import { ConectaHeader } from '@/components/conectamx/header';
import { useAuthUser } from '@/hooks/use-auth-user';
import { supabase } from '@/lib/supabase';

type AdminSection = 'businesses' | 'content' | 'reports';
type AdminAccess = 'checking' | 'allowed' | 'denied' | 'error';

const adminSections: { value: AdminSection; label: string }[] = [
  { value: 'businesses', label: 'Negocios' },
  { value: 'content', label: 'Contenido' },
  { value: 'reports', label: 'Reportes' },
];

export default function AdminScreen() {
  const { user, loading: authLoading, error: authError } = useAuthUser();
  const [access, setAccess] = useState<AdminAccess>('checking');
  const [section, setSection] = useState<AdminSection>('businesses');

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const timer = setTimeout(async () => {
      if (!user) {
        setAccess(authError ? 'error' : 'denied');
        return;
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        console.error('Could not verify admin access:', error);
        setAccess('error');
      } else {
        setAccess(data?.role === 'admin' ? 'allowed' : 'denied');
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [authError, authLoading, user]);

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      {access === 'checking' || authLoading ? (
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator accessibilityLabel="Verificando acceso de administración" color="#0F5C4C" />
          <Text className="text-sm text-muted-foreground">Verificando permisos…</Text>
        </View>
      ) : access !== 'allowed' ? (
        <View className="flex-1 justify-center px-6">
          <Text className="text-center text-2xl font-bold text-foreground">Acceso denegado</Text>
          <Text accessibilityRole="alert" className="mt-3 text-center text-sm leading-5 text-muted-foreground">
            {access === 'error'
              ? 'No se pudieron verificar tus permisos. Inténtalo más tarde.'
              : 'Esta sección está disponible únicamente para cuentas administradoras.'}
          </Text>
          {!user ? (
            <Link href="/login" asChild>
              <Pressable className="mt-5 min-h-12 items-center justify-center rounded-xl bg-primary px-4">
                <Text className="font-semibold text-primary-foreground">Iniciar sesión</Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
          <Text className="text-2xl font-bold text-foreground">Panel de administración</Text>
          <Text className="mt-1 text-sm leading-5 text-muted-foreground">
            Modera negocios, publica información y revisa reportes de la comunidad.
          </Text>

          <View className="mt-5 flex-row gap-2">
            {adminSections.map((item) => (
              <Pressable
                key={item.value}
                accessibilityRole="tab"
                accessibilityState={{ selected: section === item.value }}
                onPress={() => setSection(item.value)}
                className={`min-h-11 flex-1 items-center justify-center rounded-xl px-2 ${
                  section === item.value ? 'bg-primary' : 'bg-card'
                }`}>
                <Text
                  className={`text-xs font-semibold ${
                    section === item.value ? 'text-primary-foreground' : 'text-foreground'
                  }`}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-5">
            {section === 'businesses' ? <AdminBusinessReview /> : null}
            {section === 'content' ? <AdminContentManager /> : null}
            {section === 'reports' ? <AdminReportReview /> : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
