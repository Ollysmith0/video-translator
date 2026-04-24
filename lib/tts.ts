import * as textToSpeech from '@google-cloud/text-to-speech';
import fs from 'fs';
import path from 'path';

// Initialize Google Cloud Text-to-Speech client
let client: textToSpeech.TextToSpeechClient | null = null;

function getClient(): textToSpeech.TextToSpeechClient {
  if (!client) {
    // Will use GOOGLE_APPLICATION_CREDENTIALS env var
    client = new textToSpeech.TextToSpeechClient();
  }
  return client;
}

export interface AudioSegment {
  text: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
  duration: number;
}

/**
 * Synthesize audio from text using Google Cloud TTS
 */
export async function synthesizeText(
  text: string,
  languageCode: string = 'vi-VN',
  voiceName: string = 'vi-VN-Standard-A'
): Promise<Buffer> {
  const client = getClient();

  const request = {
    input: { text },
    voice: { languageCode, name: voiceName },
    audioConfig: { audioEncoding: 'MP3' },
  };

  try {
    const [response] = await client.synthesizeSpeech(request);
    
    if (!response.audioContent) {
      throw new Error('No audio content received from TTS');
    }

    return response.audioContent as Buffer;
  } catch (error) {
    throw new Error(`TTS synthesis failed: ${error}`);
  }
}

/**
 * Generate MP3 file from text with multiple segments
 * Designed to match subtitle timing
 */
export async function generateVoiceoverMP3(
  segments: AudioSegment[],
  outputPath: string,
  languageCode: string = 'vi-VN'
): Promise<void> {
  const tempDir = path.dirname(outputPath);
  const tempFiles: string[] = [];

  try {
    // Synthesize each segment
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const tempFile = path.join(tempDir, `segment_${i}.mp3`);
      tempFiles.push(tempFile);

      const audioBuffer = await synthesizeText(segment.text, languageCode);
      fs.writeFileSync(tempFile, audioBuffer);
    }

    // Concatenate all segments (this is simplified)
    // In production, use proper audio concatenation with timing
    const concatenateCommand = tempFiles
      .map((f) => `file '${f}'`)
      .join('\n');

    const concatFile = path.join(tempDir, 'concat.txt');
    fs.writeFileSync(concatFile, concatenateCommand);

    // Use FFmpeg to concatenate
    const { execSync } = require('child_process');
    execSync(
      `ffmpeg -f concat -safe 0 -i "${concatFile}" -c copy "${outputPath}"`,
      { stdio: 'inherit' }
    );

    // Cleanup
    tempFiles.forEach((f) => fs.unlinkSync(f));
    fs.unlinkSync(concatFile);
  } catch (error) {
    // Cleanup on error
    tempFiles.forEach((f) => {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    });
    throw new Error(`Voice-over generation failed: ${error}`);
  }
}

/**
 * Available Vietnamese voices in Google Cloud TTS
 */
export const vietnameseVoices = [
  'vi-VN-Standard-A', // Female
  'vi-VN-Standard-B', // Male
  'vi-VN-Neural2-A',  // Female (Neural)
  'vi-VN-Neural2-B',  // Male (Neural)
];

/**
 * Get optimal voice for text length
 */
export function selectVoice(
  text: string,
  preferred: 'male' | 'female' = 'female'
): string {
  const isNeural = text.length > 500; // Use neural for longer texts
  
  if (preferred === 'female') {
    return isNeural ? 'vi-VN-Neural2-A' : 'vi-VN-Standard-A';
  } else {
    return isNeural ? 'vi-VN-Neural2-B' : 'vi-VN-Standard-B';
  }
}
