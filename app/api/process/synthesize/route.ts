import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { parseSRT, srtTimeToSeconds, SubtitleEntry } from '@/lib/translation';
import { generateVoiceoverMP3, selectVoice, AudioSegment } from '@/lib/tts';
import { getJob, updateJob } from '@/lib/video';

const tmpDir = process.env.TMP_DIR || './tmp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, voice = 'female' } = body;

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

    if (!job.files.translatedSrt) {
      return NextResponse.json(
        { error: 'No translated SRT file found. Run translation first.' },
        { status: 400 }
      );
    }

    try {
      updateJob(jobId, { progress: 65 });

      // Read translated SRT
      const buffer = await readFile(job.files.translatedSrt);
      const srtContent = buffer.toString('utf-8');
      const entries = parseSRT(srtContent);

      // Convert to audio segments
      const segments: AudioSegment[] = entries.map((entry: SubtitleEntry) => ({
        text: entry.text,
        startTime: srtTimeToSeconds(entry.startTime),
        endTime: srtTimeToSeconds(entry.endTime),
        duration: srtTimeToSeconds(entry.endTime) - srtTimeToSeconds(entry.startTime),
      }));

      console.log(`Generating Vietnamese voice-over with ${segments.length} segments...`);
      
      const outputMp3Path = path.join(tmpDir, `${jobId}-vietnamese.mp3`);
      
      // Select appropriate voice
      const voiceName = selectVoice(
        entries.map((e: SubtitleEntry) => e.text).join(' '),
        voice as 'male' | 'female'
      );

      await generateVoiceoverMP3(segments, outputMp3Path, 'vi-VN');

      job.files.vietnameseMp3 = outputMp3Path;

      updateJob(jobId, {
        status: 'editing',
        progress: 75,
        files: job.files,
      });

      return NextResponse.json({
        jobId,
        status: 'success',
        message: 'Vietnamese voice-over generated successfully',
        data: {
          mp3Path: outputMp3Path,
          segmentsProcessed: segments.length,
          voiceUsed: voiceName,
        },
      });
    } catch (error) {
      console.error('Synthesis error:', error);
      updateJob(jobId, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Synthesis failed',
      });
      throw error;
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Synthesis failed' },
      { status: 500 }
    );
  }
}
