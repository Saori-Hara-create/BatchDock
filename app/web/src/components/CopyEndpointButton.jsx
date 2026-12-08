import { useEffect, useRef, useState } from 'react';

let lastAnnounced = '';

export function CopyEndpointButton({ text, channelName }) {
  const [status, setStatus] = useState('idle');
  const [tip, setTip] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (!text) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }

    let message = ok ? 'Đã chép' : 'Chép lỗi';
    if (message === lastAnnounced) message += '\u00A0';
    lastAnnounced = message;

    setStatus(ok ? 'copied' : 'failed');
    setTip('');
    requestAnimationFrame(() => setTip(message));

    timerRef.current = setTimeout(() => {
      setStatus('idle');
      setTip('');
    }, 2000);
  }

  return (
    <span className="copy-wrap">
      <button
        type="button"
        className="copy-btn"
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        aria-label={`Sao chép đường dẫn webhook của ${channelName}`}
        title={`Sao chép ${text}`}
        onClick={handleCopy}
      >
        {status === 'copied' ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        )}
      </button>
      <span className="copy-tip" data-visible={tip ? '' : undefined} role="status">
        {tip}
      </span>
    </span>
  );
}
