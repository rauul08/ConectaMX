import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: Platform.OS === 'web' ? 'pkce' : 'implicit',
  },
});

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'client' | 'worker';
  location: string;
  specialty: string;
  rating: number;
  about: string;
  privacy_consent_at: string | null;
  created_at: string;
};

export type ConversationRow = {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
};

export type DbMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  text: string;
  created_at: string;
};

export type DbNotification = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
};

export type JobRequestRow = {
  id: string;
  client_id: string;
  accepted_by: string | null;
  category: string;
  description: string;
  preferred_date: string;
  preferred_time: string;
  budget: string;
  status: 'requested' | 'ongoing' | 'completed';
  created_at: string;
};

export type ContentStatus =
  | 'draft'
  | 'pending'
  | 'published'
  | 'expired'
  | 'rejected'
  | 'hidden';

export type ContentItemType = 'businesses' | 'jobs' | 'programs' | 'resources';

export type BusinessRow = {
  id: string;
  owner_id: string;
  name: string;
  category: string;
  municipality: string;
  contact: string;
  status: ContentStatus;
  privacy_consent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type JobRow = {
  id: string;
  title: string;
  company: string;
  municipality: string;
  source: string;
  expiration_date: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
};

export type ProgramRow = {
  id: string;
  name: string;
  agency: string;
  requirements: string;
  url: string;
  expiration_date: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
};

export type ResourceRow = {
  id: string;
  title: string;
  topic: string;
  url: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
};

export type FavoriteRow = {
  id: string;
  user_id: string;
  item_type: ContentItemType;
  item_id: string;
  created_at: string;
};

export type ReportRow = {
  id: string;
  user_id: string;
  item_type: ContentItemType;
  item_id: string;
  reason: string;
  created_at: string;
};

