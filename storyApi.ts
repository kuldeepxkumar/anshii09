import { z } from 'zod';

const DEFAULT_RPC_BASE_URL =
  'https://c--ba3770a3-6f7a-44cd-af09-8b5eb09ed29d-prod.lovable.cloud/rest/v1/rpc/';
const DEFAULT_PUBLISHABLE_KEY =
  'sb_publishable_sbGdTzrMcpJKlav987DvqA_Eps34ocu';

const RPC_BASE_URL =
  import.meta.env.VITE_STORY_RPC_URL || DEFAULT_RPC_BASE_URL;
const PUBLISHABLE_KEY =
  import.meta.env.VITE_STORY_API_KEY || DEFAULT_PUBLISHABLE_KEY;

export interface StoryEntry {
  id?: string;
  kind: 'letter' | 'song';
  title: string;
  contributor: string;
  content: string;
  artist: string;
  artwork_url: string;
  listening_url: string;
  status: 'published' | 'draft';
  created_at?: string;
}

export interface StoryListResponse {
  entries: StoryEntry[];
  total?: number;
}

export const storyEntrySchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(['letter', 'song']),
  title: z.string().trim().min(1, 'Give this memory a title.').max(200),
  contributor: z.string().trim().min(1, 'Add your name.').max(100),
  content: z.string().max(100000),
  artist: z.string().max(200),
  artwork_url: z
    .string()
    .max(2000)
    .refine((v) => !v || /^https:\/\//.test(v), 'Artwork must use HTTPS.'),
  listening_url: z
    .string()
    .max(2000)
    .refine(
      (v) =>
        !v ||
        /^https:\/\/(open\.spotify\.com\/track\/|www\.youtube\.com\/watch\?v=|youtu\.be\/)/.test(
          v,
        ),
      'Use a Spotify track or YouTube video link.',
    ),
  status: z.enum(['published', 'draft']),
});

export const emptyStoryEntry = (kind: 'letter' | 'song'): StoryEntry => ({
  kind,
  title: '',
  contributor: '',
  content: '',
  artist: '',
  artwork_url: '',
  listening_url: '',
  status: 'published',
});

const rpcClient = {
  async rpc<T = unknown>(
    fnName: string,
    payload: Record<string, unknown>,
  ): Promise<{ data: T | null; error: unknown }> {
    try {
      const response = await fetch(RPC_BASE_URL + fnName, {
        method: 'POST',
        headers: {
          apikey: PUBLISHABLE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as T;
      return response.ok ? { data, error: null } : { data: null, error: data };
    } catch (error) {
      return { data: null, error };
    }
  },
};

export async function storyLibraryRpc<T = StoryListResponse>(
  password: string,
  action: 'check' | 'list' | 'save' | 'delete',
  data: Record<string, unknown> = {},
): Promise<T> {
  const { data: result, error } = await rpcClient.rpc<T>('story_library', {
    p_password: password,
    p_action: action,
    p_data: data,
  });
  if (error) {
    throw new Error(
      action === 'check'
        ? 'Not quite, love. Try your key again.'
        : 'Your memory could not be saved. Please try again.',
    );
  }
  return result as T;
}
