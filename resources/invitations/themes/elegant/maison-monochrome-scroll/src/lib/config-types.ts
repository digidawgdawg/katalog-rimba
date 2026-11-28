export type Locale = "id" | "en";
export type Mode = "catalog" | "private" | "public";
export type Person = { name: string; fullName: string; parents: string; photo: string; instagram: string };
export type Event = { title: string; day: string; date: string; time: string; venue: string; address: string; mapsUrl: string; startISO: string; endISO: string };
export type Photo = { src: string; alt: string };
export type Entitlements = { photos: number | null; story: boolean; video: boolean; customMusic: boolean; customStyle: boolean; shipping: boolean };
export type InvitationConfig = {
  templateId: "maison-monochrome-scroll"; sectionPhotos?: Record<string,Photo[]>; shareMessage?:string; rsvpDeadline?:string; schemaVersion: 1; templateVersion: "1.0.0"; locale: Locale; coverTitle: string;
  couple: { bride: Person; groom: Person; hashtag: string; quote: string }; weddingDate: string; timeZone: string;
  greeting: { heading: string; text: string }; closing: { heading: string; text: string; source: string };
  events: { akad: Event; resepsi: Event }; gallery: Photo[]; loveStory: { chapter: string; year: string; description: string; image: string }[];
  dressCode: { theme: string; description: string; colors: { hex: string; name: string }[]; avoid: string[] };
  bankAccounts: { bank: string; name: string; number: string }[]; giftShipping: { recipient: string; address: string; notes: string } | null;
  rundown: { akad: { time: string; title: string }[]; resepsi: { time: string; title: string }[] }; turutMengundang: { name: string; note: string }[];
  music: { src: string; file: string; title?: string; artist?: string }; rsvp: { slug: string } | null;
  guestInfo?: {transport: string; accommodation: string; note?: string};
  shareUrl: string; entitlements: Entitlements; sections: { order: string[]; enabled: Record<string, boolean> };
};
export type ResponseData = { name: string; attendance: "yes" | "no"; guests: number; message: string };
