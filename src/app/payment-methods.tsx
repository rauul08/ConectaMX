import { Text, View } from 'react-native';

import { ScreenHeader } from '@/components/shared/screen-header';

export default function PaymentMethods() {
  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Información sobre pagos" back="/profile" />
      <View className="flex-1 justify-center px-6 pb-8">
        <Text className="rounded-2xl border border-border bg-card p-5 text-center text-base leading-6 text-foreground">
          ConectaMX no cobra pagos, comisiones ni suscripciones. No necesitas registrar una tarjeta.
        </Text>
      </View>
    </View>
  );
}
