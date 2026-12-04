import { Link } from 'expo-router';
import { CheckCircle2, Circle, Plus, Store } from 'lucide-react-native';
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
import { ContentStatusBadge } from '@/components/conectamx/status-badge';
import { useAuthUser } from '@/hooks/use-auth-user';
import { showAlert } from '@/lib/alert';
import { getMexicanPhoneNumber } from '@/lib/public-content';
import type { BusinessRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

type BusinessForm = {
  name: string;
  category: string;
  municipality: string;
  contact: string;
};

const emptyForm: BusinessForm = {
  name: '',
  category: '',
  municipality: '',
  contact: '',
};

export default function MyBusinessesScreen() {
  const { user, loading: authLoading } = useAuthUser();
  const [businesses, setBusinesses] = useState<BusinessRow[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BusinessForm>(emptyForm);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadBusinesses = useCallback(async () => {
    if (!user) {
      setBusinesses([]);
      setLoadingBusinesses(false);
      return;
    }

    setLoadingBusinesses(true);
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setBusinesses((data ?? []) as BusinessRow[]);
    } catch (error) {
      console.error('Could not load owned businesses:', error);
      setLoadError('No se pudieron cargar tus negocios. Inténtalo de nuevo.');
    } finally {
      setLoadingBusinesses(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => void loadBusinesses(), 0);
    return () => clearTimeout(timer);
  }, [loadBusinesses]);

  const startNewBusiness = () => {
    setEditingId(null);
    setForm(emptyForm);
    setConsentAccepted(false);
    setFormVisible(true);
  };

  const startEditing = (business: BusinessRow) => {
    setEditingId(business.id);
    setForm({
      name: business.name,
      category: business.category,
      municipality: business.municipality,
      contact: business.contact,
    });
    setConsentAccepted(false);
    setFormVisible(true);
  };

  const saveBusiness = async () => {
    if (!user) return;
    if (
      !form.name.trim() ||
      !form.category.trim() ||
      !form.municipality.trim() ||
      !form.contact.trim()
    ) {
      showAlert('Faltan datos', 'Completa el nombre, giro, municipio y teléfono de contacto.');
      return;
    }
    if (!getMexicanPhoneNumber(form.contact)) {
      showAlert('Revisa el teléfono', 'Escribe un número mexicano de 10 dígitos, con o sin +52.');
      return;
    }
    if (!consentAccepted) {
      showAlert('Confirma el aviso', 'Debes aceptar el aviso antes de enviar el negocio.');
      return;
    }

    setSaving(true);
    const businessData = {
      name: form.name.trim(),
      category: form.category.trim(),
      municipality: form.municipality.trim(),
      contact: form.contact.trim(),
      status: 'pending' as const,
      privacy_consent_at: new Date().toISOString(),
    };
    let saveError: unknown = null;
    try {
      const result = editingId
        ? await supabase
            .from('businesses')
            .update(businessData)
            .eq('id', editingId)
            .eq('owner_id', user.id)
            .select('*')
            .single()
        : await supabase
            .from('businesses')
            .insert({ ...businessData, owner_id: user.id })
            .select('*')
            .single();
      saveError = result.error;
    } catch (error) {
      saveError = error;
    } finally {
      setSaving(false);
    }

    if (saveError) {
      console.error('Could not save business:', saveError);
      showAlert('No se pudo guardar el negocio', 'Verifica los datos e inténtalo de nuevo.');
      return;
    }

    setFormVisible(false);
    setEditingId(null);
    setForm(emptyForm);
    setConsentAccepted(false);
    showAlert(
      editingId ? 'Cambios enviados' : 'Negocio enviado',
      'El negocio quedó Pendiente de revisión. Se publicará solo después de su aprobación.',
    );
    void loadBusinesses();
  };

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <Text className="text-2xl font-bold text-foreground">Mis negocios</Text>
        <Text className="mt-1 text-sm leading-5 text-muted-foreground">
          Registra tu negocio y mantén actualizados sus datos de contacto.
        </Text>

        {authLoading ? (
          <ActivityIndicator accessibilityLabel="Consultando sesión" color="#0F5C4C" className="mt-8" />
        ) : !user ? (
          <View className="mt-5 rounded-2xl bg-card p-5">
            <Text className="text-sm leading-5 text-foreground">
              Inicia sesión o crea una cuenta para registrar y administrar un negocio.
            </Text>
            <Link href="/login" asChild>
              <Pressable className="mt-4 min-h-11 items-center justify-center rounded-xl bg-primary px-4">
                <Text className="font-semibold text-primary-foreground">Iniciar sesión</Text>
              </Pressable>
            </Link>
            <Link href="/signup" asChild>
              <Pressable className="mt-2 min-h-11 items-center justify-center rounded-xl border border-primary px-4">
                <Text className="font-semibold text-primary">Crear una cuenta</Text>
              </Pressable>
            </Link>
          </View>
        ) : (
          <>
            <View className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <Text className="text-sm leading-5 text-foreground">
                Al enviar un negocio o editarlo, volverá a estado Pendiente de revisión. Solo aparecerá en el directorio después de ser aprobado.
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Registrar un negocio"
              onPress={startNewBusiness}
              className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4">
              <Plus size={19} color="#FFFFFF" />
              <Text className="font-semibold text-primary-foreground">Registrar un negocio</Text>
            </Pressable>

            {formVisible ? (
              <View className="mt-4 gap-3 rounded-2xl border border-border bg-card p-4">
                <Text className="text-lg font-semibold text-foreground">
                  {editingId ? 'Editar negocio' : 'Nuevo negocio'}
                </Text>
                <TextInput
                  value={form.name}
                  onChangeText={(name) => setForm((current) => ({ ...current, name }))}
                  accessibilityLabel="Nombre del negocio"
                  placeholder="Nombre del negocio"
                  placeholderTextColor="#475569"
                  maxLength={120}
                  className="min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
                <TextInput
                  value={form.category}
                  onChangeText={(category) => setForm((current) => ({ ...current, category }))}
                  accessibilityLabel="Giro o categoría"
                  placeholder="Giro o categoría"
                  placeholderTextColor="#475569"
                  maxLength={100}
                  className="min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
                <TextInput
                  value={form.municipality}
                  onChangeText={(municipality) => setForm((current) => ({ ...current, municipality }))}
                  accessibilityLabel="Municipio"
                  placeholder="Municipio"
                  placeholderTextColor="#475569"
                  maxLength={100}
                  className="min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
                <TextInput
                  value={form.contact}
                  onChangeText={(contact) => setForm((current) => ({ ...current, contact }))}
                  accessibilityLabel="Teléfono o WhatsApp de contacto"
                  placeholder="Teléfono o WhatsApp (10 dígitos)"
                  placeholderTextColor="#475569"
                  keyboardType="phone-pad"
                  maxLength={24}
                  className="min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
                <Text className="text-xs leading-5 text-muted-foreground">
                  El teléfono será visible al público si el negocio se aprueba.
                </Text>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: consentAccepted }}
                  accessibilityLabel="Acepto publicar el teléfono si el negocio es aprobado y confirmo que leí el aviso de privacidad"
                  onPress={() => setConsentAccepted((accepted) => !accepted)}
                  className="min-h-12 flex-row items-center gap-2">
                  {consentAccepted ? (
                    <CheckCircle2 size={21} color="#0F5C4C" />
                  ) : (
                    <Circle size={21} color="#475569" />
                  )}
                  <Text className="flex-1 text-sm text-foreground">
                    Acepto el aviso de privacidad y que se publique este contacto si se aprueba el negocio.
                  </Text>
                </Pressable>
                <View className="flex-row gap-2">
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setFormVisible(false)}
                    className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border px-3">
                    <Text className="font-semibold text-foreground">Cancelar</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={saving}
                    onPress={() => void saveBusiness()}
                    className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 disabled:opacity-50">
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="font-semibold text-primary-foreground">Enviar a revisión</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View className="mt-6">
              <Text className="text-lg font-semibold text-foreground">Tus publicaciones</Text>
              {loadingBusinesses ? (
                <ActivityIndicator accessibilityLabel="Cargando negocios" color="#0F5C4C" className="mt-5" />
              ) : loadError ? (
                <Text accessibilityRole="alert" className="mt-3 rounded-xl bg-card p-4 text-sm text-foreground">
                  {loadError}
                </Text>
              ) : businesses.length === 0 ? (
                <Text className="mt-3 rounded-xl bg-card p-4 text-sm text-muted-foreground">
                  Aún no has registrado negocios.
                </Text>
              ) : (
                <View className="mt-3 gap-3">
                  {businesses.map((business) => (
                    <View key={business.id} className="rounded-2xl border border-border bg-card p-4">
                      <View className="flex-row items-start gap-3">
                        <Store size={20} color="#0F5C4C" />
                        <View className="flex-1">
                          <Text className="text-base font-semibold text-foreground">{business.name}</Text>
                          <Text className="mt-1 text-sm text-muted-foreground">
                            {business.category} · {business.municipality}
                          </Text>
                          <View className="mt-2">
                            <ContentStatusBadge status={business.status} />
                          </View>
                        </View>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Editar negocio ${business.name}`}
                        onPress={() => startEditing(business)}
                        className="mt-3 min-h-11 items-center justify-center rounded-xl border border-primary px-4">
                        <Text className="font-semibold text-primary">Editar negocio</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
