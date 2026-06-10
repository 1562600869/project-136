import { useState } from 'react';

interface Verse {
  book_id: string;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

interface BibleApiResponse {
  reference: string;
  verses: Verse[];
  text: string;
  translation_id: string;
  translation_name: string;
  translation_note: string;
}

interface BibleApiError {
  error: string;
}

type Status = 'idle' | 'loading' | 'success' | 'not-found' | 'network-error';

export default function BibleVerse() {
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [data, setData] = useState<BibleApiResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    setStatus('loading');
    setData(null);
    setErrorMsg('');

    // bible-api.com expects spaces replaced with "+"
    const query = encodeURIComponent(trimmed);

    try {
      const res = await fetch(`https://bible-api.com/${query}`);

      if (!res.ok) {
        if (res.status === 404) {
          setStatus('not-found');
          setErrorMsg(`"${trimmed}" is not a valid Bible reference.`);
        } else {
          // Try to read error body
          const body = (await res.json().catch(() => null)) as BibleApiError | null;
          setStatus('not-found');
          setErrorMsg(body?.error ?? `Request failed (HTTP ${res.status}).`);
        }
        return;
      }

      const json: BibleApiResponse | BibleApiError = await res.json();

      if ('error' in json) {
        setStatus('not-found');
        setErrorMsg(json.error);
        return;
      }

      setData(json);
      setStatus('success');
    } catch (err) {
      setStatus('network-error');
      setErrorMsg(
        err instanceof Error ? err.message : 'An unexpected network error occurred.'
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Bible Verse Lookup</h1>

      <div style={styles.searchRow}>
        <input
          style={styles.input}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='e.g. John 3:16, Genesis 1:1-3'
        />
        <button
          style={styles.button}
          onClick={handleSearch}
          disabled={!input.trim() || status === 'loading'}
        >
          {status === 'loading' ? 'Loading...' : 'Search'}
        </button>
      </div>

      {/* Empty input hint */}
      {status === 'idle' && (
        <p style={styles.hint}>
          Enter a Bible reference above to look up a verse.
        </p>
      )}

      {/* Loading */}
      {status === 'loading' && (
        <div style={styles.statusBox}>
          <span style={styles.spinner}>&#9696;</span> Fetching verse...
        </div>
      )}

      {/* Not found / invalid reference */}
      {status === 'not-found' && (
        <div style={{ ...styles.statusBox, ...styles.errorBox }}>
          <strong>Invalid Reference</strong>
          <p style={{ margin: '4px 0 0' }}>{errorMsg}</p>
        </div>
      )}

      {/* Network error */}
      {status === 'network-error' && (
        <div style={{ ...styles.statusBox, ...styles.errorBox }}>
          <strong>Network Error</strong>
          <p style={{ margin: '4px 0 0' }}>{errorMsg}</p>
          <button style={styles.retryButton} onClick={handleSearch}>
            Retry
          </button>
        </div>
      )}

      {/* Success */}
      {status === 'success' && data && (
        <div style={styles.resultBox}>
          <h2 style={styles.reference}>{data.reference}</h2>
          <div style={styles.verses}>
            {data.verses.map((v) => (
              <p key={`${v.book_id}-${v.chapter}-${v.verse}`} style={styles.verseLine}>
                <sup style={styles.verseNum}>{v.verse}</sup>
                {v.text.trim()}
              </p>
            ))}
          </div>
          <p style={styles.translation}>
            — {data.translation_name} ({data.translation_id.toUpperCase()})
          </p>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 640,
    margin: '40px auto',
    padding: '0 20px',
    fontFamily: "'Georgia', serif",
  },
  title: {
    textAlign: 'center',
    fontSize: 28,
    marginBottom: 24,
    color: '#2c3e50',
  },
  searchRow: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    fontSize: 16,
    border: '1px solid #bbb',
    borderRadius: 6,
    outline: 'none',
  },
  button: {
    padding: '10px 20px',
    fontSize: 16,
    background: '#34495e',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
  },
  hint: {
    textAlign: 'center',
    color: '#888',
    marginTop: 32,
    fontStyle: 'italic',
  },
  statusBox: {
    marginTop: 24,
    padding: 16,
    borderRadius: 8,
    background: '#f5f5f5',
    textAlign: 'center',
    fontSize: 16,
  },
  errorBox: {
    background: '#fdecea',
    color: '#b71c1c',
  },
  retryButton: {
    marginTop: 10,
    padding: '6px 16px',
    fontSize: 14,
    background: '#b71c1c',
    color: '#fff',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
  },
  spinner: {
    display: 'inline-block',
    animation: 'spin 1s linear infinite',
  },
  resultBox: {
    marginTop: 24,
    padding: 20,
    borderRadius: 8,
    background: '#fdfaf3',
    border: '1px solid #e0d6c2',
  },
  reference: {
    margin: '0 0 12px',
    fontSize: 22,
    color: '#5d4037',
  },
  verses: {
    lineHeight: 1.8,
    fontSize: 17,
    color: '#333',
  },
  verseLine: {
    margin: '0 0 4px',
  },
  verseNum: {
    color: '#8d6e63',
    marginRight: 4,
    fontSize: 12,
  },
  translation: {
    textAlign: 'right',
    color: '#999',
    fontSize: 13,
    marginTop: 12,
    marginBottom: 0,
  },
};
