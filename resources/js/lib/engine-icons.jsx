import React from 'react';

export const AI_ENGINE_META = {
  chatgpt: { id: 'chatgpt', name: 'ChatGPT', domain: 'openai.com' },
  gemini: { id: 'gemini', name: 'Gemini', domain: 'gemini.google.com' },
  aioverviews: { id: 'aioverviews', name: 'AI Overviews', domain: 'google.com' },
  aimode: { id: 'aimode', name: 'AI Mode', domain: null },
  perplexity: { id: 'perplexity', name: 'Perplexity', domain: 'perplexity.ai' },
  claude: { id: 'claude', name: 'Claude', domain: 'claude.ai' },
  copilot: { id: 'copilot', name: 'Copilot', domain: 'copilot.microsoft.com' },
  meta: { id: 'meta', name: 'Meta AI', domain: 'meta.ai' }
};

export const AI_ENGINE_ORDER = ['chatgpt', 'gemini', 'aioverviews', 'aimode', 'perplexity', 'claude', 'copilot', 'meta'];

export function EngineIcon({ id, size = 14, muted = false, style = {} }) {
  const meta = AI_ENGINE_META[id];
  const filterStyle = {
    filter: muted ? 'grayscale(100%)' : 'none',
    opacity: muted ? 0.4 : 1
  };

  if (id === 'aimode') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-label="AI Mode"
        style={{ display: 'block', flexShrink: 0, ...filterStyle, ...style }}
      >
        <circle cx="10.5" cy="10.5" r="7" stroke="#4285F4" strokeWidth="2.3" />
        <line x1="15.7" y1="15.7" x2="21" y2="21" stroke="#34A853" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M10.5 6.3L11.65 9.35L14.7 10.5L11.65 11.65L10.5 14.7L9.35 11.65L6.3 10.5L9.35 9.35L10.5 6.3Z"
          fill="#FBBC05"
        />
      </svg>
    );
  }

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${meta?.domain || 'google.com'}&sz=48`}
      alt={meta?.name || id}
      title={meta?.name || id}
      style={{
        width: size,
        height: size,
        borderRadius: '3px',
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
        ...filterStyle,
        ...style
      }}
    />
  );
}

export function DomainFavicon({ domain, size = 18, label, style = {} }) {
  const [failed, setFailed] = React.useState(false);
  const clean = String(domain || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];

  React.useEffect(() => {
    setFailed(false);
  }, [clean]);

  if (failed || !clean) {
    return (
      <span style={{
        width: size,
        height: size,
        borderRadius: '5px',
        backgroundColor: '#F4F1FD',
        color: '#440099',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.max(9, Math.round(size * 0.55)),
        fontWeight: 600,
        flexShrink: 0,
        ...style
      }}>
        {(label || clean || '?').charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(clean)}&sz=${size * 2}`}
      alt=""
      onError={() => setFailed(true)}
      style={{
        width: size,
        height: size,
        borderRadius: '5px',
        objectFit: 'contain',
        flexShrink: 0,
        backgroundColor: '#FFFFFF',
        ...style
      }}
    />
  );
}
