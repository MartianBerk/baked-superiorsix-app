import * as Clipboard from 'expo-clipboard';

const CLIPBOARD_TIMEOUT_MS = 1500;

/**
 * Copy plain text on web.
 *
 * `navigator.clipboard.writeText` can hang when called after async work.
 * Race a timeout, then fall back to a textarea copy so Copy cannot hang.
 */
export async function copyText(text: string): Promise<void> {
  try {
    await withTimeout(Clipboard.setStringAsync(text), CLIPBOARD_TIMEOUT_MS);
    return;
  } catch {
    if (!copyWithTextarea(text)) {
      throw new Error('Could not copy');
    }
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('clipboard timeout'));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function copyWithTextarea(text: string): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.left = '-9999px';
  document.body.appendChild(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    document.body.removeChild(field);
  }
}
