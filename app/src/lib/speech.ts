// The browser's own speech input. Chrome and Safari have it; the recording is turned into text by the browser maker's service, not by this app.
type SpeechResultEvent = { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};

export function speechInput(): (new () => Recognition) | undefined {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const SPEECH_ERRORS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked. Allow it for this page in the browser, or type below.',
  'no-speech': 'Nothing was heard. Tap and try again.',
  network: 'Speech needs an internet connection. Type below instead.',
};
export const SPEECH_FAILED = 'The microphone did not work. Type below instead.';
