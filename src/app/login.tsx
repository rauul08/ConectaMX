import { Link, useRouter } from "expo-router";
import { Lock, Mail } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { showAlert } from "@/lib/alert";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConectaBrandMark } from "@/components/conectamx/brand-mark";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
import { saveSession } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sendingMagicLink, setSendingMagicLink] = useState(false);

  const login = async () => {
    if (!email.trim() || !password) {
      showAlert("Faltan datos", "Escribe tu correo electrónico y contraseña.");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (error) {
      console.error("Could not sign in:", error);
      showAlert("No se pudo iniciar sesión", "Revisa tus datos e inténtalo de nuevo.");
      return;
    }
    const user = data.user;
    if (!user) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    await saveSession({
      name: profile?.full_name ?? "",
      email: user.email ?? email.trim(),
      phone: profile?.phone ?? "",
      role: profile?.role ?? "client",
      location: profile?.location ?? "",
      specialty: profile?.specialty ?? "",
    });
    router.push("/home");
  };

  const sendMagicLink = async () => {
    if (!email.trim()) {
      showAlert("Falta tu correo", "Escribe tu correo electrónico para continuar.");
      return;
    }
    setSendingMagicLink(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    setSendingMagicLink(false);
    if (error) {
      console.error("Could not send magic link:", error);
      showAlert("No se pudo enviar el enlace", "Inténtalo de nuevo más tarde.");
      return;
    }
    showAlert("Revisa tu correo", "Te enviamos un enlace para iniciar sesión.");
  };

  return (
    <View
      className="flex-1 bg-background px-7 pb-10"
      style={{ paddingTop: insets.top + 24 }}>
      <View className="mb-7 flex-row items-center gap-3">
        <ConectaBrandMark size={24} />
        <Text className="text-xl font-bold text-primary">ConectaMX</Text>
      </View>
      <Text className="text-2xl font-bold">¡Qué gusto verte!</Text>
      <Text className="mt-2 text-sm text-muted-foreground">Inicia sesión para continuar.</Text>

      <View className="mt-7 space-y-3">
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
          <Lock size={16} color="#475569" />
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder="Contraseña"
            placeholderTextColor="#475569"
            className="flex-1 bg-transparent text-sm"
          />
        </View>
      </View>

      <Link href="/forgot-password" asChild>
        <Pressable className="mt-3 self-end">
          <Text className="text-xs font-medium text-primary">¿Olvidaste tu contraseña?</Text>
        </Pressable>
      </Link>

      <Pressable
        onPress={login}
        disabled={submitting || sendingMagicLink}
        className="mt-7 w-full rounded-xl bg-primary px-6 py-3.5"
      >
        <Text className="text-center text-sm font-semibold text-primary-foreground">
          {submitting ? "Iniciando sesión…" : "Iniciar sesión"}
        </Text>
      </Pressable>

      <Pressable
        onPress={sendMagicLink}
        disabled={submitting || sendingMagicLink}
        className="mt-3 w-full rounded-xl border border-primary px-6 py-3.5 disabled:opacity-60"
      >
        <Text className="text-center text-sm font-semibold text-primary">
          {sendingMagicLink ? "Enviando enlace…" : "Enviarme un enlace de acceso"}
        </Text>
      </Pressable>

      <View className="mt-5 flex-row justify-center">
        <Text className="text-sm text-muted-foreground">¿Aún no tienes cuenta? </Text>
        <Link href="/role" asChild>
          <Pressable>
            <Text className="text-sm font-semibold text-primary">Crear cuenta</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
