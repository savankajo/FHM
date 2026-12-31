'use client';

import LazyArtwork from '@/components/media/lazy-artwork';
import SectionTabs from '@/components/ui/section-tabs';
import { useMemo, useState, useRef, useLayoutEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type * as DB from '@prisma/client';
import type { PodcastSeason, SermonCollection } from '@/lib/media-metadata';
import { PUBLISHED_ARABIC_ARTICLES, type PublishedArabicArticle } from '@/data/published-arabic-articles';

type Tab = 'sermons' | 'podcasts' | 'articles';
type ArticleLanguage = 'en' | 'ar';

type BaseFields = 'id' | 'title' | 'audienceTeamIds';
type Sermon = Pick<DB.Sermon, BaseFields | 'date' | 'speaker' | 'thumbnailUrl'> & { collection: SermonCollection };
type PodcastEpisode = Pick<DB.PodcastEpisode, BaseFields | 'publishedAt' | 'thumbnailUrl'> & { season: PodcastSeason };
type Article = Pick<DB.Article, BaseFields | 'publishedAt' | 'author' | 'summary' | 'imageUrl'>;

interface Props {
    sermons: Sermon[];
    podcasts: PodcastEpisode[];
    articles: Article[];
    isAdmin: boolean;
}

function ChevronRight() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
        </svg>
    );
}

function RecordingIcon({ podcast }: { podcast: boolean }) {
    return (
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
            {podcast ? <path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/> :
                <path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM10 9l5 3-5 3Z"/>}
        </svg>
    );
}

function searchKey(text: string) {
    return text.trim().toLowerCase().normalize('NFKD').replace(/[\p{M}ـ]/gu, '').replace(/ٱ/g, 'ا');
}

// Bilingual titles stay with the English articles.
function isArabicArticle(article: Article) {
    return /\p{Script=Arabic}/u.test(article.title) && !/\p{Script=Latin}/u.test(article.title);
}

function isRestricted(item: Sermon | PodcastEpisode | Article) {
    return Array.isArray(item.audienceTeamIds) && item.audienceTeamIds.length > 0;
}

function formatCount(count: number, label: string) {
    if (count === 0) return `No ${label}s yet`;
    return `${count} ${label}${count === 1 ? '' : 's'}`;
}

function mediaDate(value: Date) {
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function CollectionCard({
    title,
    description,
    meta,
    href,
    podcast = false,
    restricted = false,
}: {
    title: string;
    description: string;
    meta: string;
    href?: string;
    podcast?: boolean;
    restricted?: boolean;
}) {
    const content = (
        <>
            <div className="media-collection-mark">
                <RecordingIcon podcast={podcast} />
            </div>
            <div className="media-list-info">
                <div className="media-list-title">{title}</div>
                <div className="media-list-meta">{description}</div>
                <div className="media-collection-footer">
                    <span>{meta}</span>
                    {restricted && <span className="media-access-badge">Team access</span>}
                </div>
            </div>
            {href && <div className="media-list-arrow"><ChevronRight /></div>}
        </>
    );

    if (!href) {
        return <div className="media-list-card media-collection-card inactive">{content}</div>;
    }

    return (
        <Link href={href} className="media-list-card media-collection-card">
            {content}
        </Link>
    );
}

function EpisodeCard({ item, type }: { item: Sermon | PodcastEpisode; type: 'sermon' | 'podcast' }) {
    const href = type === 'sermon' ? `/sermons/${item.id}` : `/podcasts/${item.id}`;
    const thumb = item.thumbnailUrl;
    const date = type === 'sermon' ? (item as Sermon).date : (item as PodcastEpisode).publishedAt;

    return (
        <Link href={href} className="media-list-card">
            <div className="media-list-thumb">
                {thumb ? <LazyArtwork src={thumb} /> : <RecordingIcon podcast={type === 'podcast'} />}
            </div>
            <div className="media-list-info">
                <div className="media-list-title" dir="auto">{item.title}</div>
                <div className="media-list-meta">
                    {'speaker' in item && item.speaker ? item.speaker + ' · ' : ''}{mediaDate(date)}
                    {isRestricted(item) ? ' · Team access' : ''}
                </div>
            </div>
            <div className="media-list-arrow"><ChevronRight /></div>
        </Link>
    );
}

function ArticleCard({ article, featured = false, language = 'en' }: { article: Article | PublishedArabicArticle; featured?: boolean; language?: ArticleLanguage }) {
    const isPublishedArabic = 'sourceUrl' in article;
    const accessLabel = isPublishedArabic ? 'PDF article' : isRestricted(article) ? 'Team article' : 'Article';
    const date = new Date(article.publishedAt);
    const content = <>
            {article.imageUrl && <div className="article-card-media" role="img"
                aria-label={article.title}>
                <LazyArtwork src={article.imageUrl} behindOverlay />
                <span className="article-type-badge">{accessLabel}</span>
            </div>}
            <div className="article-card-content">
                {!article.imageUrl && !isPublishedArabic && isRestricted(article) && <small>Team article</small>}
                <div className="article-card-meta">
                    <time dateTime={date.toISOString()}>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</time>
                    {article.author && <><span aria-hidden="true">·</span><span>{article.author}</span></>}
                </div>
                <h3>{article.title}</h3>
                {article.summary && <p>{article.summary}</p>}
                <span className="article-read-link">{isPublishedArabic ? 'فتح ملف PDF' : 'Read article'} <ChevronRight /></span>
            </div>
        </>;
    const className = `article-card${featured && article.imageUrl ? ' featured' : ''}${language === 'ar' ? ' article-card-rtl' : ''}`;
    return isPublishedArabic
        ? <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className={className} lang="ar" dir="rtl" aria-label={`Open ${article.title} (PDF)`}>{content}</a>
        : <Link href={`/articles/${article.id}`} className={className}>{content}</Link>;
}

function EmptyState({ title, text, language = 'en' }: { title: string; text: string; language?: ArticleLanguage }) {
    return (
        <div className={`empty-state media-empty-state${language === 'ar' ? ' article-empty-rtl' : ''}`} lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>

            <h2>{title}</h2>
            <p>{text}</p>
        </div>
    );
}

export default function MediaPageClient({ sermons, podcasts, articles, isAdmin }: Props) {
    const searchParams = useSearchParams();
    const requestedTab = searchParams.get('tab');
    const activeTab: Tab = requestedTab === 'articles' || requestedTab === 'podcasts' ? requestedTab : 'sermons';
    const sectionStart = useRef<HTMLDivElement>(null);
    const restoreTabBar = useRef(false);
    useLayoutEffect(() => {
        // Anchor after React replaces the list, including when the new panel is shorter.
        if (restoreTabBar.current) sectionStart.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        restoreTabBar.current = false;
    }, [activeTab]);

    function selectTab(tab: Tab) {
        const start = sectionStart.current;
        if (activeTab === tab) {
            if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView({ block: 'start', behavior: 'instant' });
            return;
        }
        restoreTabBar.current = !!start && start.getBoundingClientRect().top < 0;
        const url = new URL(window.location.href);
        url.searchParams.set('tab', tab);
        window.history.replaceState(null, '', url);
    }
    const [sermonSearch, setSermonSearch] = useState('');
    const [podcastSearch, setPodcastSearch] = useState('');
    const [articleSearch, setArticleSearch] = useState('');
    const [articleLanguage, setArticleLanguage] = useState<ArticleLanguage>('en');

    const saturdaySermons = useMemo(() => sermons.filter(sermon => sermon.collection === 'saturday'), [sermons]);
    const tuesdayMeetings = useMemo(() => sermons.filter(sermon => sermon.collection === 'tuesday'), [sermons]);
    const thursdayMeetings = useMemo(() => sermons.filter(sermon => sermon.collection === 'thursday'), [sermons]);
    const seasonOnePodcasts = useMemo(() => podcasts.filter(podcast => podcast.season === 'season-1'), [podcasts]);
    const seasonTwoPodcasts = useMemo(() => podcasts.filter(podcast => podcast.season === 'season-2'), [podcasts]);
    const sermonQuery = searchKey(sermonSearch);
    const podcastQuery = searchKey(podcastSearch);
    const latestSermons = sermonQuery
        ? sermons.filter(item => searchKey(item.title + ' ' + item.speaker).includes(sermonQuery))
        : sermons.slice(0, 3);
    const latestPodcasts = podcastQuery
        ? podcasts.filter(item => searchKey(item.title).includes(podcastQuery))
        : podcasts.slice(0, 3);
    const articleQuery = searchKey(articleSearch);
    const selectedArticles = useMemo<Array<Article | PublishedArabicArticle>>(() => {
        if (articleLanguage === 'en') return articles.filter(article => !isArabicArticle(article));
        const published = new Set(PUBLISHED_ARABIC_ARTICLES.map(article => searchKey(article.title)));
        return [...PUBLISHED_ARABIC_ARTICLES, ...articles.filter(article => isArabicArticle(article) && !published.has(searchKey(article.title)))];
    }, [articleLanguage, articles]);
    const latestArticles = selectedArticles
        .filter(article => !articleQuery || [article.title, article.author, article.summary || ''].some(value => searchKey(value || '').includes(articleQuery)))
        .slice(0, articleQuery ? undefined : 6);
    const [featuredArticle, ...remainingArticles] = latestArticles;

    return (
        <>
            <div ref={sectionStart} className="media-section-start" />
            <div className="tab-bar media-tab-bar">
                <SectionTabs prefix="media" label="Media categories" tabs={['sermons', 'podcasts', 'articles'] as const}
                    active={activeTab} onSelect={selectTab} />
            </div>

            {activeTab === 'sermons' && (
                <div id="media-panel-sermons" role="tabpanel" aria-labelledby="media-tab-sermons">
                    {isAdmin && (
                        <div className="media-admin-row">
                            <Link href="/admin/sermons/new" className="btn btn-outline btn-sm btn-full">Add Sermon</Link>
                        </div>
                    )}

                    <div className="media-section-title">Collections</div>
                    <div className="media-list">
                        <CollectionCard
                            title="Saturday sermons"
                            description="Weekly teaching from Father’s Heart."
                            meta={formatCount(saturdaySermons.length, 'episode')}
                            href="/sermons-and-podcasts/saturday"
                        />
                        {(isAdmin || tuesdayMeetings.length > 0) && <CollectionCard
                            title="Tuesday meeting"
                            description="Meeting recordings for approved teams."
                            meta={formatCount(tuesdayMeetings.length, 'recording')}
                            href={tuesdayMeetings[0] ? `/sermons/${tuesdayMeetings[0].id}` : undefined}
                            restricted
                        />}
                        {(isAdmin || thursdayMeetings.length > 0) && <CollectionCard
                            title="Thursday meeting"
                            description="Recordings for your team."
                            meta={formatCount(thursdayMeetings.length, 'recording')}
                            href={thursdayMeetings[0] ? `/sermons/${thursdayMeetings[0].id}` : undefined}
                            restricted
                        />}
                    </div>

                    <div className="media-section-title">{sermonQuery ? 'Search results' : 'Latest sermons'}</div>
                    <div className="media-search-wrap">
                        <input
                            className="media-search-input"
                            type="search"
                            value={sermonSearch}
                            onChange={(event) => setSermonSearch(event.target.value)}
                            placeholder="Search by title or speaker"
                            aria-label="Search by title or speaker"
                        />
                    </div>
                    {latestSermons.length > 0 ? (
                        <div className="media-list">
                                {latestSermons.map(sermon => <EpisodeCard key={sermon.id} item={sermon} type="sermon" />)}
                        </div>
                    ) : (
                        <EmptyState title={sermonQuery ? 'No matching sermons' : 'No sermons yet'} text={sermonQuery ? 'Try another title or speaker.' : 'New recordings will appear here.'} />
                    )}
                </div>
            )}

            {activeTab === 'podcasts' && (
                <div id="media-panel-podcasts" role="tabpanel" aria-labelledby="media-tab-podcasts">
                    <div className="media-section-title">Seasons</div>
                    <div className="media-list">
                        <CollectionCard
                            title="Coffee With the Shepherd"
                            description="Season 1"
                            meta={formatCount(seasonOnePodcasts.length, 'episode')}
                            href="/sermons-and-podcasts/podcasts/season-1"
                            podcast
                        />
                        <CollectionCard
                            title="Season 2"
                            description={seasonTwoPodcasts.length ? 'Coffee With the Shepherd' : 'New episodes are in preparation.'}
                            meta={seasonTwoPodcasts.length > 0 ? formatCount(seasonTwoPodcasts.length, 'episode') : 'Coming soon'}
                            href={seasonTwoPodcasts.length > 0 ? '/sermons-and-podcasts/podcasts/season-2' : undefined}
                            podcast
                        />
                    </div>

                    <div className="media-section-title">{podcastQuery ? 'Search results' : 'Latest podcasts'}</div>
                    <div className="media-search-wrap">
                        <input
                            className="media-search-input"
                            type="search"
                            value={podcastSearch}
                            onChange={(event) => setPodcastSearch(event.target.value)}
                            placeholder="Search podcasts"
                            aria-label="Search podcasts"
                        />
                    </div>
                    {latestPodcasts.length > 0 ? (
                        <div className="media-list">
                                {latestPodcasts.map(podcast => <EpisodeCard key={podcast.id} item={podcast} type="podcast" />)}
                        </div>
                    ) : (
                        <EmptyState title={podcastQuery ? 'No matching episodes' : 'No episodes yet'} text={podcastQuery ? 'Try another title.' : 'New podcast episodes will appear here.'} />
                    )}
                </div>
            )}

            {activeTab === 'articles' && (
                <section id="media-panel-articles" className="articles-experience" role="tabpanel" aria-labelledby="media-tab-articles">
                    {isAdmin && (
                        <div className="media-admin-row">
                            <Link href="/admin/articles/new" className="btn btn-outline btn-sm btn-full">Add Article</Link>
                        </div>
                    )}

                    <div className="articles-intro">
                        <h2>Father’s Heart Journal</h2>
                        <div className="article-language-selector" role="group" aria-label="Article language">
                            <button type="button" className={articleLanguage === 'en' ? 'active' : ''} aria-pressed={articleLanguage === 'en'} onClick={() => { setArticleLanguage('en'); setArticleSearch(''); }}>English</button>
                            <button type="button" className={articleLanguage === 'ar' ? 'active' : ''} aria-pressed={articleLanguage === 'ar'} onClick={() => { setArticleLanguage('ar'); setArticleSearch(''); }}>العربية</button>
                        </div>
                    </div>
                    <div className="media-search-wrap">
                        <input
                            className="media-search-input"
                            type="search"
                            value={articleSearch}
                            onChange={(event) => setArticleSearch(event.target.value)}
                            placeholder={articleLanguage === 'ar' ? 'ابحث في المقالات' : 'Search articles'}
                            aria-label="Search articles"
                            lang={articleLanguage === 'ar' ? 'ar' : 'en'}
                            dir="auto"
                        />
                    </div>
                    {featuredArticle ? (
                        <div className="articles-layout">
                            <ArticleCard article={featuredArticle} featured={!articleQuery} language={articleLanguage} />
                            {remainingArticles.length > 0 && (
                                <div className="article-grid" aria-label="More articles">
                                    {remainingArticles.map(article => <ArticleCard key={article.id} article={article} language={articleLanguage} />)}
                                </div>
                            )}
                        </div>
                    ) : (
                        <EmptyState
                            language={articleLanguage}
                            title={articleLanguage === 'ar' ? 'لا توجد مقالات مطابقة' : articleQuery ? 'No matching articles' : 'No articles yet'}
                            text={articleLanguage === 'ar' ? 'جرّب كلمة أخرى.' : articleQuery ? 'Try a different title, author, or keyword.' : 'Articles will appear here after they are published.'}
                        />
                    )}
                </section>
            )}
        </>
    );
}
