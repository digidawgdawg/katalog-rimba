type Photo = { src: string; alt?: string };
type SectionPhotos = Record<string, Photo[]>;

/** Keeps a section's image choices local, without rewriting the invitation gallery. */
export function withSectionPhotos<T>(config: T, section: string): T {
    const source = config as T & { templateId?: string; storyPhotosAssigned?: boolean; sectionPhotos?: SectionPhotos; gallery: Photo[]; loveStory?: {image?: string}[]; couple: { bride: {photo?: string}; groom: {photo?: string} } };
    const valid = (photos?: Photo[]) => (Array.isArray(photos) ? photos : []).filter(photo => typeof photo?.src === 'string' && /^(https?:\/\/|\/(?!\/))/.test(photo.src) && !photo.src.includes('\\'));
    const photos = valid(source.sectionPhotos?.[section]);
    const bride = section === 'cover' ? valid(source.sectionPhotos?.cover_bride)[0] : undefined;
    const groom = section === 'cover' ? valid(source.sectionPhotos?.cover_groom)[0] : undefined;
    if (!photos.length && !bride && !groom) return config;
    const next = { ...source };
    if (photos.length) {
        next.gallery = photos;
        if (section === 'lovestory') {
            if (!source.storyPhotosAssigned) {
                next.loveStory = source.loveStory?.map((chapter, index) => ({ ...chapter, image: photos[index % photos.length].src }));
            }
            if (photos.length === 1 && ['olive-vow-scroll', 'sage-amour-scroll', 'lentera-xi-scroll'].includes(source.templateId ?? '')) {
                next.gallery = [photos[0], photos[0]];
            }
        }
    }
    if (bride || groom) {
        next.couple = { ...source.couple, bride: bride ? { ...source.couple.bride, photo: bride.src } : source.couple.bride, groom: groom ? { ...source.couple.groom, photo: groom.src } : source.couple.groom };
    }
    return next;
}
