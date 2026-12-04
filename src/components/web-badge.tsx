import { version } from 'expo/package.json';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { ConectaBrandMark } from '@/components/conectamx/brand-mark';

export function WebBadge() {
  return (
    <View style={styles.container}>
      <ConectaBrandMark size={20} />
      <Text style={styles.brandText}>ConectaMX · v{version}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.two,
  },
  brandText: {
    color: '#0F172A',
    textAlign: 'center',
  },
});
