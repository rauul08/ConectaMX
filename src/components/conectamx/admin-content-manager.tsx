import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { getContentStatusLabel } from '@/lib/public-content';
import type { ContentStatus, JobRow, ProgramRow, ResourceRow } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';

type ManagedType = 'jobs' | 'programs' | 'resources';
type ManagedRow = JobRow | ProgramRow | ResourceRow;

type ManagedItem = {
  id: string;
  title: string;
  subtitle: string;
  status: ContentStatus;
  row: ManagedRow;
};

type ContentDraft = {
  title: string;
  company: string;
  municipality: string;
  source: string;
  agency: string;
  requirements: string;
  url: string;
  expirationDate: string;
  topic: string;
};

const managedTypes: { value: ManagedType; label: string }[] = [
  { value: 'jobs', label: 'Vacantes' },
  { value: 'programs', label: 'Apoyos' },
  { value: 'resources', label: 'Educación' },
];

const emptyDraft: ContentDraft = {
  title: '',
  company: '',
  municipality: '',
  source: '',
  agency: '',
  requirements: '',
  url: '',
  expirationDate: '',
  topic: '',
};

function isValidFutureDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value &&
    value >= new Date().toISOString().slice(0, 10)
  );
}

export function AdminContentManager() {
  const [type, setType] = useState<ManagedType>('jobs');
  const [items, setItems] = useState<ManagedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [draft, setDraft] = useState<ContentDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      switch (type) {
        case 'jobs': {
          const { data, error } = await supabase
            .from('jobs')
            .select('*')
            .order('created_at', { ascending: false });
          if (error) throw error;
          setItems(
            (data ?? []).map((row) => ({
              id: row.id,
              title: row.title,
              subtitle: `${row.company} · ${row.municipality}`,
              status: row.status,
              row,
            })),
          );
          break;
        }
        case 'programs': {
          const { data, error } = await supabase
            .from('programs')
            .select('*')
            .order('created_at', { ascending: false });
          if (error) throw error;
          setItems(
            (data ?? []).map((row) => ({
              id: row.id,
              title: row.name,
              subtitle: row.agency,
              status: row.status,
              row,
            })),
          );
          break;
        }
        case 'resources': {
          const { data, error } = await supabase
            .from('resources')
            .select('*')
            .order('created_at', { ascending: false });
          if (error) throw error;
          setItems(
            (data ?? []).map((row) => ({
              id: row.id,
              title: row.title,
              subtitle: row.topic || 'Recurso educativo',
              status: row.status,
              row,
            })),
          );
          break;
        }
      }
    } catch (error) {
      console.error('Could not load admin content:', error);
      setLoadError('No se pudo cargar el contenido para administrar.');
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    const timer = setTimeout(() => void loadItems(), 0);
    return () => clearTimeout(timer);
  }, [loadItems]);

  const resetForm = () => {
    setFormVisible(false);
    setEditingId(null);
    setDraft(emptyDraft);
  };

  const startEditing = (item: ManagedItem) => {
    setEditingId(item.id);
    if (type === 'jobs' && 'company' in item.row) {
      setDraft({
        ...emptyDraft,
        title: item.row.title,
        company: item.row.company,
        municipality: item.row.municipality,
        source: item.row.source,
        expirationDate: item.row.expiration_date,
      });
    } else if (type === 'programs' && 'agency' in item.row) {
      setDraft({
        ...emptyDraft,
        title: item.row.name,
        agency: item.row.agency,
        requirements: item.row.requirements,
        url: item.row.url,
        expirationDate: item.row.expiration_date,
      });
    } else if (type === 'resources' && 'topic' in item.row) {
      setDraft({
        ...emptyDraft,
        title: item.row.title,
        topic: item.row.topic,
        url: item.row.url,
      });
    }
    setFormVisible(true);
  };

  const validateDraft = (): boolean => {
    if (!draft.title.trim()) {
      setLoadError('Escribe un título o nombre.');
      return false;
    }
    if (type === 'jobs') {
      if (!draft.company.trim() || !draft.municipality.trim() || !draft.source.trim()) {
        setLoadError('Completa empresa, municipio y fuente de la vacante.');
        return false;
      }
      if (!isValidFutureDate(draft.expirationDate)) {
        setLoadError('La fecha de vigencia debe ser válida y no haber vencido.');
        return false;
      }
    }
    if (type === 'programs') {
      if (!draft.agency.trim() || !draft.url.trim()) {
        setLoadError('Completa la dependencia y el enlace oficial.');
        return false;
      }
      if (!/^https?:\/\//i.test(draft.url.trim())) {
        setLoadError('El enlace debe comenzar con https:// o http://.');
        return false;
      }
      if (!isValidFutureDate(draft.expirationDate)) {
        setLoadError('La fecha de vigencia debe ser válida y no haber vencido.');
        return false;
      }
    }
    if (type === 'resources') {
      if (!draft.url.trim() || !/^https?:\/\//i.test(draft.url.trim())) {
        setLoadError('Escribe un enlace válido que comience con https:// o http://.');
        return false;
      }
    }
    return true;
  };

  const saveContent = async () => {
    setLoadError('');
    if (!validateDraft()) return;

    setSaving(true);
    let saveError: { message: string } | null = null;
    try {
      if (type === 'jobs') {
        const values = {
          title: draft.title.trim(),
          company: draft.company.trim(),
          municipality: draft.municipality.trim(),
          source: draft.source.trim(),
          expiration_date: draft.expirationDate,
          status: 'published' as const,
        };
        const result = editingId
          ? await supabase.from('jobs').update(values).eq('id', editingId)
          : await supabase.from('jobs').insert(values);
        saveError = result.error;
      } else if (type === 'programs') {
        const values = {
          name: draft.title.trim(),
          agency: draft.agency.trim(),
          requirements: draft.requirements.trim(),
          url: draft.url.trim(),
          expiration_date: draft.expirationDate,
          status: 'published' as const,
        };
        const result = editingId
          ? await supabase.from('programs').update(values).eq('id', editingId)
          : await supabase.from('programs').insert(values);
        saveError = result.error;
      } else {
        const values = {
          title: draft.title.trim(),
          topic: draft.topic.trim(),
          url: draft.url.trim(),
          status: 'published' as const,
        };
        const result = editingId
          ? await supabase.from('resources').update(values).eq('id', editingId)
          : await supabase.from('resources').insert(values);
        saveError = result.error;
      }
    } catch (error) {
      console.error('Could not save admin content:', error);
      setLoadError('No se pudo guardar. Revisa los datos e inténtalo de nuevo.');
      setSaving(false);
      return;
    }

    setSaving(false);
    if (saveError) {
      console.error('Could not save admin content:', saveError);
      setLoadError('No se pudo guardar. Revisa los datos e inténtalo de nuevo.');
      return;
    }

    resetForm();
    await loadItems();
  };

  const updateDraft = (key: keyof ContentDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const field = (
    key: keyof ContentDraft,
    label: string,
    placeholder: string,
    options: { multiline?: boolean; keyboardType?: 'default' | 'url'; maxLength?: number } = {},
  ) => (
    <TextInput
      value={draft[key]}
      onChangeText={(value) => updateDraft(key, value)}
      accessibilityLabel={label}
      placeholder={placeholder}
      placeholderTextColor="#5F6B62"
      multiline={options.multiline}
      keyboardType={options.keyboardType}
      maxLength={options.maxLength ?? 500}
      className={`rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground ${
        options.multiline ? 'min-h-20' : 'min-h-12'
      }`}
    />
  );

  return (
    <View className="gap-4">
      <View className="flex-row gap-2">
        {managedTypes.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: type === option.value }}
            onPress={() => {
              setType(option.value);
              resetForm();
            }}
            className={`min-h-11 flex-1 items-center justify-center rounded-xl px-2 ${
              type === option.value ? 'bg-primary' : 'bg-card'
            }`}>
            <Text
              className={`text-xs font-semibold ${
                type === option.value ? 'text-primary-foreground' : 'text-foreground'
              }`}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setEditingId(null);
          setDraft(emptyDraft);
          setLoadError('');
          setFormVisible(true);
        }}
        className="min-h-11 items-center justify-center rounded-xl border border-primary px-4">
        <Text className="font-semibold text-primary">
          {type === 'jobs'
            ? 'Agregar vacante'
            : type === 'programs'
              ? 'Agregar apoyo'
              : 'Agregar recurso educativo'}
        </Text>
      </Pressable>

      {formVisible ? (
        <View className="gap-3 rounded-2xl border border-border bg-card p-4">
          <Text className="text-base font-semibold text-foreground">
            {editingId ? 'Editar publicación' : 'Nueva publicación'}
          </Text>
          {field('title', type === 'programs' ? 'Nombre del apoyo' : 'Título', 'Título o nombre')}
          {type === 'jobs' ? (
            <>
              {field('company', 'Empresa', 'Empresa')}
              {field('municipality', 'Municipio', 'Municipio')}
              {field('source', 'Fuente de la vacante', 'Fuente o enlace de postulación')}
              {field('expirationDate', 'Fecha de vigencia', 'AAAA-MM-DD')}
              <Text className="text-xs leading-5 text-muted-foreground">
                La fuente y la fecha de vigencia son obligatorias. Una vacante vencida no se publica.
              </Text>
            </>
          ) : null}
          {type === 'programs' ? (
            <>
              {field('agency', 'Dependencia', 'Dependencia')}
              {field('requirements', 'Requisitos', 'Requisitos del programa', { multiline: true })}
              {field('url', 'Enlace oficial', 'https://', { keyboardType: 'url' })}
              {field('expirationDate', 'Fecha de vigencia', 'AAAA-MM-DD')}
              <Text className="text-xs leading-5 text-muted-foreground">
                El enlace oficial y la fecha de vigencia son obligatorios.
              </Text>
            </>
          ) : null}
          {type === 'resources' ? (
            <>
              {field('topic', 'Tema', 'Tema o área de aprendizaje')}
              {field('url', 'Enlace del recurso', 'https://', { keyboardType: 'url' })}
            </>
          ) : null}
          {loadError ? (
            <Text accessibilityRole="alert" className="text-sm text-destructive">
              {loadError}
            </Text>
          ) : null}
          <View className="flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={resetForm}
              className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border px-3">
              <Text className="font-semibold text-foreground">Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={() => void saveContent()}
              className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 disabled:opacity-50">
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="font-semibold text-primary-foreground">Guardar y publicar</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      {loadError && !formVisible ? (
        <Text accessibilityRole="alert" className="rounded-xl bg-card p-4 text-sm text-foreground">
          {loadError}
        </Text>
      ) : null}

      {loading ? (
        <ActivityIndicator accessibilityLabel="Cargando publicaciones para administrar" color="#1B3B2E" />
      ) : items.length === 0 ? (
        <Text className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
          No hay publicaciones en esta sección.
        </Text>
      ) : (
        <View className="gap-3">
          {items.map((item) => (
            <View key={item.id} className="rounded-2xl border border-border bg-card p-4">
              <Text className="font-semibold text-foreground">{item.title}</Text>
              <Text className="mt-1 text-sm text-muted-foreground">{item.subtitle}</Text>
              <Text className="mt-2 text-xs text-primary">
                Estado: {getContentStatusLabel(item.status)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Editar ${item.title}`}
                onPress={() => startEditing(item)}
                className="mt-3 min-h-11 items-center justify-center rounded-xl border border-primary px-4">
                <Text className="font-semibold text-primary">Editar</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
