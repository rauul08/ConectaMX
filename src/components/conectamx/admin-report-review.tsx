import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import type {
  BusinessRow,
  ContentItemType,
  ContentStatus,
  JobRow,
  ProgramRow,
  ReportRow,
  ResourceRow,
} from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { ContentStatusBadge } from '@/components/conectamx/status-badge';

type ReportGroup = {
  key: string;
  type: ContentItemType;
  itemId: string;
  count: number;
  reasons: string[];
  latestReport: string;
  title: string;
  subtitle: string;
  status: ContentStatus | null;
  expirationDate: string | null;
};

type ContentSummary = {
  title: string;
  subtitle: string;
  status: ContentStatus;
  expirationDate: string | null;
};

async function updateReportedContentStatus(
  type: ContentItemType,
  itemId: string,
  status: 'published' | 'rejected' | 'hidden',
) {
  switch (type) {
    case 'businesses':
      return await supabase.from('businesses').update({ status }).eq('id', itemId);
    case 'jobs':
      return await supabase.from('jobs').update({ status }).eq('id', itemId);
    case 'programs':
      return await supabase.from('programs').update({ status }).eq('id', itemId);
    case 'resources':
      return await supabase.from('resources').update({ status }).eq('id', itemId);
  }
}

export function AdminReportReview() {
  const [groups, setGroups] = useState<ReportGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const { data: reportRows, error: reportsError } = await supabase
        .from('reports')
        .select('id, user_id, item_type, item_id, reason, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      if (reportsError) throw reportsError;

      const grouped = new Map<
        string,
        { type: ContentItemType; itemId: string; reasons: string[]; count: number; latest: string }
      >();
      for (const report of (reportRows ?? []) as ReportRow[]) {
        const key = `${report.item_type}:${report.item_id}`;
        const existing = grouped.get(key);
        if (existing) {
          existing.count += 1;
          if (!existing.reasons.includes(report.reason)) existing.reasons.push(report.reason);
        } else {
          grouped.set(key, {
            type: report.item_type,
            itemId: report.item_id,
            reasons: [report.reason],
            count: 1,
            latest: report.created_at,
          });
        }
      }

      const idsFor = (type: ContentItemType) =>
        [...grouped.values()].filter((group) => group.type === type).map((group) => group.itemId);
      const businessIds = idsFor('businesses');
      const jobIds = idsFor('jobs');
      const programIds = idsFor('programs');
      const resourceIds = idsFor('resources');
      const [businesses, jobs, programs, resources] = await Promise.all([
        businessIds.length
          ? supabase
              .from('businesses')
              .select('id, name, category, municipality, status')
              .in('id', businessIds)
          : Promise.resolve({ data: [], error: null }),
        jobIds.length
          ? supabase
              .from('jobs')
              .select('id, title, company, municipality, status, expiration_date')
              .in('id', jobIds)
          : Promise.resolve({ data: [], error: null }),
        programIds.length
          ? supabase
              .from('programs')
              .select('id, name, agency, status, expiration_date')
              .in('id', programIds)
          : Promise.resolve({ data: [], error: null }),
        resourceIds.length
          ? supabase
              .from('resources')
              .select('id, title, topic, status')
              .in('id', resourceIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const failedResult = [businesses, jobs, programs, resources].find((result) => result.error);
      if (failedResult?.error) throw failedResult.error;

      const summaries = new Map<string, ContentSummary>();
      for (const business of (businesses.data ?? []) as Pick<
        BusinessRow,
        'id' | 'name' | 'category' | 'municipality' | 'status'
      >[]) {
        summaries.set(`businesses:${business.id}`, {
          title: business.name,
          subtitle: `${business.category} · ${business.municipality}`,
          status: business.status,
          expirationDate: null,
        });
      }
      for (const job of (jobs.data ?? []) as Pick<
        JobRow,
        'id' | 'title' | 'company' | 'municipality' | 'status' | 'expiration_date'
      >[]) {
        summaries.set(`jobs:${job.id}`, {
          title: job.title,
          subtitle: `${job.company} · ${job.municipality}`,
          status: job.status,
          expirationDate: job.expiration_date,
        });
      }
      for (const program of (programs.data ?? []) as Pick<
        ProgramRow,
        'id' | 'name' | 'agency' | 'status' | 'expiration_date'
      >[]) {
        summaries.set(`programs:${program.id}`, {
          title: program.name,
          subtitle: program.agency,
          status: program.status,
          expirationDate: program.expiration_date,
        });
      }
      for (const resource of (resources.data ?? []) as Pick<
        ResourceRow,
        'id' | 'title' | 'topic' | 'status'
      >[]) {
        summaries.set(`resources:${resource.id}`, {
          title: resource.title,
          subtitle: resource.topic || 'Recurso educativo',
          status: resource.status,
          expirationDate: null,
        });
      }

      setGroups(
        [...grouped.entries()].map(([key, group]) => {
          const summary = summaries.get(key);
          return {
            key,
            type: group.type,
            itemId: group.itemId,
            count: group.count,
            reasons: group.reasons,
            latestReport: group.latest,
            title: summary?.title ?? 'Contenido no encontrado',
            subtitle: summary?.subtitle ?? '',
            status: summary?.status ?? null,
            expirationDate: summary?.expirationDate ?? null,
          };
        }),
      );
    } catch (error) {
      console.error('Could not load reports for review:', error);
      setErrorMessage('No se pudieron cargar los reportes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadReports(), 0);
    return () => clearTimeout(timer);
  }, [loadReports]);

  const changeStatus = async (
    group: ReportGroup,
    status: 'published' | 'rejected' | 'hidden',
  ) => {
    if (status === 'published' && group.expirationDate) {
      const today = new Date().toISOString().slice(0, 10);
      if (group.expirationDate < today) {
        setErrorMessage('No puedes volver a publicar contenido cuya vigencia ya terminó.');
        return;
      }
    }

    setBusyKey(group.key);
    setErrorMessage('');
    try {
      const { error } = await updateReportedContentStatus(group.type, group.itemId, status);
      if (error) throw error;
      await loadReports();
    } catch (error) {
      console.error('Could not update reported content:', error);
      setErrorMessage('No se pudo actualizar el estado del contenido.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <View className="gap-3">
      <Text className="text-sm leading-5 text-muted-foreground">
        Los reportes se agrupan por publicación. Restaurar cambia el estado a Publicado; para vacantes y apoyos también se valida la vigencia.
      </Text>
      {errorMessage ? (
        <Text accessibilityRole="alert" className="rounded-xl bg-card p-3 text-sm text-destructive">
          {errorMessage}
        </Text>
      ) : null}
      {loading ? (
        <ActivityIndicator accessibilityLabel="Cargando reportes" color="#0F5C4C" className="mt-5" />
      ) : groups.length === 0 ? (
        <Text className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
          No hay publicaciones reportadas.
        </Text>
      ) : (
        groups.map((group) => (
          <View key={group.key} className="rounded-2xl border border-border bg-card p-4">
            <Text className="text-base font-semibold text-foreground">{group.title}</Text>
            {group.subtitle ? (
              <Text className="mt-1 text-sm text-muted-foreground">{group.subtitle}</Text>
            ) : null}
            <Text className="mt-2 text-sm font-medium text-foreground">
              {group.count} {group.count === 1 ? 'reporte' : 'reportes'}
            </Text>
            {group.status ? <ContentStatusBadge status={group.status} /> : null}
            <View className="mt-2 gap-1">
              {group.reasons.map((reason) => (
                <Text key={reason} className="text-sm text-foreground">
                  Motivo: {reason}
                </Text>
              ))}
            </View>
            {group.status ? (
              <View className="mt-3 flex-row flex-wrap gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Restaurar y publicar ${group.title}`}
                  disabled={busyKey === group.key || group.status === 'published'}
                  onPress={() => void changeStatus(group, 'published')}
                  className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 disabled:opacity-50">
                  {busyKey === group.key ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-center text-xs font-semibold text-primary-foreground">
                      Restaurar
                    </Text>
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Rechazar ${group.title}`}
                  disabled={busyKey === group.key || group.status === 'rejected'}
                  onPress={() => void changeStatus(group, 'rejected')}
                  className="min-h-11 flex-1 items-center justify-center rounded-xl border border-destructive px-3 disabled:opacity-50">
                  <Text className="text-center text-xs font-semibold text-destructive">Rechazar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mantener oculto ${group.title}`}
                  disabled={busyKey === group.key || group.status === 'hidden'}
                  onPress={() => void changeStatus(group, 'hidden')}
                  className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border px-3 disabled:opacity-50">
                  <Text className="text-center text-xs font-semibold text-foreground">
                    Mantener oculto
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}
