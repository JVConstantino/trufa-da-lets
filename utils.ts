export const generateId = (): string => {
  // Use crypto.randomUUID if available (Secure Contexts + Modern Browsers/Node)
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for older environments or non-secure contexts
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};