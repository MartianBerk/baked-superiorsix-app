import * as Clipboard from 'expo-clipboard';

/** Copy plain text. Native uses the Expo clipboard module. */
export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}
