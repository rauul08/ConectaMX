import { Link } from 'expo-router';
import type { Href } from 'expo-router';
import { BookOpen, BriefcaseBusiness, HandCoins, Store } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ConectaHeader } from '@/components/conectamx/header';

const categories: { title: string; description: string; href: Href; icon: LucideIcon }[] = [
  { title: 'Empleo', description: 'Vacantes y oportunidades laborales.', href: '/jobs', icon: BriefcaseBusiness },
  { title: 'Apoyos', description: 'Programas y apoyos disponibles.', href: '/programs' as Href, icon: HandCoins },
  { title: 'Educación', description: 'Cursos y recursos para aprender.', href: '/education' as Href, icon: BookOpen },
  { title: 'Negocios', description: 'Negocios locales aprobados.', href: '/businesses' as Href, icon: Store },
];

export default function CategoriesScreen() {
  return (
    <View className="flex-1 bg-background">
      <ConectaHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
        <Text className="text-2xl font-bold text-foreground">Explora ConectaMX</Text>
        <Text className="mt-1 text-sm text-muted-foreground">
          Consulta información pública sin crear una cuenta.
        </Text>
        <View className="mt-5 gap-3">
          {categories.map(({ title, description, href, icon: Icon }) => (
            <Link key={title} href={href} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Explorar ${title}. ${description}`}
                className="min-h-20 flex-row items-center gap-4 rounded-2xl border border-border bg-card p-4">
                <Icon size={24} color="#0F5C4C" />
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">{title}</Text>
                  <Text className="mt-1 text-sm text-muted-foreground">{description}</Text>
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
