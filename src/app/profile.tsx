import { Link } from 'expo-router';
import type { Href } from 'expo-router';
import { CheckCircle2, Circle, ShieldCheck, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ConectaHeader } from '@/components/conectamx/header';
import { showAlert } from '@/lib/alert';
import { getContentHref } from '@/lib/public-content';
import type { ContentItemType, FavoriteRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { useAuthUser } from '@/hooks/use-auth-user';

type AccountProfile = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  privacy_consent_at: string | null;
};

type FavoriteSummary = {
  id: string;
  type: ContentItemType;
  title: string;
  subtitle: string;
};

const favoriteKey = (type: ContentItemType, id: string) => `${type}:${id}`;

async function loadFavoriteSummaries(favorites: FavoriteRow[]): Promise<FavoriteSummary[]> {
  const idsFor = (type: ContentItemType) =>
    favorites.filter((favorite) => favorite.item_type === type).map((favorite) => favorite.item_id);
  const businessIds = idsFor('businesses');
  const jobIds = idsFor('jobs');
  const programIds = idsFor('programs');
  const resourceIds = idsFor('resources');

  const [businesses, jobs, programs, resources] = await Promise.all([
    businessIds.length
      ? supabase
          .from('businesses')
          .select('id, name, category, municipality')
          .in('id', businessIds)
      : Promise.resolve({ data: [], error: null }),
    jobIds.length
      ? supabase.from('jobs').select('id, title, company, municipality').in('id', jobIds)
      : Promise.resolve({ data: [], error: null }),
    programIds.length
      ? supabase.from('programs').select('id, name, agency').in('id', programIds)
      : Promise.resolve({ data: [], error: null }),
    resourceIds.length
      ? supabase.from('resources').select('id, title, topic').in('id', resourceIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const failedResult = [businesses, jobs, programs, resources].find((result) => result.error);
  if (failedResult?.error) throw failedResult.error;

  const summaries = new Map<string, FavoriteSummary>();
  for (const business of businesses.data ?? []) {
    summaries.set(favoriteKey('businesses', business.id), {
      id: business.id,
      type: 'businesses',
      title: business.name,
      subtitle: `${business.category} · ${business.municipality}`,
    });
  }
  for (const job of jobs.data ?? []) {
    summaries.set(favoriteKey('jobs', job.id), {
      id: job.id,
      type: 'jobs',
      title: job.title,
      subtitle: `${job.company} · ${job.municipality}`,
    });
  }
  for (const program of programs.data ?? []) {
    summaries.set(favoriteKey('programs', program.id), {
      id: program.id,
      type: 'programs',
      title: program.name,
      subtitle: program.agency,
    });
  }
  for (const resource of resources.data ?? []) {
    summaries.set(favoriteKey('resources', resource.id), {
      id: resource.id,
      type: 'resources',
      title: resource.title,
      subtitle: resource.topic || 'Recurso educativo',
    });
  }

  return favorites
    .map((favorite) => summaries.get(favoriteKey(favorite.item_type, favorite.item_id)))
    .filter((summary): summary is FavoriteSummary => summary !== undefined);
}

export default function ProfileScreen() {
  const { user, loading: authLoading, error: authError } = useAuthUser();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [favorites, setFavorites] = useState<FavoriteSummary[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!user) {
        setProfile(null);
        setFavorites([]);
        setIsAdmin(false);
        setLoadingAccount(false);
        setLoadingFavorites(false);
        return;
      }

      setLoadingAccount(true);
      setLoadingFavorites(true);
      setAccountError('');
      setFavoriteError('');

      const [profileResult, roleResult, favoriteResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, email, phone, location, privacy_consent_at')
          .eq('id', user.id)
          .maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle(),
        supabase
          .from('favorites')
          .select('id, user_id, item_type, item_id, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;
      if (profileResult.error) {
        console.error('Could not load profile details:', profileResult.error);
        setAccountError('No se pudieron cargar los datos de tu perfil.');
      } else {
        setProfile(
          profileResult.data ?? {
            full_name: String(user.user_metadata.full_name ?? ''),
            email: user.email ?? '',
            phone: String(user.user_metadata.phone ?? ''),
            location: String(user.user_metadata.location ?? ''),
            privacy_consent_at: null,
          },
        );
      }

      if (roleResult.error) {
        console.error('Could not check administrator role:', roleResult.error);
        setIsAdmin(false);
      } else {
        setIsAdmin(roleResult.data?.role === 'admin');
      }

      if (favoriteResult.error) {
        console.error('Could not load favorites:', favoriteResult.error);
        setFavoriteError('No se pudieron cargar tus favoritos.');
        setFavorites([]);
      } else {
        try {
          const summaries = await loadFavoriteSummaries(
            (favoriteResult.data ?? []) as FavoriteRow[],
          );
          if (!active) return;
          setFavorites(summaries);
        } catch (error) {
          if (!active) return;
          console.error('Could not load favorite details:', error);
          setFavoriteError('No se pudieron cargar los detalles de tus favoritos.');
          setFavorites([]);
        }
      }

      setLoadingAccount(false);
      setLoadingFavorites(false);
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user]);

  const savePrivacyConsent = async () => {
    if (!user || !consentChecked) return;
    setSavingConsent(true);
    const consentAt = new Date().toISOString();
    const metadata = user.user_metadata ?? {};
    const { data: existingProfile, error: lookupError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (lookupError) {
      console.error('Could not find account profile for consent:', lookupError);
      setSavingConsent(false);
      showAlert('No se guardó tu consentimiento', 'Inténtalo de nuevo más tarde.');
      return;
    }

    const result = existingProfile
      ? await supabase
          .from('profiles')
          .update({ privacy_consent_at: consentAt })
          .eq('id', user.id)
      : await supabase.from('profiles').insert({
          id: user.id,
          full_name: String(metadata.full_name ?? ''),
          email: user.email ?? '',
          phone: String(metadata.phone ?? ''),
          role: metadata.role === 'worker' ? 'worker' : 'client',
          location: String(metadata.location ?? ''),
          specialty: String(metadata.specialty ?? ''),
          privacy_consent_at: consentAt,
        });

    setSavingConsent(false);
    if (result.error) {
      console.error('Could not save privacy consent:', result.error);
      showAlert('No se guardó tu consentimiento', 'Inténtalo de nuevo más tarde.');
      return;
    }

    setProfile((current) => ({
      full_name: current?.full_name ?? String(metadata.full_name ?? ''),
      email: current?.email ?? user.email ?? '',
      phone: current?.phone ?? String(metadata.phone ?? ''),
      location: current?.location ?? String(metadata.location ?? ''),
      privacy_consent_at: consentAt,
    }));
    setConsentChecked(false);
    showAlert('Consentimiento guardado', 'Tu preferencia de privacidad quedó registrada.');
  };

  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <Text className="text-2xl font-bold text-foreground">Cuenta</Text>
        <Text className="mt-1 text-sm leading-5 text-muted-foreground">
          Administra tu perfil, tus publicaciones guardadas y tus negocios.
        </Text>

        {authLoading || loadingAccount ? (
          <ActivityIndicator accessibilityLabel="Cargando cuenta" color="#0F5C4C" className="mt-8" />
        ) : authError ? (
          <Text accessibilityRole="alert" className="mt-5 rounded-xl bg-card p-4 text-sm text-foreground">
            No se pudo consultar la sesión. Inténtalo de nuevo.
          </Text>
        ) : user ? (
          <>
            <View className="mt-5 rounded-2xl border border-border bg-card p-4">
              <View className="flex-row items-center gap-3">
                <UserRound size={23} color="#0F5C4C" />
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">
                    {profile?.full_name || 'Tu perfil'}
                  </Text>
                  <Text className="mt-1 text-sm text-muted-foreground">
                    {profile?.email || user.email || ''}
                  </Text>
                </View>
              </View>
              {profile?.phone ? (
                <Text className="mt-4 text-sm text-muted-foreground">
                  Teléfono: {profile.phone}
                </Text>
              ) : null}
              {profile?.location ? (
                <Text className="mt-1 text-sm text-muted-foreground">
                  Municipio o localidad: {profile.location}
                </Text>
              ) : null}
            </View>

            <View className="mt-4 rounded-2xl border border-border bg-card p-4">
              <Text className="text-base font-semibold text-foreground">Aviso de privacidad</Text>
              <Text className="mt-2 text-sm leading-5 text-muted-foreground">
                Usamos los datos mínimos de tu cuenta para identificar tus favoritos, reportes y publicaciones. No vendemos tus datos. ConectaMX no cobra pagos, comisiones ni suscripciones. El teléfono que registres para un negocio podrá ser visible para el público si se aprueba.
              </Text>
              {profile?.privacy_consent_at ? (
                <Text className="mt-3 text-sm font-medium text-primary">
                  Tu consentimiento está registrado.
                </Text>
              ) : (
                <>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: consentChecked }}
                    accessibilityLabel="Acepto el aviso de privacidad y el uso de los datos mínimos descritos"
                    onPress={() => setConsentChecked((checked) => !checked)}
                    className="mt-3 min-h-12 flex-row items-center gap-2">
                    {consentChecked ? (
                      <CheckCircle2 size={21} color="#0F5C4C" />
                    ) : (
                      <Circle size={21} color="#475569" />
                    )}
                    <Text className="flex-1 text-sm text-foreground">
                      Acepto el aviso de privacidad y el uso de los datos descritos.
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Guardar mi consentimiento"
                    disabled={!consentChecked || savingConsent}
                    onPress={() => void savePrivacyConsent()}
                    className="min-h-11 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50">
                    {savingConsent ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="font-semibold text-primary-foreground">Guardar consentimiento</Text>
                    )}
                  </Pressable>
                </>
              )}
            </View>

            {accountError ? (
              <Text accessibilityRole="alert" className="mt-3 text-sm text-destructive">
                {accountError}
              </Text>
            ) : null}

            <View className="mt-5 gap-3">
              <Link href={'/my-businesses' as Href} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Administrar mis negocios"
                  className="min-h-12 justify-center rounded-xl border border-primary px-4">
                  <Text className="text-center font-semibold text-primary">Mis negocios</Text>
                </Pressable>
              </Link>
              <Link href={'/my-jobs' as Href} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Ver mis solicitudes anteriores"
                  className="min-h-12 justify-center rounded-xl border border-primary px-4">
                  <Text className="text-center font-semibold text-primary">Mis solicitudes</Text>
                </Pressable>
              </Link>
              {isAdmin ? (
                <Link href={'/admin' as Href} asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Abrir panel de administración"
                    className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4">
                    <ShieldCheck size={18} color="#FFFFFF" />
                    <Text className="font-semibold text-primary-foreground">Panel de administración</Text>
                  </Pressable>
                </Link>
              ) : null}
            </View>

            <View className="mt-7">
              <Text className="text-lg font-semibold text-foreground">Mis favoritos</Text>
              {loadingFavorites ? (
                <ActivityIndicator accessibilityLabel="Cargando favoritos" color="#0F5C4C" className="mt-5" />
              ) : favoriteError ? (
                <Text accessibilityRole="alert" className="mt-3 rounded-xl bg-card p-4 text-sm text-foreground">
                  {favoriteError}
                </Text>
              ) : favorites.length === 0 ? (
                <Text className="mt-3 rounded-xl bg-card p-4 text-sm text-muted-foreground">
                  Aún no has guardado publicaciones.
                </Text>
              ) : (
                <View className="mt-3 gap-2">
                  {favorites.map((favorite) => (
                    <Link
                      key={favoriteKey(favorite.type, favorite.id)}
                      href={getContentHref(favorite.type, favorite.id)}
                      asChild>
                      <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`Abrir favorito ${favorite.title}. ${favorite.subtitle}`}
                        className="min-h-16 justify-center rounded-xl border border-border bg-card p-4">
                        <Text className="font-semibold text-foreground">{favorite.title}</Text>
                        <Text className="mt-1 text-sm text-muted-foreground">
                          {favorite.subtitle}
                        </Text>
                      </Pressable>
                    </Link>
                  ))}
                </View>
              )}
            </View>
          </>
        ) : (
          <>
            <Text className="mt-5 rounded-2xl bg-card p-4 text-sm leading-5 text-foreground">
              Estás navegando como visitante. Puedes consultar el contenido público sin iniciar sesión; para guardar favoritos o reportar, necesitas una cuenta.
            </Text>
            <Link href="/login" asChild>
              <Pressable
                accessibilityRole="link"
                className="mt-4 min-h-12 items-center justify-center rounded-xl bg-primary px-4">
                <Text className="font-semibold text-primary-foreground">Iniciar sesión</Text>
              </Pressable>
            </Link>
            <Link href="/signup" asChild>
              <Pressable
                accessibilityRole="link"
                className="mt-3 min-h-12 items-center justify-center rounded-xl border border-primary px-4">
                <Text className="font-semibold text-primary">Crear una cuenta</Text>
              </Pressable>
            </Link>
            <Text className="mt-5 rounded-2xl border border-border bg-card p-4 text-sm leading-5 text-muted-foreground">
              Aviso de privacidad: solo solicitamos los datos mínimos para las funciones que elijas. No vendemos tus datos y ConectaMX no cobra pagos, comisiones ni suscripciones.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}
