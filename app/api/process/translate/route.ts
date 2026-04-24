import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import {
  translateSubtitles,
  parseSRT,
  entriesToSRT,
  SubtitleEntry,
} from '@/lib/translation';
import { getJob, updateJob } from '@/lib/video';

const tmpDir = process.env.TMP_DIR || './tmp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, srtContent, method = 'google', targetLanguage = 'Vietnamese' } = body;

    if (!jobId) {
      return NextResponse.json(
        { error: 'jobId is required' },
        { status: 400 }
      );
    }

    const job = getJob(jobId);
    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    let subtitleText = srtContent;

    // If SRT content not provided, read from extracted file
    if (!srtContent && job.files.originalSrt) {
      try {
        const buffer = await readFile(job.files.originalSrt);
        subtitleText = buffer.toString('utf-8');
      } catch (error) {
        return NextResponse.json(
          { error: 'Could not read SRT file. Please provide SRT content.' },
          { status: 400 }
        );
      }
    }

    if (!subtitleText) {
      return NextResponse.json(
        { error: 'No subtitle content provided or extracted' },
        { status: 400 }
      );
    }

    try {
      updateJob(jobId, { progress: 50 });

      // Translate subtitles
      console.log(`Translating ${targetLanguage}...`);
      const translatedSrt = await translateSubtitles(
        subtitleText,
        targetLanguage,
        method as 'claude' | 'google'
      );

      // Save translated SRT
      const translatedSrtPath = path.join(tmpDir, `${jobId}-translated.srt`);
      await writeFile(translatedSrtPath, translatedSrt);
      job.files.translatedSrt = translatedSrtPath;

      updateJob(jobId, {
        status: 'synthesizing',
        progress: 60,
        files: job.files,
      });

      // Parse entries for next step
      const entries = parseSRT(translatedSrt);

      return NextResponse.json({
        jobId,
        status: 'success',
        message: 'Subtitles translated successfully',
        data: {
          entriesCount: entries.length,
          translatedSrtPath,
        },
      });
    } catch (error) {
      console.error('Translation error:', error);
      updateJob(jobId, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Translation failed',
      });
      throw error;
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Translation failed' },
      { status: 500 }
    );
  }
}
