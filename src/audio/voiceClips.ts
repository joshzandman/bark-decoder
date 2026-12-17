import { BARK_MOODS } from "../classify/types.ts";
import { MOOD_COPY } from "../classify/moods.ts";

/** Recording that speaks this line, or null when the log still has an older sentence. */
export function voiceFile(line: string): string | null {
  for (const mood of BARK_MOODS) {
    const index = MOOD_COPY[mood].lines.indexOf(line);
    if (index >= 0) return `${mood}-${index}.mp3`;
  }
  return null;
}
