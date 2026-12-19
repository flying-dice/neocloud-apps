/**
 * Dictation into a field, as the keyboard's microphone does: the browser's speech recognition (Safari and Chrome),
 * where it has one. `dictate({ onresult(text, final), onend(), lang })` starts listening and returns a function that
 * stops; `canDictate()` says whether this browser can.
 */
const Recognition = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;

export const canDictate = () => !!Recognition();

export function dictate({ onresult, onend, onerror, lang = navigator.language } = {}) {
  const Engine = Recognition();
  if (!Engine) { onerror?.('Dictation isn’t available in this browser.'); onend?.(); return () => {}; }
  const engine = new Engine();
  engine.lang = lang;
  engine.interimResults = true;
  engine.continuous = false;
  engine.onresult = event => {
    let text = '';
    for (const result of event.results) text += result[0].transcript;
    onresult?.(text, event.results[event.results.length - 1]?.isFinal ?? false);
  };
  engine.onerror = event => { if (event.error !== 'aborted' && event.error !== 'no-speech') onerror?.(event.error === 'not-allowed' ? 'Allow the microphone to dictate.' : 'Dictation stopped.'); };
  engine.onend = () => onend?.();
  engine.start();
  return () => engine.stop();
}
