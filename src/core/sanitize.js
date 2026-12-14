import DOMPurify from 'dompurify';

export function sanitizeHtml(dirtyHtml) {
  return DOMPurify.sanitize(String(dirtyHtml ?? ''), {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li', 'code', 'pre'],
    ALLOWED_ATTR: [],
  });
}

export function escapeText(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}
