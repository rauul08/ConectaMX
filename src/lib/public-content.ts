import type { Href } from 'expo-router';
import type { ContentItemType, ContentStatus } from '@/lib/supabase';

export const publicPageSize = 10;

export function buildSearchExpression(search: string, columns: string[]): string {
  const term = search.replace(/[(),\\%_*]/g, ' ').trim();
  return columns.map((column) => `${column}.ilike.%${term}%`).join(',');
}

export function formatPublicDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function isContentItemType(value: string | undefined): value is ContentItemType {
  return (
    value === 'businesses' ||
    value === 'jobs' ||
    value === 'programs' ||
    value === 'resources'
  );
}

export function getContentStatusLabel(status: ContentStatus): string {
  const labels: Record<ContentStatus, string> = {
    draft: 'Borrador',
    pending: 'Pendiente de revisión',
    published: 'Publicado',
    expired: 'Vencido',
    rejected: 'Rechazado',
    hidden: 'Oculto para revisión',
  };
  return labels[status];
}

export function getContentHref(type: ContentItemType, id: string): Href {
  return `/content/${type}/${encodeURIComponent(id)}` as Href;
}

export function getMexicanPhoneNumber(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10) return `52${digits}`;
  if (digits.length === 12 && digits.startsWith('52')) return digits;
  if (digits.length === 13 && digits.startsWith('521')) return digits;
  return null;
}
