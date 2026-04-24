import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { getJob } from '@/lib/video';

const uploadDir = process.env.UPLOAD_DIR || './public/uploads';


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;

    const job = getJob(jobId);
    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    if (job.status !== 'completed') {
      return NextResponse.json(
        { error: `Processing not completed. Current status: ${job.status}` },
        { status: 400 }
      );
    }

    if (!job.files.finalVideo) {
      return NextResponse.json(
        { error: 'Final video file not found' },
        { status: 404 }
      );
    }

    const filePath = path.join(uploadDir, job.files.finalVideo);
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="${job.files.finalVideo}"`,
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Download failed' },
      { status: 500 }
    );
  }
}
