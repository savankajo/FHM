import { NextRequest, NextResponse } from 'next/server';
import { bibleApi, BIBLE_VERSIONS, isBibleVersion } from '@/lib/bible-api';
// Keep this out of the shared CDN cache: it ignored ?version= and served Arabic names for every version.
// Only the bundled public AVD data is cached. Licensed versions retain their provider policy.
let bookIndex: string | undefined;

export async function GET(request: NextRequest) {
  try {
    const version = request.nextUrl.searchParams.get('version') || '';
    if (!isBibleVersion(version)) return NextResponse.json({ error: 'Invalid Bible version' }, { status: 400 });
    if (version === 'AVD') {
      if (!bookIndex) {
        const { default: avd } = await import('@/data/avd.json');
        bookIndex = JSON.stringify({ data: avd.books.map(book => ({ id: book.id, name: book.name, nameLong: book.nameLong, chapters: book.chapters.map(chapter => ({ id: chapter.id, number: chapter.number })) })) });
      }
      return new NextResponse(bookIndex, {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=86400' },
      });
    }
    const result = await bibleApi(`/bibles/${BIBLE_VERSIONS[version].id}/books?include-chapters=true`);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Bible service unavailable' }, { status: 503 });
  }
}
