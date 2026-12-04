import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  LifeBuoy,
  Lock,
  MapPin,
  UserRound,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { IconCircle } from '@/components/shared/icon-circle';
import { ScreenHeader } from '@/components/shared/screen-header';
import { showAlert } from '@/lib/alert';
import { clearSession } from '@/lib/store';
import { supabase } from '@/lib/supabase';

type Row = {
  icon: LucideIcon;
  label: string;
  hint?: string;
  to?: Href;
};

const groups: { title: string; rows: Row[] }[] = [
  {
    title: 'Cuenta',
    rows: [
      {
        icon: UserRound,
        label: 'Información personal',
        hint: 'Nombre, correo y teléfono',
        to: '/profile/personal-information',
      },
      {
        icon: MapPin,
        label: 'Direcciones guardadas',
        hint: 'Tus ubicaciones guardadas',
        to: '/profile/saved-addresses',
      },
    ],
  },
  {
    title: 'Preferencias',
    rows: [
      {
        icon: Bell,
        label: 'Notificaciones',
        hint: 'Avisos de tu cuenta',
        to: '/notifications',
      },
      {
        icon: Lock,
        label: 'Privacidad y seguridad',
        hint: 'Contraseña y permisos',
        to: '/profile/privacy-security',
      },
    ],
  },
];

export default function SettingsScreen() {
  const router = useRouter();

  const renderRow = ({ icon: Icon, label, hint, to }: Row) => (
    <Pressable
      key={label}
      onPress={() => {
        if (to) router.push(to);
        else showAlert(label, 'Esta opción estará disponible más adelante.');
      }}
      className="flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3.5">
      <IconCircle icon={Icon} />
      <View className="flex-1">
        <Text className="text-sm font-semibold text-foreground">{label}</Text>
        {hint ? <Text className="mt-0.5 text-xs text-muted-foreground">{hint}</Text> : null}
      </View>
      <ChevronRight size={16} color="#475569" />
    </Pressable>
  );

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Configuración" back="/profile" />
      <ScrollView className="flex-1 px-5 pb-10" contentContainerStyle={{ rowGap: 12 }}>
        <Text className="px-1 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Cuenta
        </Text>
        <View className="gap-3">{groups[0]!.rows.map(renderRow)}</View>
        <Text className="px-1 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Preferencias
        </Text>
        <View className="gap-3">{groups[1]!.rows.map(renderRow)}</View>
        <Text className="px-1 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Ayuda
        </Text>
        <View className="gap-3">
          {renderRow({
            icon: LifeBuoy,
            label: 'Ayuda y soporte',
            hint: 'Preguntas frecuentes y contacto',
          })}
        </View>
        <Pressable
          onPress={async () => {
            await supabase.auth.signOut();
            await clearSession();
            router.push('/login');
          }}
          className="mt-6 w-full rounded-xl bg-brand-orange px-6 py-3.5">
          <Text className="text-center text-sm font-semibold text-white">Cerrar sesión</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
