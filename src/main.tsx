import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const IGNORED_TAGS = new Set(['HTML', 'HEAD', 'BODY', 'SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT']);

function isNetlifyOrInjectedOverlay(el: Element): boolean {
  if (el.id === 'root' || el.closest('#root') || IGNORED_TAGS.has(el.tagName)) {
    return false;
  }

  const tag = el.tagName.toLowerCase();
  const id = (el.id || '').toLowerCase();
  const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
  const ariaLabel = (el.getAttribute('aria-label') || '').toLowerCase();
  const src = (el.getAttribute('src') || '').toLowerCase();
  const href = (el.getAttribute('href') || '').toLowerCase();
  const attrSignature = Array.from(el.attributes)
    .map((a) => `${a.name}=${a.value}`)
    .join(' ')
    .toLowerCase();

  if (attrSignature.includes('aistudio') || id.includes('aistudio') || className.includes('aistudio')) {
    return false;
  }

  if (
    tag.includes('netlify') ||
    id.includes('netlify') ||
    className.includes('netlify') ||
    ariaLabel.includes('netlify') ||
    src.includes('netlify') ||
    href.includes('netlify') ||
    attrSignature.includes('netlify')
  ) {
    return true;
  }

  // Comprova si conté enllaços/iframes a Netlify o text característic dins el node extern
  if (el.querySelector('a[href*="netlify" i], iframe[src*="netlify" i], [id*="netlify" i], [class*="netlify" i]')) {
    return true;
  }

  const text = (el.textContent || '').toLowerCase();
  if (text.includes('powered by netlify') || text.includes('netlify drawer') || text.includes('deploy preview')) {
    return true;
  }

  // Qualsevol contenidor extern (p. ex. Shadow DOM o element fixat a baix a l'esquerra fora de #root)
  if (el.parentElement === document.body) {
    if (el.shadowRoot) {
      return true;
    }
    const style = window.getComputedStyle(el);
    if (style.position === 'fixed') {
      const left = parseFloat(style.left);
      const bottom = parseFloat(style.bottom);
      const rect = el.getBoundingClientRect();
      if (
        !Number.isNaN(left) &&
        !Number.isNaN(bottom) &&
        left <= 160 &&
        bottom <= 160 &&
        rect.width > 0 &&
        rect.height > 0
      ) {
        return true;
      }
    }
  }

  return false;
}

function removeInjectedNetlifyOverlays(): void {
  if (!document.body) return;

  const candidates = Array.from(document.body.querySelectorAll('*'));
  for (const el of candidates) {
    if (isNetlifyOrInjectedOverlay(el)) {
      if (el instanceof HTMLElement) {
        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('opacity', '0', 'important');
        el.style.setProperty('pointer-events', 'none', 'important');
      }
      el.remove();
    }
  }

  // Revisa també fills directes de documentElement fora de head/body
  for (const el of Array.from(document.documentElement.children)) {
    if (el.tagName !== 'HEAD' && el.tagName !== 'BODY' && isNetlifyOrInjectedOverlay(el)) {
      el.remove();
    }
  }
}

removeInjectedNetlifyOverlays();

if (typeof MutationObserver !== 'undefined') {
  const observer = new MutationObserver(() => {
    removeInjectedNetlifyOverlays();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

window.addEventListener('DOMContentLoaded', removeInjectedNetlifyOverlays);
window.addEventListener('load', removeInjectedNetlifyOverlays);
window.setTimeout(removeInjectedNetlifyOverlays, 500);
window.setTimeout(removeInjectedNetlifyOverlays, 1500);
window.setTimeout(removeInjectedNetlifyOverlays, 3000);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
