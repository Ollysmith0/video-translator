import axios from 'axios';

export interface SubtitleEntry {
  index: number;
  startTime: string;
  endTime: string;
  text: string;
}

/**
 * Parse SRT subtitle format
 */
export function parseSRT(content: string): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  const blocks = content.split('\n\n').filter((block) => block.trim());

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 3) continue;

    const index = parseInt(lines[0], 10);
    const timeLine = lines[1];
    const [startTime, endTime] = timeLine.split(' --> ');
    const text = lines.slice(2).join('\n');

    entries.push({
      index,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      text: text.trim(),
    });
  }

  return entries;
}

/**
 * Convert subtitle entries back to SRT format
 */
export function entriesToSRT(entries: SubtitleEntry[]): string {
  return entries
    .map(
      (entry) =>
        `${entry.index}\n${entry.startTime} --> ${entry.endTime}\n${entry.text}`
    )
    .join('\n\n');
}

/**
 * Translate subtitle entries using Claude API
 */
export async function translateWithClaude(
  entries: SubtitleEntry[],
  targetLanguage: string = 'Vietnamese'
): Promise<SubtitleEntry[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not set');
  }

  const translatedEntries: SubtitleEntry[] = [];

  for (const entry of entries) {
    try {
      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          messages: [
            {
              role: 'user',
              content: `Translate the following subtitle text to ${targetLanguage}. Only return the translation, no explanations:\n\n${entry.text}`,
            },
          ],
        },
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
        }
      );

      const translatedText =
        response.data.content[0].type === 'text' ? response.data.content[0].text : '';

      translatedEntries.push({
        ...entry,
        text: translatedText,
      });
    } catch (error) {
      console.error(`Error translating subtitle ${entry.index}:`, error);
      // Keep original text if translation fails
      translatedEntries.push(entry);
    }
  }

  return translatedEntries;
}

/**
 * Translate subtitle entries using Google Translate API (free)
 */
export async function translateWithGoogle(
  entries: SubtitleEntry[],
  targetLanguage: string = 'vi'
): Promise<SubtitleEntry[]> {
  // Using simple transliteration approach via libre-translate
  // In production, use Google Cloud Translation API with proper auth
  
  const translatedEntries: SubtitleEntry[] = [];

  for (const entry of entries) {
    try {
      const response = await axios.post(
        'https://libretranslate.de/translate',
        {
          q: entry.text,
          source_language: 'auto',
          target_language: targetLanguage,
        }
      );

      const translatedText = response.data.translatedText || '';

      translatedEntries.push({
        ...entry,
        text: translatedText,
      });
    } catch (error) {
      console.error(`Error translating subtitle ${entry.index}:`, error);
      // Keep original text if translation fails
      translatedEntries.push(entry);
    }
  }

  return translatedEntries;
}

/**
 * Main translation function that chooses the best method
 */
export async function translateSubtitles(
  srtContent: string,
  targetLanguage: string = 'Vietnamese',
  method: 'claude' | 'google' = 'google'
): Promise<string> {
  const entries = parseSRT(srtContent);

  let translatedEntries: SubtitleEntry[];

  if (method === 'claude') {
    translatedEntries = await translateWithClaude(entries, targetLanguage);
  } else {
    translatedEntries = await translateWithGoogle(
      entries,
      targetLanguage === 'Vietnamese' ? 'vi' : targetLanguage.toLowerCase()
    );
  }

  return entriesToSRT(translatedEntries);
}

/**
 * Extract time from SRT time format (HH:MM:SS,mmm)
 */
export function srtTimeToSeconds(timeStr: string): number {
  const [hours, minutes, secondsAndMs] = timeStr.split(':');
  const [seconds, ms] = secondsAndMs.split(',');

  return (
    parseInt(hours, 10) * 3600 +
    parseInt(minutes, 10) * 60 +
    parseInt(seconds, 10) +
    parseInt(ms, 10) / 1000
  );
}

/**
 * Convert seconds to SRT time format
 */
export function secondsToSrtTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}
