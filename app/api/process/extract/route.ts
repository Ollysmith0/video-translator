import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { mkdir } from 'fs/promises';
import {
  extractAudio,
  extractSubtitle,
  getVideoInfo,
  getJob,
  updateJob,
} from '@/lib/video';

const uploadDir = process.env.UPLOAD_DIR || './public/uploads';
const tmpDir = process.env.TMP_DIR || './tmp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId } = body;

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

    // Ensure temp directory exists
    await mkdir(tmpDir, { recursive: true });

    const inputPath = path.join(uploadDir, job.files.original!);
    const audioPath = path.join(tmpDir, `${jobId}-audio.wav`);
    const subtitlePath = path.join(tmpDir, `${jobId}-original.srt`);

    try {
      // Get video info first
      console.log(`Getting video info for ${inputPath}`);
      const videoInfo = await getVideoInfo(inputPath);
      console.log('Video info:', videoInfo);

      // Extract audio
      console.log('Extracting audio...');
      updateJob(jobId, { progress: 20 });
      await extractAudio(inputPath, audioPath);
      job.files.audio = audioPath;

      // Try to extract subtitles
      console.log('Extracting subtitles...');
      updateJob(jobId, { progress: 30 });
      
      if (videoInfo.hasSubtitles) {
        try {
          await extractSubtitle(inputPath, subtitlePath);
          job.files.originalSrt = subtitlePath;
        } catch (error) {
          console.warn('Subtitle extraction failed (may not have embedded subtitles):', error);
          // Continue without subtitles - user can provide SRT file
        }
      } else {
        console.warn('No subtitle stream found in video');
      }

      updateJob(jobId, {
        status: 'translating',
        progress: 40,
        files: job.files,
      });

      return NextResponse.json({
        jobId,
        status: 'success',
        message: 'Audio and subtitles extracted',
        data: {
          audioExtracted: !!job.files.audio,
          subtitleExtracted: !!job.files.originalSrt,
          videoDuration: videoInfo.duration,
        },
      });
    } catch (error) {
      console.error('Extraction error:', error);
      updateJob(jobId, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Extraction failed',
      });
      throw error;
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Extraction failed' },
      { status: 500 }
    );
  }
}
