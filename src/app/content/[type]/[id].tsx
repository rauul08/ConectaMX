import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ExternalLink, Flag, Heart, Phone, Store } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ConectaHeader } from '@/components/conectamx/header';
import { useAuthUser } from '@/hooks/use-auth-user';
import { openExternalUrl, openPhoneCall, openWhatsApp } from '@/lib/external-links';
import { formatPublicDate, getMexicanPhoneNumber, isContentItemType } from '@/lib/public-content';
import type { BusinessRow, JobRow, ProgramRow, ResourceRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { showAlert } from '@/lib/alert';

type DetailItem =
  | { type: 'jobs'; value: JobRow }
  | { type: 'programs'; value: ProgramRow }
  | { type: 'resources'; value: ResourceRow }
  | { type: 'businesses'; value: BusinessRow };

const reportReasons = [
  { value: 'incorrect_information', label: 'Información incorrecta' },
  { value: 'expired_content', label: 'Contenido vencido' },
  { value: 'unsafe_or_inappropriate', label: 'Contenido inapropiado o inseguro' },
  { value: 'other', label: 'Otro motivo' },
] as const;

export default function ContentDetailScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuthUser();
  const params = useLocalSearchParams<{ type?: string; id?: string }>();
  const typeValue = Array.isArray(params.type) ? params.type[0] : params.type;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [item, setItem] = useState<DetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [customReason, setCustomReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!user || !item) {
        setIsFavorite(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('favorites')
          .select('id')
          .eq('user_id', user.id)
          .eq('item_type', item.type)
          .eq('item_id', item.value.id)
          .maybeSingle();
        if (!active) return;
        if (error) {
          console.error('Could not check favorite state:', error);
          return;
        }
        setIsFavorite(Boolean(data));
      } catch (error) {
        if (!active) return;
        console.error('Could not check favorite state:', error);
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [item, user]);

  useEffect(() => {
    let active = true;

    const loadItem = async () => {
      setLoading(true);
      setItem(null);
      setErrorMessage('');

      if (!id || !isContentItemType(typeValue)) {
        setErrorMessage('No encontramos esta publicación.');
        setLoading(false);
        return;
      }

      let loadError: { message: string } | null = null;
      let foundItem = false;
      switch (typeValue) {
        case 'jobs': {
          const response = await supabase
            .from('jobs')
            .select('*')
            .eq('id', id)
            .eq('status', 'published')
            .gte('expiration_date', new Date().toISOString().slice(0, 10))
            .maybeSingle();
          loadError = response.error;
          foundItem = Boolean(response.data);
          if (active && response.data) setItem({ type: 'jobs', value: response.data });
          break;
        }
        case 'programs': {
          const response = await supabase
            .from('programs')
            .select('*')
            .eq('id', id)
            .eq('status', 'published')
            .gte('expiration_date', new Date().toISOString().slice(0, 10))
            .maybeSingle();
          loadError = response.error;
          foundItem = Boolean(response.data);
          if (active && response.data) setItem({ type: 'programs', value: response.data });
          break;
        }
        case 'resources': {
          const response = await supabase
            .from('resources')
            .select('*')
            .eq('id', id)
            .eq('status', 'published')
            .maybeSingle();
          loadError = response.error;
          foundItem = Boolean(response.data);
          if (active && response.data) setItem({ type: 'resources', value: response.data });
          break;
        }
        case 'businesses': {
          const response = await supabase
            .from('businesses')
            .select('*')
            .eq('id', id)
            .eq('status', 'published')
            .maybeSingle();
          loadError = response.error;
          foundItem = Boolean(response.data);
          if (active && response.data) setItem({ type: 'businesses', value: response.data });
          break;
        }
      }

      if (!active) return;
      if (loadError) {
        console.error('Could not load public content details:', loadError);
        setErrorMessage('No se pudo cargar esta publicación. Inténtalo de nuevo más tarde.');
      } else if (!foundItem) {
        setErrorMessage('Esta publicación ya no está disponible o su vigencia terminó.');
      }
      setLoading(false);
    };

    void loadItem().catch((error: unknown) => {
      if (!active) return;
      console.error('Could not load public content details:', error);
      setErrorMessage('No se pudo cargar esta publicación. Inténtalo de nuevo más tarde.');
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id, typeValue]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  const openJobSource = (source: string) => {
    if (/^https?:\/\//i.test(source)) {
      void openExternalUrl(source);
      return;
    }
    showAlert('Fuente de la vacante', `Consulta esta fuente para conocer cómo postularte:\n${source}`);
  };

  const promptForAccount = () => {
    showAlert(
      'Inicia sesión para continuar',
      'Crea una cuenta o inicia sesión para guardar favoritos y enviar reportes.',
      [
        { text: 'Iniciar sesión', onPress: () => router.push('/login') },
        { text: 'Crear una cuenta', onPress: () => router.push('/signup'), style: 'cancel' },
      ],
    );
  };

  const toggleFavorite = async () => {
    if (!user) {
      promptForAccount();
      return;
    }
    if (!item) return;

    setFavoriteBusy(true);
    try {
      const result = isFavorite
        ? await supabase
            .from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('item_type', item.type)
            .eq('item_id', item.value.id)
        : await supabase.from('favorites').insert({
            user_id: user.id,
            item_type: item.type,
            item_id: item.value.id,
          });

      if (result.error) {
        if (result.error.code === '23505') {
          setIsFavorite(true);
          showAlert('Ya está en tus favoritos', 'Esta publicación ya estaba guardada.');
          return;
        }
        console.error('Could not update favorite:', result.error);
        showAlert('No se pudo actualizar el favorito', 'Inténtalo de nuevo más tarde.');
        return;
      }
      setIsFavorite(!isFavorite);
    } catch (error) {
      console.error('Could not update favorite:', error);
      showAlert('No se pudo actualizar el favorito', 'Inténtalo de nuevo más tarde.');
    } finally {
      setFavoriteBusy(false);
    }
  };

  const submitReport = async () => {
    if (!user) {
      promptForAccount();
      return;
    }
    if (!item) return;

    const reason =
      selectedReason === 'other'
        ? customReason.trim()
        : reportReasons.find((option) => option.value === selectedReason)?.label ?? '';
    if (!reason) {
      showAlert('Indica el motivo', 'Selecciona un motivo o escribe una breve explicación.');
      return;
    }

    setReportBusy(true);
    try {
      const { data, error } = await supabase.rpc('submit_content_report', {
        p_item_type: item.type,
        p_item_id: item.value.id,
        p_reason: reason,
      });
      if (error) {
        console.error('Could not submit content report:', error);
        showAlert('No se pudo enviar el reporte', 'Inténtalo de nuevo más tarde.');
        return;
      }

      const reportResult = Array.isArray(data) ? data[0] : data;
      if (!reportResult) {
        showAlert('No se pudo confirmar el reporte', 'Inténtalo de nuevo más tarde.');
        return;
      }

      setShowReportForm(false);
      setSelectedReason('');
      setCustomReason('');
      if (reportResult.already_reported) {
        showAlert('Ya reportaste este contenido', 'No se creó un reporte adicional.');
      } else if (reportResult.content_hidden) {
        showAlert(
          'Reporte enviado',
          'Este contenido alcanzó el límite de reportes y quedó oculto para revisión.',
        );
      } else {
        showAlert('Reporte enviado', 'Gracias. El equipo de ConectaMX revisará este contenido.');
      }
    } catch (error) {
      console.error('Could not submit content report:', error);
      showAlert('No se pudo enviar el reporte', 'Inténtalo de nuevo más tarde.');
    } finally {
      setReportBusy(false);
    }
  };

  const businessPhone =
    item?.type === 'businesses' ? getMexicanPhoneNumber(item.value.contact) : null;

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a la lista"
          onPress={goBack}
          className="min-h-11 flex-row items-center gap-2 self-start">
          <ArrowLeft size={18} color="#1B3B2E" />
          <Text className="font-semibold text-primary">Volver</Text>
        </Pressable>

        {loading ? (
          <View className="items-center gap-3 py-16">
            <ActivityIndicator accessibilityLabel="Cargando publicación" color="#1B3B2E" size="large" />
            <Text className="text-sm text-muted-foreground">Cargando publicación…</Text>
          </View>
        ) : errorMessage ? (
          <Text accessibilityRole="alert" className="mt-6 rounded-2xl bg-card p-5 text-center text-sm text-foreground">
            {errorMessage}
          </Text>
        ) : item ? (
          <View className="mt-4 gap-4">
            {item.type === 'jobs' ? (
              <>
                <Text className="text-2xl font-bold text-foreground">{item.value.title}</Text>
                <Text className="text-base font-medium text-muted-foreground">{item.value.company}</Text>
                <View className="rounded-2xl bg-card p-4">
                  <Text className="text-sm text-muted-foreground">Municipio</Text>
                  <Text className="mt-1 font-semibold text-foreground">{item.value.municipality}</Text>
                  <Text className="mt-4 text-sm text-muted-foreground">Fuente de la vacante</Text>
                  <Text className="mt-1 font-semibold text-foreground">{item.value.source}</Text>
                  <Text className="mt-4 text-sm text-muted-foreground">Vigencia</Text>
                  <Text className="mt-1 font-semibold text-foreground">
                    Hasta el {formatPublicDate(item.value.expiration_date)}
                  </Text>
                </View>
                <Text className="rounded-xl bg-primary/5 p-4 text-sm leading-5 text-foreground">
                  ConectaMX comparte información de vacantes, pero no garantiza la obtención de empleo.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Consultar la fuente y opciones para postularte"
                  onPress={() => openJobSource(item.value.source)}
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4">
                  <ExternalLink size={18} color="#FFFFFF" />
                  <Text className="font-semibold text-primary-foreground">Consultar fuente y postularme</Text>
                </Pressable>
              </>
            ) : null}

            {item.type === 'programs' ? (
              <>
                <Text className="text-2xl font-bold text-foreground">{item.value.name}</Text>
                <View className="rounded-2xl bg-card p-4">
                  <Text className="text-sm text-muted-foreground">Dependencia</Text>
                  <Text className="mt-1 font-semibold text-foreground">{item.value.agency}</Text>
                  <Text className="mt-4 text-sm text-muted-foreground">Requisitos</Text>
                  <Text className="mt-1 leading-5 text-foreground">
                    {item.value.requirements || 'Consulta los requisitos en el enlace oficial.'}
                  </Text>
                  <Text className="mt-4 text-sm text-muted-foreground">Vigencia</Text>
                  <Text className="mt-1 font-semibold text-foreground">
                    Hasta el {formatPublicDate(item.value.expiration_date)}
                  </Text>
                </View>
                <Text className="rounded-xl bg-primary/5 p-4 text-sm leading-5 text-foreground">
                  ConectaMX comparte información de programas, pero no garantiza la obtención de un apoyo.
                </Text>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Abrir el enlace oficial del programa"
                  onPress={() => void openExternalUrl(item.value.url)}
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4">
                  <ExternalLink size={18} color="#FFFFFF" />
                  <Text className="font-semibold text-primary-foreground">Abrir enlace oficial</Text>
                </Pressable>
              </>
            ) : null}

            {item.type === 'resources' ? (
              <>
                <Text className="text-2xl font-bold text-foreground">{item.value.title}</Text>
                <View className="rounded-2xl bg-card p-4">
                  <Text className="text-sm text-muted-foreground">Tema</Text>
                  <Text className="mt-1 font-semibold text-foreground">
                    {item.value.topic || 'Recurso educativo'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Abrir el curso o recurso educativo"
                  onPress={() => void openExternalUrl(item.value.url)}
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4">
                  <ExternalLink size={18} color="#FFFFFF" />
                  <Text className="font-semibold text-primary-foreground">Abrir curso o recurso</Text>
                </Pressable>
              </>
            ) : null}

            {item.type === 'businesses' ? (
              <>
                <View className="flex-row items-center gap-3">
                  <Store size={25} color="#1B3B2E" />
                  <Text className="flex-1 text-2xl font-bold text-foreground">{item.value.name}</Text>
                </View>
                <View className="rounded-2xl bg-card p-4">
                  <Text className="text-sm text-muted-foreground">Giro</Text>
                  <Text className="mt-1 font-semibold text-foreground">{item.value.category}</Text>
                  <Text className="mt-4 text-sm text-muted-foreground">Municipio</Text>
                  <Text className="mt-1 font-semibold text-foreground">{item.value.municipality}</Text>
                  {item.value.contact ? (
                    <>
                      <Text className="mt-4 text-sm text-muted-foreground">Contacto</Text>
                      <Text className="mt-1 font-semibold text-foreground">{item.value.contact}</Text>
                    </>
                  ) : null}

                </View>
                {businessPhone ? (
                  <View className="gap-3">
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`Contactar a ${item.value.name} por WhatsApp`}
                      onPress={() => void openWhatsApp(item.value.contact)}
                      className="min-h-12 items-center justify-center rounded-xl bg-primary px-4">
                      <Text className="font-semibold text-primary-foreground">Contactar por WhatsApp</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`Llamar a ${item.value.name}`}
                      onPress={() => void openPhoneCall(item.value.contact)}
                      className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-primary px-4">
                      <Phone size={18} color="#1B3B2E" />
                      <Text className="font-semibold text-primary">Llamar al negocio</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text className="text-sm text-muted-foreground">
                    Este negocio no tiene un número telefónico publicado.
                  </Text>
                )}
              </>
            ) : null}

            <View className="gap-3 border-t border-border pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                accessibilityState={{ selected: isFavorite, disabled: authLoading || favoriteBusy }}
                disabled={authLoading || favoriteBusy}
                onPress={() => void toggleFavorite()}
                className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-primary px-4">
                {favoriteBusy ? (
                  <ActivityIndicator color="#1B3B2E" />
                ) : (
                  <Heart
                    size={18}
                    color={isFavorite ? '#A63232' : '#1B3B2E'}
                    fill={isFavorite ? '#A63232' : 'transparent'}
                  />
                )}
                <Text className="font-semibold text-primary">
                  {isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reportar esta publicación"
                disabled={authLoading || reportBusy}
                onPress={() => {
                  if (!user) {
                    promptForAccount();
                    return;
                  }
                  setShowReportForm((visible) => !visible);
                }}
                className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-card px-4">
                <Flag size={18} color="#1B3B2E" />
                <Text className="font-semibold text-primary">Reportar contenido</Text>
              </Pressable>

              {showReportForm ? (
                <View className="gap-3 rounded-2xl border border-border bg-card p-4">
                  <Text className="text-base font-semibold text-foreground">¿Qué debemos revisar?</Text>
                  {reportReasons.map((option) => (
                    <Pressable
                      key={option.value}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selectedReason === option.value }}
                      onPress={() => setSelectedReason(option.value)}
                      className="min-h-11 flex-row items-center gap-2">
                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full border ${
                          selectedReason === option.value ? 'border-primary' : 'border-border'
                        }`}>
                        {selectedReason === option.value ? (
                          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                        ) : null}
                      </View>
                      <Text className="flex-1 text-sm text-foreground">{option.label}</Text>
                    </Pressable>
                  ))}
                  {selectedReason === 'other' ? (
                    <TextInput
                      value={customReason}
                      onChangeText={setCustomReason}
                      accessibilityLabel="Escribe el motivo del reporte"
                      placeholder="Describe brevemente el motivo"
                      placeholderTextColor="#5F6B62"
                      multiline
                      maxLength={500}
                      className="min-h-20 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  ) : null}
                  <Text className="text-xs leading-5 text-muted-foreground">
                    Al acumular tres reportes, el contenido se oculta automáticamente para revisión.
                  </Text>
                  <View className="flex-row gap-2">
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowReportForm(false)}
                      className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border px-3">
                      <Text className="font-semibold text-foreground">Cancelar</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Enviar reporte"
                      disabled={reportBusy}
                      onPress={() => void submitReport()}
                      className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 disabled:opacity-50">
                      {reportBusy ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text className="font-semibold text-primary-foreground">Enviar reporte</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
