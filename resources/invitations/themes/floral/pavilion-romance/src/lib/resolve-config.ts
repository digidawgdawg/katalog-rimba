import { headers } from "next/headers";
import type { InvitationConfig } from './config-types';
import configJson from '../../invitation.config.json';
import { fetchPublishedInvitation } from '../../../../../_shared/lib/laravel-invitation.mjs';

export const demoConfig = configJson as InvitationConfig;
export const EDITABLE_KEYS = ['couple', 'events', 'weddingDate', 'gallery', 'bankAccounts', 'loveStory', 'rundown', 'turutMengundang', 'dressCode', 'sections', 'music', 'rsvp'] as const;

export function overlayConfig(stored: Partial<InvitationConfig>): InvitationConfig {
  const config = { ...demoConfig };
  for (const key of EDITABLE_KEYS) {
    const value = stored[key];
    if (value !== undefined && value !== null) {
      (config as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return config;
}

export async function resolveConfig(slug: string | null): Promise<InvitationConfig> {
  if (!slug) return demoConfig;
  const content = await fetchPublishedInvitation(slug);
  return overlayConfig(content as unknown as Partial<InvitationConfig>);
}

export async function resolveRequestConfig(): Promise<InvitationConfig> {
  const h = await headers();
  const host = (h.get("host") ?? "").split(":")[0];
  return resolveConfig(host === "pavilion-romance.rimba.io" ? null : h.get("x-rimba-slug"));
}
