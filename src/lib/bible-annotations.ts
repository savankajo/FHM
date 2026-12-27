export type BibleStage = 'bible' | 'book' | 'chapter' | 'verse';

const PREVIOUS_BIBLE_STAGE: Record<Exclude<BibleStage, 'bible'>, BibleStage> = {
    book: 'bible',
    chapter: 'book',
    verse: 'chapter',
};

export function previousBibleStage(stage: BibleStage): BibleStage | null {
    return stage === 'bible' ? null : PREVIOUS_BIBLE_STAGE[stage];
}

export function bibleAnnotationOwner(userId: string): { userId: string } {
    const cleanUserId = userId.trim();
    if (!cleanUserId) throw new Error('A signed-in annotation owner is required.');
    return { userId: cleanUserId };
}

export function buildBiblePassageHref(input: { version: string; chapterId: string; verses: number[]; returnTo?: string }): string {
    const query = new URLSearchParams({
        version: input.version,
        chapter: input.chapterId,
        verses: input.verses.join(','),
    });
    if (input.returnTo) query.set('returnTo', input.returnTo);
    return `/bible?${query.toString()}`;
}

export function bookSearchKey(value: string) {
    return value.normalize('NFKD').replace(/[\p{M}ـ]/gu, '').replace(/ٱ/g, 'ا').trim().toLowerCase();
}

export function parseDeviceReference(key: string) {
    const match = /^([^:]+):([A-Z0-9]+\.\d+):(\d+(?:,\d+)*)$/.exec(key);
    if (!match) return null;
    const [, version, chapterId, numbers] = match;
    const verses = [...new Set(numbers.split(',').map(Number))].sort((a, b) => a - b);
    if (verses.length > 200 || verses.some(n => !Number.isInteger(n) || n < 1 || n > 999)) return null;
    return { version, chapterId, verses };
}
