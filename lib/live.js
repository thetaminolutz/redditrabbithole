// New numbers from TikTok right now: tells GitHub to run .github/workflows/stats.yml, which takes about 20 seconds.
// That needs a GitHub key that may only control the actions of this one repository. It is kept on this phone and sent to nobody but GitHub.
const RUN = 'https://api.github.com/repos/thetaminolutz/redditrabbithole/actions/workflows/stats.yml/dispatches';
const MAKE = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({
  name: 'Redditrabbithole live stats', description: 'Lets the app fetch new TikTok numbers', target_name: 'thetaminolutz', expires_in: '365', actions: 'write',
});

export const liveKey = () => localStorage.getItem('liveKey') || '';
export const forget = () => localStorage.removeItem('liveKey');
export const signed = () => (liveKey() ? { Authorization: `Bearer ${liveKey()}` } : {});

// Takes the key from the clipboard; false if there is none.
export async function pasteKey() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch {}
  const found = text?.trim().match(/^github_pat_\w{20,}$/)?.[0];
  if (found) localStorage.setItem('liveKey', found);
  return !!found;
}
export function makeKey() {
  const a = document.createElement('a');
  a.href = MAKE;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.click();
}

// 'started', 'refused' (GitHub doesn't take the key), 'gone' (it has run out) or 'failed'
export async function wake() {
  try {
    const res = await fetch(RUN, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout?.(15000),
      headers: { ...signed(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: '{"ref":"main"}',
    });
    return res.ok ? 'started' : res.status === 401 ? 'gone' : [403, 404].includes(res.status) ? 'refused' : 'failed';
  } catch { return 'failed'; }
}
