import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function TabsLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.primary } }}>
      <NativeTabs.Trigger name="jobs">
        <NativeTabs.Trigger.Label>Empleo</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="briefcase.fill" md="work_outline" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Label>Apoyos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="heart.fill" md="volunteer_activism" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="education">
        <NativeTabs.Trigger.Label>Educación</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book.fill" md="school" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="businesses">
        <NativeTabs.Trigger.Label>Negocios</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="storefront.fill" md="storefront" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
