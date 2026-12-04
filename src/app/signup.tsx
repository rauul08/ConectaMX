import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronDown, Lock, Mail, MapPin, Phone, User, Wrench } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { showAlert } from '@/lib/alert';

import { ConectaBrandMark } from '@/components/conectamx/brand-mark';
import { ScreenHeader } from '@/components/shared/screen-header';
import { categories } from '@/lib/service-demo-data';
import type { UserRole } from '@/lib/store';
import { saveSession } from '@/lib/store';
import { getAuthRedirectUrl } from '@/lib/auth-redirect';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

export default function SignUp() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const role: UserRole = roleParam === 'worker' ? 'worker' : 'client';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [specialtyOpen, setSpecialtyOpen] = useState(false);
  const selectedSpecialty = categories.find((c) => c.slug === specialty);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const submit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      showAlert('Faltan datos', 'Completa los campos obligatorios.');
      return;
    }
    if (password !== confirm) {
      showAlert('Las contraseñas no coinciden', 'Escribe la misma contraseña en ambos campos.');
      return;
    }
    if (role === 'worker' && !specialty) {
      showAlert('Selecciona tu especialidad', 'Elige el servicio que ofreces.');
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        data: {
          full_name: name.trim(),
          phone: phone.trim(),
          role,
          location: location.trim(),
          specialty,
        },
      },
    });
    setSubmitting(false);
    if (error) {
      console.error('Could not create account:', error);
      showAlert('No se pudo crear la cuenta', 'Revisa tus datos e inténtalo de nuevo.');
      return;
    }
    if (!data.session) {
      showAlert(
        'Confirma tu correo',
        'Abre el enlace que te enviamos para confirmar tu cuenta y continuar.',
      );
      return;
    }
    const user = data.user;
    if (!user) return;
    const { error: profileError } = await supabase.from('profiles').insert({
      id: user.id,
      full_name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      location: location.trim(),
      specialty,
    });
    if (profileError) {
      console.error('Could not create account profile:', profileError);
      showAlert('No se pudo completar el registro', 'Inténtalo de nuevo más tarde.');
      return;
    }
    await saveSession({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      location: location.trim(),
      specialty,
    });
    router.push('/home');
  };

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader back="/role" />
      <ScrollView className="flex-1 px-7 pb-10">
        <View className="mb-4 flex-row items-center gap-3">
          <ConectaBrandMark size={24} />
          <Text className="text-xl font-bold text-primary">ConectaMX</Text>
        </View>
        <Text className="text-2xl font-bold">Crea tu cuenta</Text>
        <Text className="mt-2 text-sm text-muted-foreground">
          Regístrate para guardar publicaciones y participar en la comunidad.
        </Text>
        <View className="mt-7 space-y-3">
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <User size={16} color="#475569" />
            <TextInput
              value={name}
              onChangeText={setName}
              autoComplete="name"
              placeholder="Nombre completo"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <Mail size={16} color="#475569" />
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
              placeholder="Correo electrónico"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <Phone size={16} color="#475569" />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              placeholder="Teléfono"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <MapPin size={16} color="#475569" />
            <TextInput
              value={location}
              onChangeText={setLocation}
              autoComplete="street-address"
              placeholder="Municipio o localidad"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
          {role === 'worker' ? (
            <View>
              <Pressable
                onPress={() => setSpecialtyOpen((o) => !o)}
                className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
                <Wrench size={16} color="#475569" />
                <Text
                  className={cn(
                    'flex-1 text-sm',
                    selectedSpecialty ? 'text-foreground' : 'text-muted-foreground',
                  )}>
                  {selectedSpecialty?.name || '¿Qué servicio ofreces?'}
                </Text>
                <ChevronDown size={16} color="#475569" />
              </Pressable>
              {specialtyOpen ? (
                <View className="mt-1 overflow-hidden rounded-xl bg-card">
                  {categories.map((c, i) => (
                    <Pressable
                      key={c.slug}
                      onPress={() => {
                        setSpecialty(c.slug);
                        setSpecialtyOpen(false);
                      }}
                      className={cn(
                        'px-4 py-3',
                        i < categories.length - 1 && 'border-b border-border',
                      )}>
                      <Text className={cn('text-sm', specialty === c.slug && 'font-semibold text-primary')}>
                        {c.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <Lock size={16} color="#475569" />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholder="Contraseña"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
          <View className="flex-row items-center gap-3 rounded-xl bg-card px-4 py-3.5">
            <Lock size={16} color="#475569" />
            <TextInput
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoComplete="new-password"
              placeholder="Confirma tu contraseña"
              placeholderTextColor="#475569"
              className="flex-1 bg-transparent text-sm"
            />
          </View>
        </View>
        <Pressable
          onPress={submit}
          disabled={submitting}
          className="mt-7 w-full rounded-xl bg-primary px-6 py-3.5 opacity-100 disabled:opacity-60">
          <Text className="text-center text-sm font-semibold text-primary-foreground">
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </Text>
        </Pressable>
        <Text className="mt-5 text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-primary">
            Iniciar sesión
          </Link>
        </Text>
      </ScrollView>
    </View>
  );
}
