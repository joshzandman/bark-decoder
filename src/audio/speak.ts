const PITCH = 1.15;
const RATE = 1.05;

/** Call from the Listen or demo tap so iPhone Safari will speak later. */
export function unlockSpeech(): void {
  const synth = speech();
  if (!synth) return;
  synth.getVoices();
  synth.resume();
}

/** Speak the translation. Cancels any line already in progress. */
export function speakLine(text: string): void {
  const synth = speech();
  if (!synth || text.trim() === "") return;
  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.pitch = PITCH;
    utterance.rate = RATE;
    const voice = chooseVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    synth.resume();
    synth.speak(utterance);
  } catch {
    // The written line still stands if this browser refuses to speak.
  }
}

function speech(): SpeechSynthesis | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  return window.speechSynthesis;
}

function chooseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const named = english.find((voice) => /samantha|karen|moira|google uk english female|google us english/i.test(voice.name));
  return named ?? english.find((voice) => voice.localService) ?? english[0] ?? null;
}
