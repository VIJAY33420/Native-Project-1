/**
 * Basic input sanitization utilities to strip MongoDB operator keys ($ / .)
 * and trim unsafe script fragments from incoming payloads.
 */
const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
};

const sanitizeObject = (obj) => sanitizeValue(obj);

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { sanitizeValue, sanitizeObject, escapeRegex };
