import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import {
  burnSubtitles,
  mergeVideoWithAudio,
  getJob,
  updateJob,
} from '@/lib/video';

const uploadDir = process.env.UPLOAD_DIR || './public/uploads';
const tmpDir = process.env.TMP_DIR || './tmp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, logoPath = null } = body;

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

    // Validate required files
    if (!job.files.original || !job.files.translatedSrt || !job.files.vietnameseMp3) {
      return NextResponse.json(
        {
          error: 'Missing required files. Ensure all processing steps completed.',
          missing: {
            original: !job.files.original,
            translatedSrt: !job.files.translatedSrt,
            vietnameseMp3: !job.files.vietnameseMp3,
          },
        },
        { status: 400 }
      );
    }

    try {
      updateJob(jobId, { progress: 80 });

      const originalVideoPath = path.join(uploadDir, job.files.original);
      const translatedSrtPath = job.files.translatedSrt;
      const vietnameseMp3Path = job.files.vietnameseMp3;
      const outputPath = path.join(uploadDir, `${jobId}-final.mp4`);

      console.log('Burning subtitles...');
      const subtitleBurnedPath = path.join(tmpDir, `${jobId}-with-subtitles.mp4`);
      
      await burnSubtitles(originalVideoPath, translatedSrtPath, subtitleBurnedPath);
      updateJob(jobId, { progress: 85 });

      console.log('Merging audio and logo...');
      const finalLogoPath = logoPath ? path.join(uploadDir, logoPath) : null;
      
      await mergeVideoWithAudio(
        subtitleBurnedPath,
        vietnameseMp3Path,
        finalLogoPath,
        outputPath
      );

      job.files.finalVideo = `${jobId}-final.mp4`;

      updateJob(jobId, {
        status: 'completed',
        progress: 100,
        files: job.files,
      });

      return NextResponse.json({
        jobId,
        status: 'success',
        message: 'Video editing completed successfully!',
        data: {
          finalVideoPath: `${jobId}-final.mp4`,
          downloadUrl: `/api/process/download/${jobId}`,
        },
      });
    } catch (error) {
      console.error('Editing error:', error);
      updateJob(jobId, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Editing failed',
      });
      throw error;
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Editing failed' },
      { status: 500 }
    );
  }
}
