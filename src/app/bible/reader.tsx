'use client';

import { LoadingLines } from '@/components/ui/loading-lines';
import Link from 'next/link';
import './reading.css';
import { bookSearchKey, parseDeviceReference } from '@/lib/bible-annotations';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BIBLE_VERSIONS, BibleVersion } from '@/lib/bible-api';
import { BIBLE_READING_MEMORY_KEY, parseBibleReadingMemory, serializeBibleReadingMemory } from '@/lib/bible-reading-memory';
import { buildVerseSelectionText, formatVerseRanges, normalizeVerseNumbers, toggleVerseNumber } from './verse-selection';

type Book = { id: string; name: string; nameLong?: string; chapters?: Array<{ id: string; number: string }> };
type Chapter = { id: string; reference: string; content: string; copyright: string; verseCount: number };
type LegacyAnnotation = { color: string; note: string };
type SavedHighlight = { id: string; version: string; bookId: string; chapterId: string; chapterReference: string; verse: number; color: string };
type SavedNote = { id: string; version: string; bookId: string; chapterId: string; chapterReference: string; verseKey: string; verses: number[]; note: string; updatedAt: string };
type BibleReaderProps = { signedIn: boolean; initialVersion?: BibleVersion; initialChapterId?: string; initialVerses?: number[]; returnTo?: string };
type BibleDeepLink = { version: BibleVersion; bookId?: string; chapterId: string; verses: number[]; focusVerse?: number };
declare global { interface Window { fums?: (...args: unknown[]) => void; fumsData?: unknown[] } }

const NOTES_KEY = 'fhm-bible-notes-v2';
const FONT_SIZE_KEY = 'fhm-bible-font-size';
const RECENTS_KEY = 'fhm-bible-recents-v1';
const COLORS = ['', 'yellow', 'green', 'blue', 'pink'];
const COLOR_LABELS: Record<string, string> = { '': 'Remove highlight', yellow: 'Yellow highlight', green: 'Green highlight', blue: 'Blue highlight', pink: 'Pink highlight' };

// Keep the verse nodes intact when toolbar, font or status state changes.
// The reader annotates those nodes after the chapter HTML mounts.
const ChapterText = memo(function ChapterText({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

export default function BibleReader({ signedIn, initialVersion = 'AVD', initialChapterId = '', initialVerses = [], returnTo = '/' }: BibleReaderProps) {
  const [version, setVersion] = useState<BibleVersion>(initialVersion);
  const [search, setSearch] = useState('');
  const [showSaved, setShowSaved] = useState(false);
  const [syncing, setSyncing] = useState(signedIn);
  const [syncError, setSyncError] = useState('');
  const [retry, setRetry] = useState(0);
  const [books, setBooks] = useState<Book[]>([]);
  const [book, setBook] = useState<Book | null>(null);
  const [chapterId, setChapterId] = useState('');
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [legacyAnnotations, setLegacyAnnotations] = useState<Record<string, LegacyAnnotation>>({});
  const [highlights, setHighlights] = useState<SavedHighlight[]>([]);
  const [notes, setNotes] = useState<SavedNote[]>([]);
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [editingVerses, setEditingVerses] = useState<number[] | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteInitial, setNoteInitial] = useState('');
  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);
  const [showHighlightColors, setShowHighlightColors] = useState(false);
  const [annotationBusy, setAnnotationBusy] = useState(false);
  const [selectionStatus, setSelectionStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fontSize, setFontSize] = useState(19);
  const [showAppearance, setShowAppearance] = useState(false);
  const [testament, setTestament] = useState<'ALL'|'OT'|'NT'>('ALL');
  const [recents, setRecents] = useState<Array<{bookId:string;chapterId:string;label:string;version?:BibleVersion}>>([]);
  const [showVersePicker, setShowVersePicker] = useState(false);
  const [restoreVerse, setRestoreVerse] = useState(0);
  const scriptureRef = useRef<HTMLDivElement>(null);
  const booksRef = useRef<Book[]>([]);
  const deepLinkRef = useRef<BibleDeepLink | null>(initialChapterId ? { version: initialVersion, chapterId: initialChapterId, verses: normalizeVerseNumbers(initialVerses) } : null);
  const orderedSelection = useMemo(() => normalizeVerseNumbers(selectedVerses), [selectedVerses]);
  const selectedRange = formatVerseRanges(orderedSelection);
  const verseKey = orderedSelection.join(',');

  const rememberReading = useCallback((verse: number) => {
    if (!book?.id || !chapterId || !Number.isInteger(verse) || verse < 1) return;
    try { localStorage.setItem(BIBLE_READING_MEMORY_KEY, serializeBibleReadingMemory({ version, bookId: book.id, chapterId, verse })); } catch { /* Storage disabled */ }
  }, [book?.id, chapterId, version]);

  useEffect(() => { booksRef.current = books; }, [books]);

  useEffect(() => {
    const handleHistory = (event: PopStateEvent) => {
      const state = event.state as { fhmBibleStage?: string; bookId?: string; chapterId?: string; verses?: number[] } | null;
      if (!state?.fhmBibleStage) return;
      setLoading(false);
      setShowSaved(false);
      setError('');
      if (state.chapterId && state.chapterId !== chapterId) setChapter(null);
      const historicalBook = state.bookId ? booksRef.current.find(item => item.id === state.bookId || item.chapters?.some(candidate => candidate.id === state.chapterId)) : null;
      if (state.fhmBibleStage === 'bible') {
        setBook(null); setChapterId(''); setChapter(null); setShowVersePicker(false); clearSelection();
      } else if (state.fhmBibleStage === 'book') {
        if (historicalBook) setBook(historicalBook);
        setChapterId(''); setChapter(null); setShowVersePicker(false); clearSelection();
      } else if (state.fhmBibleStage === 'chapter') {
        if (historicalBook) setBook(historicalBook);
        if (state.chapterId) setChapterId(state.chapterId);
        setSelectedVerses(normalizeVerseNumbers(state.verses || [])); setShowVersePicker(true); setEditingVerses(null);
      } else if (state.fhmBibleStage === 'verse') {
        if (historicalBook) setBook(historicalBook);
        if (state.chapterId) setChapterId(state.chapterId);
        setSelectedVerses(normalizeVerseNumbers(state.verses || [])); setShowVersePicker(false); setEditingVerses(null);
      }
    };
    window.addEventListener('popstate', handleHistory);
    return () => window.removeEventListener('popstate', handleHistory);
  }, [chapterId]);

  const loadAnnotations = useCallback(async () => {
    if (!signedIn) return;
    const response = await fetch('/api/bible/annotations', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load private Bible notes.');
    setHighlights(data.highlights || []);
    setNotes(data.notes || []);
  }, [signedIn]);

  useEffect(() => {
    let legacy: Record<string, LegacyAnnotation> = {};
    try {
      legacy = JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
      if (!signedIn) setLegacyAnnotations(legacy);
      setFontSize(Math.min(30, Math.max(15, Number(localStorage.getItem(FONT_SIZE_KEY)) || 19)));
      const recent = JSON.parse(localStorage.getItem(RECENTS_KEY) || '[]');
      if (Array.isArray(recent)) setRecents(recent);
      if (!initialChapterId) {
        const savedReading = parseBibleReadingMemory(localStorage.getItem(BIBLE_READING_MEMORY_KEY));
        if (savedReading) {
          deepLinkRef.current = { ...savedReading, verses: [], focusVerse: savedReading.verse };
          if (savedReading.version !== initialVersion) setVersion(savedReading.version);
        }
      }
    } catch {}
    void (async () => {
      try {
        if (signedIn && Object.keys(legacy).length) {
          const entries = Object.entries(legacy).map(([key, value]) => ({ key, color: value.color, note: value.note }));
          for (let i = 0; i < entries.length; i += 100) {
            const response = await fetch('/api/bible/annotations', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'legacy-import', entries: entries.slice(i, i + 100) }),
            });
            if (!response.ok) throw new Error('Device notes are still on this device. Reload to retry syncing.');
          }
          if (entries.every(entry => parseDeviceReference(entry.key))) localStorage.removeItem(NOTES_KEY);
          setLegacyAnnotations({});
        }
        await loadAnnotations();
      } catch { setSyncError('Could not sync your Bible notes and highlights. Reload to try again.'); }
      finally { setSyncing(false); }
    })();
  }, [initialChapterId, initialVersion, loadAnnotations, signedIn]);

  useEffect(() => {
    const controller = new AbortController();
    window.history.replaceState({ ...window.history.state, fhmBibleStage: 'bible' }, '');
    setLoading(true);
    setBooks([]);
    setError('');
    setChapter(null);
    setBook(null);
    setChapterId('');
    clearSelection();
    fetch(`/api/bible/books?version=${version}&v=2`, { signal: controller.signal })
      .then(async response => { const json = await response.json(); if (!response.ok) throw new Error(json.error); return json; })
      .then(json => {
        if (controller.signal.aborted) return;
        const nextBooks: Book[] = json.data || [];
        setBooks(nextBooks);
        const deepLink = deepLinkRef.current;
        if (deepLink && deepLink.version === version) {
          const matchingBook = nextBooks.find(item => item.id === deepLink.bookId) || nextBooks.find(item => item.chapters?.some(candidate => candidate.id === deepLink.chapterId)) || nextBooks.find(item => deepLink.chapterId.startsWith(`${item.id}.`));
          if (!matchingBook) return;
          setBook(matchingBook);
          setChapterId(deepLink.chapterId);
          setSelectedVerses(deepLink.verses);
          setRestoreVerse(deepLink.focusVerse || deepLink.verses[0] || 0);
          setShowVersePicker(false);
          window.history.replaceState({ ...window.history.state, fhmBibleStage: 'bible' }, '');
          window.history.pushState({ ...window.history.state, fhmBibleStage: 'book', bookId: matchingBook?.id }, '');
          window.history.pushState({ ...window.history.state, fhmBibleStage: 'chapter', bookId: matchingBook?.id, chapterId: deepLink.chapterId, verses: deepLink.verses }, '');
          window.history.pushState({ ...window.history.state, fhmBibleStage: 'verse', bookId: matchingBook?.id, chapterId: deepLink.chapterId, verses: deepLink.verses }, '');
          deepLinkRef.current = null;
        }
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); };
  }, [version, retry]);

  useEffect(() => {
    if (!chapterId || !book) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/bible/chapter?version=${version}&chapter=${encodeURIComponent(chapterId)}`, { signal: controller.signal })
      .then(async response => { const json = await response.json(); if (!response.ok) throw new Error(json.error); return json; })
      .then(json => {
        if (controller.signal.aborted) return;
        setChapter(json.data);
        setRecents(previous => {
          const recent = { version, bookId: book.id, chapterId, label: json.data.reference };
          const next = [recent, ...previous.filter(item => item.chapterId !== chapterId)].slice(0, 6);
          try { localStorage.setItem(RECENTS_KEY, JSON.stringify(next)); } catch { /* Storage disabled */ }
          return next;
        });
        window.fumsData = window.fumsData || [];
        window.fums = window.fums || ((...args) => window.fumsData!.push(args));
        if (json.meta?.fumsToken) window.fums('trackView', json.meta.fumsToken);
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); };
  }, [book, chapterId, version]);

  useEffect(() => {
    const verse = restoreVerse;
    if (!chapter || showVersePicker || !verse) return;
    const timeout = setTimeout(() => {
      if (verse === 1) window.scrollTo(0, 0);
      else scriptureRef.current?.querySelector<HTMLElement>(`[data-verse-id$=".${verse}"]`)?.scrollIntoView({ block: 'center' });
      setRestoreVerse(0);
    }, 80);
    return () => clearTimeout(timeout);
  }, [chapter, restoreVerse, showVersePicker]);

  useEffect(() => {
    const root = scriptureRef.current;
    if (!root || !chapter || showVersePicker || typeof IntersectionObserver === 'undefined') return;
    const elements = [...root.querySelectorAll<HTMLElement>('[data-verse-id]')];
    if (!elements.length) return;

    const verseFromElement = (element: HTMLElement) => Number(element.dataset.verseId?.split('.').pop());
    const rememberClosestVerse = () => {
      const readingLine = window.innerHeight * 0.38;
      let closest: { verse: number; distance: number } | null = null;
      for (const element of elements) {
        const verse = verseFromElement(element);
        if (!Number.isInteger(verse) || verse < 1) continue;
        const rect = element.getBoundingClientRect();
        const distance = Math.abs(Math.max(rect.top, Math.min(readingLine, rect.bottom)) - readingLine);
        if (!closest || distance < closest.distance) closest = { verse, distance };
      }
      if (closest) rememberReading(closest.verse);
    };

    const visible = new Map<HTMLElement, IntersectionObserverEntry>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.set(entry.target as HTMLElement, entry);
        else visible.delete(entry.target as HTMLElement);
      }
      const readingLine = window.innerHeight * 0.38;
      const closest = [...visible.values()].sort((left, right) => Math.abs(left.boundingClientRect.top - readingLine) - Math.abs(right.boundingClientRect.top - readingLine))[0];
      if (closest) rememberReading(verseFromElement(closest.target as HTMLElement));
    }, { rootMargin: '-20% 0px -55% 0px' });

    elements.forEach(element => observer.observe(element));
    const handleVisibility = () => { if (document.visibilityState === 'hidden') rememberClosestVerse(); };
    window.addEventListener('pagehide', rememberClosestVerse);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      rememberClosestVerse();
      observer.disconnect();
      window.removeEventListener('pagehide', rememberClosestVerse);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [chapter, rememberReading, showVersePicker]);

  function clearSelection(message = '') {
    setSelectedVerses([]);
    setEditingVerses(null);
    setShowHighlightColors(false);
    setSelectionStatus(message);
  }

  function openBook(nextBook: Book) {
    setShowSaved(false);
    window.scrollTo(0, 0);
    setError('');
    setBook(nextBook);
    setChapterId(''); setChapter(null); setShowVersePicker(false); clearSelection();
    window.history.pushState({ ...window.history.state, fhmBibleStage: 'book', bookId: nextBook.id }, '');
  }

  function openChapter(nextChapterId: string) {
    setChapter(null); setChapterId(nextChapterId); setShowVersePicker(true); window.scrollTo(0, 0); clearSelection();
    window.history.pushState({ ...window.history.state, fhmBibleStage: 'chapter', bookId: book?.id, chapterId: nextChapterId, verses: [] }, '');
  }

  function openVerse(verse: number) {
    setRestoreVerse(verse); setSelectedVerses([verse]); setSelectionStatus(`Verse ${verse} selected.`); setShowVersePicker(false);
    rememberReading(verse);
    window.history.pushState({ ...window.history.state, fhmBibleStage: 'verse', bookId: book?.id, chapterId, verses: [verse] }, '');
  }

  function localKey(verses: number[]) {
    return `${version}:${chapterId}:${normalizeVerseNumbers(verses).join(',')}`;
  }

  function persistLegacy(next: Record<string, LegacyAnnotation>) {
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(next)); }
    catch { throw new Error('Could not save on this device. Check browser storage and try again.'); }
    setLegacyAnnotations(next);
  }

  function verseNumberFromTarget(target: EventTarget | null) {
    const element = (target as HTMLElement | null)?.closest?.('[data-verse-id]') as HTMLElement | null;
    const value = Number(element?.dataset.verseId?.split('.').pop());
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  function toggleVerse(verse: number) {
    if (editingVerses || annotationBusy) return;
    setShowHighlightColors(false);
    rememberReading(verse);
    const wasSelected = orderedSelection.includes(verse);
    const next = toggleVerseNumber(orderedSelection, verse);
    setSelectionStatus(`Verse ${verse} ${wasSelected ? 'deselected' : 'selected'}. ${next.length} ${next.length === 1 ? 'verse' : 'verses'} selected.`);
    setSelectedVerses(next);
  }

  function chooseVerse(event: React.MouseEvent<HTMLElement>) {
    const verse = verseNumberFromTarget(event.target);
    if (verse) toggleVerse(verse);
  }

  function chooseVerseWithKeyboard(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const verse = verseNumberFromTarget(event.target);
    if (!verse) return;
    event.preventDefault();
    toggleVerse(verse);
  }

  function changeFontSize(value: number) {
    const next = Math.min(30, Math.max(15, value));
    setFontSize(next);
    try { localStorage.setItem(FONT_SIZE_KEY, String(next)); } catch { setSelectionStatus('Text size changed for this visit only.'); }
  }

  function selectedVerseText() {
    const root = scriptureRef.current;
    if (!root || !chapter) return '';
    const selected = orderedSelection.map(number => {
      const source = root.querySelector<HTMLElement>(`[data-verse-id$=".${number}"]`);
      if (!source) return { number, text: '' };
      const clone = source.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.v').forEach(element => element.remove());
      return { number, text: clone.textContent?.replace(/\s+/g, ' ').trim() || '' };
    });
    return buildVerseSelectionText(chapter.reference, version, selected);
  }

  async function copySelection(successMessage = 'Selection copied.') {
    const text = selectedVerseText();
    if (!text) return;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const field = document.createElement('textarea');
      field.value = text; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field);
      try {
        field.select();
        if (!document.execCommand('copy')) throw new Error();
      } catch {
        setSelectionStatus('Could not copy the selection. Check clipboard permissions.');
        return;
      } finally { field.remove(); }
    }
    setSelectionStatus(successMessage);
  }

  async function shareSelection() {
    const text = selectedVerseText();
    if (!text) return;
    if (navigator.share) {
      try { await navigator.share({ title: `${chapter?.reference}:${selectedRange}`, text }); setSelectionStatus('Share sheet opened.'); return; }
      catch (reason) { if (reason instanceof DOMException && reason.name === 'AbortError') return; }
    }
    await copySelection('Sharing is unavailable here, so the selection was copied.');
  }

  async function applyHighlight(color: string) {
    if (!book || !chapter || orderedSelection.length === 0 || annotationBusy) return;
    setAnnotationBusy(true);
    setSelectionStatus('Saving highlight…');
    try {
      if (signedIn) {
        const response = await fetch('/api/bible/annotations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'highlight', version, bookId: book.id, chapterId, chapterReference: chapter.reference, verses: orderedSelection, color }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not save highlight.');
        setHighlights(data.highlights || []);
      } else {
        const next = { ...legacyAnnotations };
        for (const verse of orderedSelection) {
          const key = localKey([verse]);
          if (!color && !next[key]?.note) delete next[key];
          else next[key] = { note: next[key]?.note || '', color };
        }
        persistLegacy(next);
      }
      clearSelection(color ? (signedIn ? 'Highlight saved to your account' : 'Highlight saved on this device') : 'Highlight removed');
    } catch (reason) { setSelectionStatus(reason instanceof Error ? reason.message : 'Could not save highlight.'); }
    finally { setAnnotationBusy(false); }
  }

  function openNoteEditor() {
    const existing = notes.find(note => note.version === version && note.chapterId === chapterId && note.verseKey === verseKey);
    const legacy = legacyAnnotations[localKey(orderedSelection)];
    const currentNote = existing?.note || legacy?.note || '';
    setEditingVerses(orderedSelection);
    setNoteDraft(currentNote);
    setNoteInitial(currentNote);
    setShowDiscardPrompt(false);
  }

  function requestCloseNote() {
    if (noteDraft !== noteInitial) setShowDiscardPrompt(true);
    else setEditingVerses(null);
  }

  useEffect(() => {
    if (!editingVerses || noteDraft === noteInitial) return;
    const protectDraft = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', protectDraft);
    return () => window.removeEventListener('beforeunload', protectDraft);
  }, [editingVerses, noteDraft, noteInitial]);

  async function saveNote() {
    if (!book || !chapter || !editingVerses?.length || annotationBusy) return;
    const cleanNote = noteDraft.trim();
    if (!cleanNote) { setSelectionStatus('Write a note before saving.'); return; }
    setAnnotationBusy(true);
    try {
      if (signedIn) {
        const response = await fetch('/api/bible/annotations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'note', version, bookId: book.id, chapterId, chapterReference: chapter.reference, verses: editingVerses, note: cleanNote }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not save private note.');
        setNotes(previous => [data.note, ...previous.filter(item => item.id !== data.note.id && !(item.version === data.note.version && item.chapterId === data.note.chapterId && item.verseKey === data.note.verseKey))]);
      } else {
        const key = localKey(editingVerses);
        persistLegacy({ ...legacyAnnotations, [key]: { ...(legacyAnnotations[key] || { color: '', note: '' }), note: cleanNote } });
      }
      setEditingVerses(null);
      setShowDiscardPrompt(false);
      setSelectionStatus(`Private note saved for ${editingVerses.length} ${editingVerses.length === 1 ? 'verse' : 'verses'}.`);
    } catch (reason) { setSelectionStatus(reason instanceof Error ? reason.message : 'Could not save private note.'); }
    finally { setAnnotationBusy(false); }
  }

  useEffect(() => {
    const root = scriptureRef.current;
    if (!root || !chapterId) return;
    root.querySelectorAll<HTMLElement>('[data-verse-id]').forEach(element => {
      element.classList.remove('verse-highlight-yellow', 'verse-highlight-green', 'verse-highlight-blue', 'verse-highlight-pink', 'verse-selected');
      const verse = Number(element.dataset.verseId?.split('.').pop());
      if (!Number.isInteger(verse) || verse < 1) return;
      const savedColor = highlights.find(item => item.version === version && item.chapterId === chapterId && item.verse === verse)?.color || legacyAnnotations[`${version}:${chapterId}:${verse}`]?.color;
      if (savedColor && COLORS.includes(savedColor)) element.classList.add(`verse-highlight-${savedColor}`);
      const isSelected = orderedSelection.includes(verse);
      if (isSelected) element.classList.add('verse-selected');
      element.setAttribute('role', 'button');
      element.setAttribute('tabindex', '0');
      element.setAttribute('aria-pressed', String(isSelected));
      element.setAttribute('aria-label', `Verse ${verse}. ${element.textContent?.trim() || ''} ${savedColor ? COLOR_LABELS[savedColor] + '. ' : ''} ${isSelected ? 'Selected. ' : ''}Tap to ${isSelected ? 'deselect' : 'select'}.`);
    });
  }, [chapter, chapterId, highlights, legacyAnnotations, orderedSelection, version, showVersePicker]);

  const recentChapters = recents.filter(item => !item.version || item.version === version);
  const chapters = book?.chapters?.filter(item => item.number !== 'intro') || [];
  const chapterIndex = chapters.findIndex(item => item.id === chapterId);
  const filteredBooks = books.filter((item, index) =>
    (testament === 'ALL' || (testament === 'OT' ? index < 39 : index >= 39)) &&
    bookSearchKey([item.id, item.name, item.nameLong].join(' ')).includes(bookSearchKey(search))
  );
  const saved = signedIn ? highlights.filter(item => item.version === version) :
    Object.entries(legacyAnnotations).flatMap(([key, entry]) => {
      const parsed = parseDeviceReference(key);
      if (!entry.color || parsed?.version !== version) return [];
      return [{ chapterId: parsed.chapterId, verse: parsed.verses[0], color: entry.color }];
    }).reverse();

  function readPassage(id: string, verse = 1) {
    const target = books.find(item => item.chapters?.some(candidate => candidate.id === id));
    if (!target || annotationBusy) return;
    if (editingVerses) { requestCloseNote(); return; }
    if (id === chapterId && chapter) {
      setShowSaved(false);
      clearSelection();
      setRestoreVerse(verse);
      if (showVersePicker) {
        setShowVersePicker(false);
        window.history.pushState({ ...window.history.state, fhmBibleStage: 'verse', verses: [] }, '');
      }
      return;
    }
    openBook(target);
    setChapterId(id);
    setRestoreVerse(verse);
    const state = { ...window.history.state, bookId: target.id, chapterId: id, verses: [] };
    window.history.pushState({ ...state, fhmBibleStage: 'chapter' }, '');
    window.history.pushState({ ...state, fhmBibleStage: 'verse' }, '');
  }

  useEffect(() => {
    if (!selectionStatus) return;
    const timeout = setTimeout(() => setSelectionStatus(''), 3500);
    return () => clearTimeout(timeout);
  }, [selectionStatus]);

  return <div className="bible-live-page" style={{ '--reading-size': `${fontSize}px` } as React.CSSProperties}>
    <header className="bible-live-header">
      <Link href={returnTo} onClick={event => { if (editingVerses && noteDraft !== noteInitial) { event.preventDefault(); requestCloseNote(); } }} aria-label={returnTo === '/profile/bible-notes' ? 'Back to Bible Notes' : 'Close Bible'}>×</Link>
      <div><strong>Bible</strong><span>{BIBLE_VERSIONS[version].name}</span></div>
      <button onClick={() => { if (editingVerses && noteDraft !== noteInitial) { requestCloseNote(); return; } setLoading(false); if (books.length) setError(''); setShowSaved(false); setSearch(''); setBook(null); setChapter(null); setChapterId(''); setShowVersePicker(false); clearSelection(); window.scrollTo(0, 0); window.history.replaceState({ ...window.history.state, fhmBibleStage: 'bible' }, ''); }}>Books</button>
    </header>

    <div className="bible-live-versions" aria-label="Bible translation">
      {(Object.keys(BIBLE_VERSIONS) as BibleVersion[]).map(item => <button key={item} className={item === version ? 'active' : ''} aria-pressed={item === version} onClick={() => { if (editingVerses && noteDraft !== noteInitial) requestCloseNote(); else { setSearch(''); setVersion(item); } }}>{item}</button>)}
    </div>

    <div className="bible-reader-tools">
      <button aria-expanded={showSaved} onClick={() => { setShowSaved(!showSaved); setShowAppearance(false); }}>Highlights ({saved.length})</button>
      <button onClick={() => setShowAppearance(value => !value)} aria-expanded={showAppearance} aria-controls="bible-font-control">Aa <span>Text size</span></button>
      {showAppearance && <div id="bible-font-control" className="bible-font-control">
        <button type="button" onClick={() => changeFontSize(fontSize - 1)} disabled={fontSize <= 15} aria-label="Decrease scripture text size">A−</button>
        <input type="range" min="15" max="30" step="1" value={fontSize} onChange={event => changeFontSize(Number(event.target.value))} aria-label="Scripture text size" />
        <button type="button" onClick={() => changeFontSize(fontSize + 1)} disabled={fontSize >= 30} aria-label="Increase scripture text size">A+</button>
        <output aria-live="polite">{fontSize}px</output>
      </div>}
    </div>

    {syncError && <p role="alert">{syncError}</p>}
    {showSaved && <section className="saved-passages" aria-label="Saved highlights">
      <h2>Highlights · {version}</h2>
      {syncing ? <p>Loading highlights…</p> : !saved.length && !syncError ? <p>Tap a verse and choose Highlight to save it here.</p> :
        saved.map(item => {
          const [id, number] = item.chapterId.split('.');
          const label = books.find(candidate => candidate.id === id)?.name || id;
          return <button key={item.chapterId + ':' + item.verse} onClick={() => readPassage(item.chapterId, item.verse)}>
            <span className={'color-' + item.color} aria-label={item.color} /><bdi>{label}</bdi> {number}:{item.verse}
          </button>;
        })}
    </section>}
    {selectionStatus && <p className={selectionStatus.startsWith('Verse ') ? 'sr-only' : 'reading-feedback'} role="status">{selectionStatus}</p>}
    {loading && <LoadingLines label="Loading Scripture" />}
    {error && <div className="bible-live-error" role="alert"><strong>{version} is temporarily unavailable</strong><span>{error === 'API_BIBLE_KEY is not configured' ? 'Choose AVD above to continue reading. The English Bible service still needs its server credential.' : error}</span><button onClick={() => setRetry(value => value + 1)}>Reload books</button></div>}

    {!book && !loading && !error && <section className="bible-live-books">
      <div className="bible-section-heading"><h1>Books</h1><input type="search" aria-label="Search books" placeholder="Search books" dir="auto" value={search} onChange={event => setSearch(event.target.value)} /></div>
      <div className="bible-testament-tabs" aria-label="Filter Bible books">{(['ALL','OT','NT'] as const).map(item => <button className={testament === item ? 'active' : ''} aria-pressed={testament === item} key={item} onClick={() => setTestament(item)}>{item === 'ALL' ? 'All' : item === 'OT' ? 'Old Testament' : 'New Testament'}</button>)}</div>
      <div className="bible-book-grid">{filteredBooks.map(item => <button key={item.id} dir="auto" onClick={() => openBook(item)}>{item.nameLong || item.name}<span aria-hidden="true">›</span></button>)}</div>
      {!filteredBooks.length && <p>No matching books in this section.</p>}
      {recentChapters.length > 0 && <div className="bible-recents"><h2>Recently read</h2>{recentChapters.map(recent => <button key={recent.chapterId} onClick={() => readPassage(recent.chapterId)}>{recent.label}</button>)}</div>}
    </section>}

    {book && !chapterId && <section className="bible-live-picker">
      <button className="bible-inline-back" aria-label="Back to Bible books" onClick={() => window.history.back()}><span aria-hidden="true">‹</span> Books</button>
      <p className="page-kicker">Choose a chapter</p><h1 dir="auto">{book.nameLong || book.name}</h1>
      <div className="bible-chapter-list">{chapters.map(item => <button key={item.id} onClick={() => openChapter(item.id)}><span aria-label={`Chapter ${item.number}`}>{item.number}</span></button>)}</div>
    </section>}

    {chapter && showVersePicker && <section className="bible-live-picker">
      <button className="bible-inline-back" aria-label={`Back to chapters in ${book?.nameLong || book?.name}`} onClick={() => window.history.back()}><span aria-hidden="true">‹</span> Chapters</button>
      <p className="page-kicker">Choose where to begin</p><h1>Select a verse</h1>
      <button className="read-whole" onClick={() => readPassage(chapterId)}>Read full chapter</button>
      <div className="bible-verse-grid">{Array.from({ length: chapter.verseCount }, (_, index) => index + 1).map(verse => <button key={verse} onClick={() => openVerse(verse)}>{verse}</button>)}</div>
    </section>}

    {chapter && !showVersePicker && <section className="bible-live-reader">
      <button className="bible-inline-back" aria-label="Back to verse selection" onClick={() => { if (editingVerses) requestCloseNote(); else window.history.back(); }}><span aria-hidden="true">‹</span> Verses</button>
      <p className="page-kicker">Tap any verse to select one or more</p><h1 dir="auto">{chapter.reference}</h1>
      {orderedSelection.length > 0 && <div className="bible-selection-toolbar" role="toolbar" aria-label={`${orderedSelection.length} ${orderedSelection.length === 1 ? 'verse' : 'verses'} selected`}>
        <div className="bible-selection-summary"><span className="bible-selection-check" aria-hidden="true">✓</span><div><strong>{orderedSelection.length} {orderedSelection.length === 1 ? 'verse' : 'verses'}</strong><small><bdi dir="auto">{chapter.reference}</bdi><span dir="ltr">:{selectedRange}</span></small></div></div>
        <div className="bible-selection-actions">
          <button type="button" aria-expanded={showHighlightColors} onClick={() => setShowHighlightColors(value => !value)}>Highlight</button>
          <button type="button" disabled={syncing || annotationBusy} onClick={openNoteEditor}>Note</button>
          <button type="button" onClick={() => copySelection()}>Copy</button>
          <button type="button" onClick={shareSelection}>Share</button>
          <button type="button" className="clear" onClick={() => clearSelection('Selection cancelled.')}>Done</button>
        </div>
        {showHighlightColors && <div className="bible-toolbar-colors" aria-label="Highlight selected verses">{COLORS.map(color => <button type="button" key={color || 'none'} className={`color-${color || 'none'}`} disabled={annotationBusy || syncing} onClick={() => void applyHighlight(color)} aria-label={COLOR_LABELS[color]} />)}</div>}
      </div>}
      <div ref={scriptureRef} className="eb-container bible-scripture" dir={version === 'AVD' ? 'rtl' : 'ltr'} aria-label={`${chapter.reference}. Tap verses to select more than one.`} onClick={chooseVerse} onKeyDown={chooseVerseWithKeyboard} lang={version === 'AVD' ? 'ar' : 'en'}><ChapterText html={chapter.content} /></div>
      <nav className="chapter-nav" aria-label="Chapter navigation">
        <button disabled={chapterIndex <= 0} onClick={() => readPassage(chapters[chapterIndex - 1].id)}>Previous chapter</button>
        <button disabled={chapterIndex < 0 || chapterIndex >= chapters.length - 1} onClick={() => readPassage(chapters[chapterIndex + 1].id)}>Next chapter</button>
      </nav>
      <div className="bible-copyright">{chapter.copyright}</div>
      {editingVerses && <aside className="bible-note-sheet" role="dialog" aria-modal="true" aria-labelledby="bible-note-title">
        <strong id="bible-note-title">{chapter.reference}:{formatVerseRanges(editingVerses)}</strong>
        <button className="bible-note-close" onClick={requestCloseNote} aria-label="Close private note">×</button>
        <p>One private note for {editingVerses.length} {editingVerses.length === 1 ? 'verse' : 'verses'}</p>
        <label className="sr-only" htmlFor="bible-private-note">Private note for selected verses</label>
        <textarea id="bible-private-note" value={noteDraft} onChange={event => setNoteDraft(event.target.value)} placeholder="Add a private note…" maxLength={2000} autoFocus />
        <div className="bible-note-actions"><button type="button" disabled={annotationBusy || !noteDraft.trim()} onClick={() => void saveNote()}>{annotationBusy ? 'Saving…' : 'Save note'}</button><button type="button" disabled={annotationBusy} onClick={requestCloseNote}>Close</button></div>
        <small>{signedIn ? 'Private to your signed-in account' : 'Saved only on this device until you sign in'}</small>
        {showDiscardPrompt && <div className="bible-note-discard" role="alertdialog" aria-labelledby="discard-note-title"><strong id="discard-note-title">Save your changes?</strong><p>This note has unsaved changes.</p><div><button type="button" disabled={annotationBusy || !noteDraft.trim()} onClick={() => void saveNote()}>Save</button><button type="button" onClick={() => { setEditingVerses(null); setShowDiscardPrompt(false); }}>Discard</button><button type="button" onClick={() => setShowDiscardPrompt(false)}>Cancel</button></div></div>}
      </aside>}
    </section>}
  </div>;
}
