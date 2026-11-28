// src/lib/config-types.ts
export interface PersonConfig {
  name: string;
  fullName: string;
  parents: string;
  photo: string;
  instagram: string;
}

export interface EventConfig {
  title: string;
  day: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  mapsUrl: string;
  embedUrl: string;
  startISO: string;
  endISO: string;
}

export interface GalleryItem {
  src: string;
  alt: string;
}

export interface BankAccount {
  bank: string;
  name: string;
  number: string;
}

export interface LoveStoryChapter {
  chapter: string;
  year: string;
  description: string;
  image: string;
}

export interface DressCodeColor {
  hex: string;
  name: string;
}

export interface ThemeColors {
  bg: string;
  surface: string;
  surface2: string;
  gold: string;
  goldLight: string;
  goldDim: string;
  text: string;
  textMuted: string;
  textDim: string;
}

export interface ThemeTypography {
  displayFont: string;
  bodyFont: string;
}

export interface InvitationTheme {
  colors: ThemeColors;
  typography: ThemeTypography;
}

export interface InvitationConfig {
  /** Optional developer destination in international format; absent until configured. */
  support?: { whatsapp?: string };
  greeting?: {heading: string; text: string};
  closing?: { heading: string; text: string; source: string };
  coverTitle?: string;
  rsvp?: { slug: string };
  rundown?: { akad: { time: string; title: string }[]; resepsi: { time: string; title: string }[] };
  turutMengundang?: { name: string; note: string }[];
  couple: {
    groom: PersonConfig;
    bride: PersonConfig;
    hashtag: string;
    quote: string;
  };
  events: {
    akad: EventConfig;
    resepsi: EventConfig;
  };
  weddingDate: string;
  gallery: GalleryItem[];
  sectionPhotos?: Record<string, GalleryItem[]>;
  bankAccounts: BankAccount[];
  loveStory: LoveStoryChapter[];
  dressCode: {
    theme: string;
    description: string;
    colors: DressCodeColor[];
    avoid: string[];
  };
  theme: InvitationTheme;
  sections: {
    order: string[];
    enabled: Record<string, boolean>;
  };
  // Optional per-invitation background music (studio catalog pick or upload).
  // Absent in the bundled demo config, which uses MusicPlayer's built-in
  // track. Themes read src + the startSec/endSec trim window (playback
  // starts at startSec and loops back there after endSec); title/artist/
  // trackId are studio display data.
  music?: {
    src: string;
    title?: string;
    artist?: string;
    trackId?: string;
    startSec?: number;
    endSec?: number;
  };
}
