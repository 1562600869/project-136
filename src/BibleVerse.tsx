import { useState, FormEvent } from 'react';
import './BibleVerse.css';

/** Shape of a single verse returned by bible-api.com */
interface BibleVerse {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

/** Shape of the API response from bible-api.com */
interface BibleApiResponse {
  reference: string;
  verses: BibleVerse[];
  text: string;
  translation_id: string;
  translation_name: string;
  translation_note: string;
}

type Status = 'idle' | 'loading' | 'success' | 'error';

/**
 * BibleVerse component
 * Allows users to search for Bible verses by reference (e.g. "John 3:16")
 * and displays the fetched content from the free bible-api.com API.
 */
export default function BibleVerse() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [data, setData] = useState<BibleApiResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) {
      setStatus('error');
      setErrorMsg('Please enter a Bible reference (e.g. "John 3:16").');
      return;
    }

    setStatus('loading');
    setData(null);
    setErrorMsg('');

    try {
      const res = await fetch(
        `https://bible-api.com/${encodeURIComponent(trimmed)}?translation=kjv`
      );

      if (!res.ok) {
        if (res.status === 404) {
          setStatus('error');
          setErrorMsg(
            `No results found for "${trimmed}". Please check the book name, chapter, and verse.`
          );
          return;
        }
        throw new Error(`API responded with status ${res.status}`);
      }

      const json: BibleApiResponse = await res.json();

      if (!json.verses || json.verses.length === 0) {
        setStatus('error');
        setErrorMsg(
          `No verses found for "${trimmed}". Try a different reference.`
        );
        return;
      }

      setData(json);
      setStatus('success');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred.';
      setStatus('error');
      setErrorMsg(
        `Network error: ${message}. Please check your connection and try again.`
      );
    }
  };

  const handleClear = () => {
    setQuery('');
    setStatus('idle');
    setData(null);
    setErrorMsg('');
  };

  return (
    <div className="bible-verse">
      <h1 className="bible-verse__title">Bible Verse Lookup</h1>
      <p className="bible-verse__subtitle">
        Enter a reference like <code>John 3:16</code>, <code>Psalm 23:1</code>,
        or <code>Romans 8:28</code>
      </p>

      <form className="bible-verse__form" onSubmit={handleSearch}>
        <input
          className="bible-verse__input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. John 3:16"
          aria-label="Bible reference"
        />
        <button
          className="bible-verse__button"
          type="submit"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Searching…' : 'Search'}
        </button>
        {status !== 'idle' && (
          <button
            className="bible-verse__button bible-verse__button--clear"
            type="button"
            onClick={handleClear}
          >
            Clear
          </button>
        )}
      </form>

      {/* Loading state */}
      {status === 'loading' && (
        <div className="bible-verse__status bible-verse__status--loading">
          <div className="bible-verse__spinner" />
          <span>Fetching verse…</span>
        </div>
      )}

      {/* Error state */}
      {status === 'error' && (
        <div className="bible-verse__status bible-verse__status--error" role="alert">
          <span className="bible-verse__error-icon">!</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Success state */}
      {status === 'success' && data && (
        <div className="bible-verse__result">
          <h2 className="bible-verse__reference">{data.reference}</h2>
          <p className="bible-verse__translation">{data.translation_name}</p>
          <div className="bible-verse__text">
            {data.verses.map((verse, i) => (
              <p key={i} className="bible-verse__verse">
                <sup className="bible-verse__verse-num">{verse.verse}</sup>
                {verse.text.trim()}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
