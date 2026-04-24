import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { createJob } from '@/lib/video';

const uploadDir = process.env.UPLOAD_DIR || './public/uploads';

export async function POST(request: NextRequest) {
  try {
    // Ensure upload directory exists
    await mkdir(uploadDir, { recursive: true });

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    const validTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo'];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only MP4, MOV, AVI are supported.' },
        { status: 400 }
      );
    }

    // Validate file size (max 5GB)
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '5000000000', 10);
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size exceeds limit (5GB)' },
        { status: 400 }
      );
    }

    // Generate job ID and filename
    const jobId = uuidv4();
    const timestamp = Date.now();
    const filename = `${jobId}-${timestamp}-${file.name}`;
    const filePath = path.join(uploadDir, filename);

    // Save file
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Create job record
    const job = createJob(jobId);
    job.files.original = filename;
    job.status = 'extracting';
    job.progress = 10;

    return NextResponse.json({
      jobId,
      filename,
      size: file.size,
      status: job.status,
      message: 'File uploaded successfully. Starting processing...',
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
