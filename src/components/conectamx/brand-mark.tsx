import { Landmark } from 'lucide-react-native';
import { View } from 'react-native';

export function ConectaBrandMark({ size = 20 }: { size?: number }) {
  const containerSize = size + 16;

  return (
    <View
      accessible={false}
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: containerSize, height: containerSize }}>
      <Landmark size={size} color="#FDE68A" strokeWidth={2.2} />
    </View>
  );
}
