import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  ExternalLink,
  Feather,
  Heart,
  Italic,
  LockKeyhole,
  Music2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { RichText } from './RichText';
import {
  emptyStoryEntry,
  storyEntrySchema,
  storyLibraryRpc,
  type StoryEntry,
} from './storyApi';
import { clampPage, splitLetterPages } from './storyUtils';

const STORY_ROOM_URL = './assets/images/story-room.png';

interface StorySearch {
  story: boolean;
  book: string;
  page: number;
  batch: number;
  q: string;
  date: string;
}

export function OurStoryModal({ onClose }: { onClose: () => void }) {
  const [passwordInput, setPasswordInput] = useState('');
  const [unlockedKey, setUnlockedKey] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [openingBook, setOpeningBook] = useState<'letter' | 'song' | null>(null);
  const [closingBook, setClosingBook] = useState(false);
  const [bookOpened, setBookOpened] = useState(false);
  const [unsealed, setUnsealed] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StoryEntry | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [deletingEntry, setDeletingEntry] = useState<StoryEntry | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [turnDir, setTurnDir] = useState(0);

  const swipeStartX = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const search = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const queryClient = useQueryClient();

  const bookKind: 'letter' | 'song' = search.book === 'song' ? 'song' : 'letter';
  const offset = Math.max(0, Math.trunc(search.batch)) * 100;

  const listQuery = useQuery({
    queryKey: ['story', unlockedKey, bookKind, search.q, search.date, offset],
    queryFn: () =>
      storyLibraryRpc(unlockedKey, 'list', {
        kind: bookKind,
        search: search.q,
        date: search.date,
        offset,
      }),
    enabled: Boolean(unlockedKey),
    retry: false,
  });

  const pages = (listQuery.data?.entries ?? []).flatMap((entry) =>
    bookKind === 'letter'
      ? splitLetterPages(entry.content).map((text, part) => ({
          entry,
          text,
          part,
        }))
      : [{ entry, text: entry.content, part: 0 }],
  );

  const activePageIndex = clampPage(search.page, pages.length);
  const activePage = pages[activePageIndex];

  function goToPage(nextIndex: number) {
    setTurnDir(nextIndex > activePageIndex ? 1 : -1);
    setUnsealed(false);
    void navigate({
      search: (prev: StorySearch) => ({ ...prev, page: clampPage(nextIndex, pages.length) }),
      replace: true,
    });
  }

  const checkPasswordMutation = useMutation({
    mutationFn: () => storyLibraryRpc(passwordInput, 'check'),
    onSuccess: () => {
      setUnlockedKey(passwordInput);
      setPasswordInput('');
      setErrorMessage('');
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  const saveEntryMutation = useMutation({
    mutationFn: async (entry: StoryEntry) => {
      const parsed = storyEntrySchema.parse(entry);
      return storyLibraryRpc(unlockedKey, 'save', parsed);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['story'] });
      setEditingEntry(null);
      setStatusMessage('Your memory is safely tucked away.');
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  const deleteEntryMutation = useMutation({
    mutationFn: (id: string) => storyLibraryRpc(unlockedKey, 'delete', { id }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['story'] });
      setDeletingEntry(null);
      setStatusMessage('Memory removed.');
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  function openBook(kind: 'letter' | 'song') {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBookOpened(true);
    } else {
      setOpeningBook(kind);
    }
    setUnsealed(false);
    setStatusMessage('');
    void navigate({
      search: (prev: StorySearch) => ({
        ...prev,
        book: kind,
        page: prev.book === kind ? prev.page : 0,
        q: prev.book === kind ? prev.q : '',
        date: prev.book === kind ? prev.date : '',
        batch: prev.book === kind ? prev.batch : 0,
      }),
      replace: true,
    });
  }

  function wrapSelection(marker: string) {
    if (!editingEntry) return;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? editingEntry.content.length;
    const end = el?.selectionEnd ?? start;
    setEditingEntry({
      ...editingEntry,
      content:
        editingEntry.content.slice(0, start) +
        marker +
        editingEntry.content.slice(start, end) +
        marker +
        editingEntry.content.slice(end),
    });
  }

  const isMutating = saveEntryMutation.isPending || deleteEntryMutation.isPending;

  return (
    <section
      className={`story-world ${unlockedKey ? 'entered' : ''}`}
      aria-label="Our shared library"
    >
      <img
        className="story-room"
        src={STORY_ROOM_URL}
        width={1792}
        height={1008}
        fetchPriority="high"
        alt="A candlelit library with walnut shelves, blush curtains and flowers"
      />
      <div className="story-vignette" />
      <div className="story-petals" aria-hidden="true">
        {Array.from({ length: 12 }, (_, idx) => (
          <i
            key={idx}
            style={{
              left: `${idx * 8.4}%`,
              animationDelay: `-${idx * 1.6}s`,
              animationDuration: `${14 + (idx % 5)}s`,
            }}
          />
        ))}
      </div>

      <header className="story-header">
        <button onClick={onClose} className="story-button subtle">
          <ArrowLeft size={16} /> Back to our universe
        </button>
        <span>
          OUR STORY <Heart size={12} />
        </span>
        <span className="story-header-note">A LITTLE WORLD, JUST FOR US</span>
      </header>

      {!unlockedKey ? (
        <div className="story-gate">
          <div className="gate-ornament">✧</div>
          <p className="story-eyebrow">SOME PLACES BELONG ONLY TO US</p>
          <h1>Our Story</h1>
          <p className="story-subtitle">
            Every word, every melody.
            <br />
            A little piece of forever.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              checkPasswordMutation.mutate();
            }}
          >
            <div className="story-password">
              <LockKeyhole size={17} />
              <input
                aria-label="Story password"
                type="password"
                placeholder="The key to our little world"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
              />
              <button
                className="story-button gold"
                disabled={checkPasswordMutation.isPending}
              >
                {checkPasswordMutation.isPending ? 'Opening…' : 'Enter'}{' '}
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
          {errorMessage && (
            <p className="story-error" role="alert">
              {errorMessage}
            </p>
          )}
          <p className="gate-footnote">
            A door to the things we never want to forget.
          </p>
        </div>
      ) : !bookOpened ? (
        <main className="story-shelf">
          <p className="story-eyebrow">OUR SHARED LIBRARY</p>
          <h1>
            Where our hearts
            <br />
            <em>leave their stories.</em>
          </h1>
          <p className="story-subtitle">
            Two books. A thousand little ways to say “us”.
          </p>
          <div className="physical-books">
            {(['letter', 'song'] as const).map((kind, index) => (
              <button
                key={kind}
                className={`physical-book ${kind} ${
                  openingBook === kind ? 'opening-book' : ''
                }`}
                onAnimationEnd={() => {
                  if (openingBook === kind) {
                    setOpeningBook(null);
                    setBookOpened(true);
                  }
                }}
                onClick={() => openBook(kind)}
                aria-label={kind === 'letter' ? 'Open Our Words' : 'Open Our Melodies'}
              >
                <span className="book-spine" />
                <span className="book-paper-edge" />
                <span className="book-cover">
                  <span className="cover-frame" />
                  <span className="cover-small">
                    OUR SHARED LIBRARY · VOL. 0{index + 1}
                  </span>
                  <span className="cover-symbol">
                    {kind === 'letter' ? (
                      <Feather size={36} strokeWidth={1} />
                    ) : (
                      <Music2 size={36} strokeWidth={1} />
                    )}
                  </span>
                  <span className="cover-title">
                    Our
                    <br />
                    {kind === 'letter' ? 'Words' : 'Melodies'}
                  </span>
                  <span className="cover-line" />
                  <span className="cover-description">
                    {kind === 'letter'
                      ? 'Letters from the heart'
                      : 'Songs that sound like us'}
                  </span>
                  <span className="cover-heart">♡</span>
                </span>
                <span className="book-ribbon" />
              </button>
            ))}
          </div>
          <p className="shelf-hint">
            <BookOpen size={15} /> Choose a book. Stay a little while.
          </p>
          <div className="story-bottom">
            ✦ <span>Every page is a place to find each other.</span> ✦
          </div>
        </main>
      ) : (
        <main
          className={`story-reading ${closingBook ? 'closing-book' : ''}`}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && closingBook) {
              setClosingBook(false);
              setBookOpened(false);
            }
          }}
        >
          <div className="reading-toolbar">
            <button
              className="story-button"
              onClick={() => {
                if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                  setBookOpened(false);
                } else {
                  setClosingBook(true);
                }
                setEditingEntry(null);
              }}
            >
              <ArrowLeft size={14} /> Bookshelf
            </button>
            <span className="reading-title">
              {bookKind === 'letter' ? 'Our Words' : 'Our Melodies'}
            </span>
            <button
              className="story-button gold"
              onClick={() => {
                setEditingEntry(emptyStoryEntry(bookKind));
                setPreviewMode(false);
                setErrorMessage('');
              }}
            >
              <Plus size={15} />
              {bookKind === 'letter' ? 'Add New Letter' : 'Add Song'}
            </button>
          </div>

          <div className="story-filters">
            <label className="story-search">
              <Search size={15} />
              <input
                aria-label="Search collection"
                placeholder={
                  bookKind === 'letter' ? 'Find a word, a memory…' : 'Find a song…'
                }
                value={search.q}
                onChange={(e) =>
                  void navigate({
                    search: (prev: StorySearch) => ({
                      ...prev,
                      q: e.target.value,
                      page: 0,
                      batch: 0,
                    }),
                    replace: true,
                  })
                }
              />
            </label>
            <input
              aria-label="Filter by date"
              type="date"
              value={search.date}
              onChange={(e) =>
                void navigate({
                  search: (prev: StorySearch) => ({
                    ...prev,
                    date: e.target.value,
                    page: 0,
                    batch: 0,
                  }),
                  replace: true,
                })
              }
            />
            {(search.q || search.date) && (
              <button
                className="story-button subtle"
                onClick={() =>
                  void navigate({
                    search: (prev: StorySearch) => ({
                      ...prev,
                      q: '',
                      date: '',
                      page: 0,
                      batch: 0,
                    }),
                    replace: true,
                  })
                }
              >
                Clear filters
              </button>
            )}
          </div>

          {listQuery.isPending ? (
            <div className="story-status">Opening the pages…</div>
          ) : listQuery.isError ? (
            <div className="story-status" role="alert">
              The collection couldn’t be opened.
              <button
                className="story-button"
                onClick={() => void listQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : (
            <div
              className={`open-book ${bookKind}`}
              onPointerDown={(e) => {
                swipeStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (
                  swipeStartX.current !== null &&
                  Math.abs(e.clientX - swipeStartX.current) > 65
                ) {
                  goToPage(
                    activePageIndex + (e.clientX < swipeStartX.current ? 1 : -1),
                  );
                }
                swipeStartX.current = null;
              }}
            >
              <div className="book-binding" />
              <article className="paper-page page-left">
                <span className="page-eyebrow">
                  {bookKind === 'letter' ? 'WORDS WE KEEP' : 'THE SOUNDTRACK OF US'}
                </span>
                <h2>
                  {activePage?.entry.title ??
                    (bookKind === 'letter'
                      ? 'The first page is yours.'
                      : 'A melody is waiting.')}
                </h2>
                {activePage ? (
                  <>
                    <div className="page-divider">✧</div>
                    {bookKind === 'song' ? (
                      <div className="song-art">
                        {activePage.entry.artwork_url ? (
                          <img
                            src={activePage.entry.artwork_url}
                            alt={`${activePage.entry.title} official video artwork`}
                            width={480}
                            height={360}
                            loading="lazy"
                          />
                        ) : (
                          <Music2 size={70} />
                        )}
                        <span className="record-center">♪</span>
                      </div>
                    ) : (
                      <button
                        className={`letter-envelope ${unsealed ? 'unsealed' : ''}`}
                        onClick={() => setUnsealed(true)}
                        aria-label="Open letter envelope"
                      >
                        <span className="envelope-flap" />
                        <span className="wax-seal">♡</span>
                        <span>
                          {unsealed
                            ? 'A little piece of my heart'
                            : 'Break the seal, love'}
                        </span>
                      </button>
                    )}
                    <p className="page-author">
                      {bookKind === 'song'
                        ? activePage.entry.artist
                        : `With love, ${activePage.entry.contributor}`}
                    </p>
                    <p className="page-date">
                      {activePage.entry.created_at
                        ? new Date(activePage.entry.created_at).toLocaleString(
                            'en-GB',
                            { dateStyle: 'long', timeStyle: 'short' },
                          )
                        : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="empty-ornament">
                      <Feather size={45} strokeWidth={1} />
                    </div>
                    <p>
                      Some feelings deserve a page of their own.
                      <br />
                      Write the first letter to begin our collection.
                    </p>
                    <button
                      className="paper-button"
                      onClick={() => setEditingEntry(emptyStoryEntry(bookKind))}
                    >
                      {bookKind === 'letter'
                        ? 'Write our first letter'
                        : 'Add our first song'}
                      <ArrowRight size={14} />
                    </button>
                  </>
                )}
                <span className="page-corner">♡</span>
              </article>

              <article
                className={`paper-page page-right turn-${turnDir}`}
                key={`${activePage?.entry.id}-${activePageIndex}-${turnDir}`}
              >
                <span className="page-eyebrow">
                  {activePage?.entry.status === 'draft'
                    ? 'SHARED DRAFT · VISIBLE TO EVERYONE WITH THE KEY'
                    : bookKind === 'letter'
                      ? 'A LETTER, A LITTLE FOREVER'
                      : 'A MEMORY IN A MELODY'}
                </span>
                {activePage ? (
                  <>
                    <div
                      className={`letter-body ${
                        bookKind === 'letter' && !unsealed ? 'sealed' : ''
                      }`}
                    >
                      <RichText
                        text={
                          activePage.text ||
                          'A song for the moments words cannot hold.'
                        }
                      />
                    </div>
                    {bookKind === 'letter' && !unsealed && (
                      <p className="seal-prompt">
                        Open the envelope to unfold this letter.
                      </p>
                    )}
                    {bookKind === 'song' && activePage.entry.listening_url && (
                      <a
                        className="paper-button"
                        href={activePage.entry.listening_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Listen on{' '}
                        {activePage.entry.listening_url.includes('spotify')
                          ? 'Spotify'
                          : 'YouTube'}
                        <ExternalLink size={14} />
                      </a>
                    )}
                    <p className="page-author">
                      {bookKind === 'song'
                        ? `Added with love by ${activePage.entry.contributor}`
                        : 'Forever tucked between these pages.'}
                    </p>
                    <div className="page-actions">
                      <button
                        aria-label="Edit entry"
                        onClick={() => {
                          setEditingEntry(activePage.entry);
                          setPreviewMode(false);
                          setErrorMessage('');
                        }}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        aria-label="Delete entry"
                        onClick={() => setDeletingEntry(activePage.entry)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3>
                      Our story is still
                      <br />
                      being written.
                    </h3>
                    <p className="empty-message">
                      No made-up letters. Just space for your real memories.
                    </p>
                  </>
                )}
                <span className="page-number">
                  {String(activePageIndex + 1).padStart(2, '0')}
                </span>
              </article>
            </div>
          )}

          <div className="page-navigation">
            <button
              className="story-button"
              aria-label="Previous page"
              disabled={activePageIndex === 0}
              onClick={() => goToPage(activePageIndex - 1)}
            >
              <ArrowLeft size={16} />
            </button>
            <span>
              {pages.length
                ? `${activePageIndex + 1} / ${pages.length}`
                : 'The beginning of our story'}
              <small>Drag or swipe to turn a page</small>
            </span>
            <button
              className="story-button"
              aria-label="Next page"
              disabled={activePageIndex >= pages.length - 1}
              onClick={() => goToPage(activePageIndex + 1)}
            >
              <ArrowRight size={16} />
            </button>
          </div>

          {(listQuery.data?.total ?? 0) > 100 && (
            <div className="page-navigation">
              <button
                className="story-button"
                disabled={!offset}
                onClick={() =>
                  void navigate({
                    search: (prev: StorySearch) => ({
                      ...prev,
                      batch: prev.batch - 1,
                      page: 0,
                    }),
                    replace: true,
                  })
                }
              >
                Earlier entries
              </button>
              <button
                className="story-button"
                disabled={offset + 100 >= (listQuery.data?.total ?? 0)}
                onClick={() =>
                  void navigate({
                    search: (prev: StorySearch) => ({
                      ...prev,
                      batch: prev.batch + 1,
                      page: 0,
                    }),
                    replace: true,
                  })
                }
              >
                More entries
              </button>
            </div>
          )}

          {bookKind === 'song' && (
            <p className="collection-note">
              These are starter songs. Add the melodies that become your
              memories.
              <br />
              Artwork is from official videos; music opens at its official
              destination.
            </p>
          )}
          <p className="shared-notice">
            One shared collection. Anyone with the key can edit every memory.
            Drafts are shared, not private.
          </p>
          {statusMessage && (
            <p role="status" className="story-success">
              <Check size={14} />
              {statusMessage}
            </p>
          )}
        </main>
      )}

      {editingEntry && (
        <div className="story-modal">
          <section
            role="dialog"
            aria-modal="true"
            aria-label={
              editingEntry.kind === 'letter' ? 'Letter editor' : 'Song editor'
            }
            className="story-editor"
          >
            <header>
              <h2>
                {previewMode
                  ? 'A little preview'
                  : editingEntry.kind === 'letter'
                    ? 'Words from the heart'
                    : 'A melody to remember'}
              </h2>
              <button
                aria-label="Close editor"
                onClick={() => setEditingEntry(null)}
                disabled={isMutating}
              >
                <X size={20} />
              </button>
            </header>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setErrorMessage('');
                saveEntryMutation.mutate({ ...editingEntry, status: 'published' });
              }}
            >
              {previewMode ? (
                <div className="editor-preview">
                  <h3>{editingEntry.title || 'Your title'}</h3>
                  <RichText text={editingEntry.content} />
                </div>
              ) : (
                <>
                  <label>
                    Title
                    <input
                      required
                      maxLength={200}
                      value={editingEntry.title}
                      onChange={(e) =>
                        setEditingEntry({
                          ...editingEntry,
                          title: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    Your name
                    <input
                      required
                      maxLength={100}
                      value={editingEntry.contributor}
                      onChange={(e) =>
                        setEditingEntry({
                          ...editingEntry,
                          contributor: e.target.value,
                        })
                      }
                    />
                  </label>
                  {editingEntry.kind === 'song' && (
                    <>
                      <label>
                        Artist
                        <input
                          required
                          value={editingEntry.artist}
                          onChange={(e) =>
                            setEditingEntry({
                              ...editingEntry,
                              artist: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Official Spotify or YouTube link
                        <input
                          type="url"
                          required
                          value={editingEntry.listening_url}
                          onChange={(e) =>
                            setEditingEntry({
                              ...editingEntry,
                              listening_url: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Artwork URL (optional)
                        <input
                          type="url"
                          value={editingEntry.artwork_url}
                          onChange={(e) =>
                            setEditingEntry({
                              ...editingEntry,
                              artwork_url: e.target.value,
                            })
                          }
                        />
                      </label>
                    </>
                  )}
                  <label>
                    {editingEntry.kind === 'letter'
                      ? 'Your letter'
                      : 'The memory behind this song'}
                    <div className="rich-toolbar">
                      <button
                        type="button"
                        aria-label="Bold selected text"
                        onClick={() => wrapSelection('**')}
                      >
                        <Bold size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Italic selected text"
                        onClick={() => wrapSelection('*')}
                      >
                        <Italic size={15} />
                      </button>
                      <span>Select text to add emphasis</span>
                    </div>
                    <textarea
                      aria-label={
                        editingEntry.kind === 'letter'
                          ? 'Your letter'
                          : 'The memory behind this song'
                      }
                      ref={textareaRef}
                      rows={editingEntry.kind === 'letter' ? 8 : 3}
                      value={editingEntry.content}
                      onChange={(e) =>
                        setEditingEntry({
                          ...editingEntry,
                          content: e.target.value,
                        })
                      }
                    />
                  </label>
                </>
              )}

              {errorMessage && (
                <p role="alert" className="story-error">
                  {errorMessage}
                </p>
              )}

              <footer>
                <button
                  className="story-button"
                  type="button"
                  onClick={() => setPreviewMode(!previewMode)}
                >
                  {previewMode ? 'Back to editing' : 'Preview'}
                </button>
                {editingEntry.kind === 'letter' && (
                  <button
                    type="button"
                    className="story-button"
                    disabled={isMutating}
                    onClick={() =>
                      saveEntryMutation.mutate({ ...editingEntry, status: 'draft' })
                    }
                  >
                    Save Shared Draft
                  </button>
                )}
                <button className="story-button gold" disabled={isMutating}>
                  {saveEntryMutation.isPending
                    ? 'Saving…'
                    : editingEntry.kind === 'letter'
                      ? 'Publish'
                      : 'Save Song'}
                </button>
              </footer>
              <p className="shared-notice">
                No private drafts: this library is shared by everyone with its
                key.
              </p>
            </form>
          </section>
        </div>
      )}

      {deletingEntry && (
        <div className="story-modal">
          <section
            className="story-editor delete-dialog"
            role="alertdialog"
            aria-label="Delete memory"
          >
            <h2>Let this memory go?</h2>
            <p>“{deletingEntry.title}” will be removed for everyone.</p>
            {errorMessage && <p role="alert">{errorMessage}</p>}
            <footer>
              <button
                className="story-button"
                onClick={() => setDeletingEntry(null)}
                disabled={isMutating}
              >
                Keep it
              </button>
              <button
                className="story-button gold"
                onClick={() => {
                  if (deletingEntry.id) {
                    deleteEntryMutation.mutate(deletingEntry.id);
                  }
                }}
                disabled={isMutating}
              >
                {isMutating ? 'Removing…' : 'Delete memory'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
