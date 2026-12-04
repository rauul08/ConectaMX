import { Text, View } from 'react-native';

import { getContentStatusLabel } from '@/lib/public-content';
import type { ContentStatus } from '@/lib/supabase';

const statusClasses: Record<ContentStatus, { background: string; text: string }> = {
  draft: { background: 'bg-status-draft-bg', text: 'text-status-draft-text' },
  pending: { background: 'bg-status-pending-bg', text: 'text-status-pending-text' },
  published: { background: 'bg-status-published-bg', text: 'text-status-published-text' },
  expired: { background: 'bg-status-expired-bg', text: 'text-status-expired-text' },
  rejected: { background: 'bg-status-rejected-bg', text: 'text-status-rejected-text' },
  hidden: { background: 'bg-status-hidden-bg', text: 'text-status-hidden-text' },
};

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const label = getContentStatusLabel(status);

  return (
    <View
      accessibilityLabel={`Estado: ${label}`}
      className={`self-start rounded-full px-3 py-1 ${statusClasses[status].background}`}>
      <Text className={`text-xs font-semibold ${statusClasses[status].text}`}>
        {label}
      </Text>
    </View>
  );
}
