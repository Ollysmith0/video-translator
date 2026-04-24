import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import path from 'path';
import fs from 'fs';

// Set FFmpeg path
if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

export interface ProcessingJob {
  jobId: string;
  status: 'uploading' | 'extracting' | 'translating' | 'synthesizing' | 'editing' | 'completed' | 'error';
  progress: number;
  error?: string;
  files: {
    original?: string;
    audio?: string;
    accompaniment?: string;
    vocals?: string;
    originalSrt?: string;
    translatedSrt?: string;
    vietnameseMp3?: string;
    logo?: string;
    finalVideo?: string;
  };
}

// In-memory job store (replace with database in production)
const jobs = new Map<string, ProcessingJob>();

export function createJob(jobId: string): ProcessingJob {
  const job: ProcessingJob = {
    jobId,
    status: 'uploading',
    progress: 0,
    files: {},
  };
  jobs.set(jobId, job);
  return job;
}

export function getJob(jobId: string): ProcessingJob | undefined {
  return jobs.get(jobId);
}

export function updateJob(jobId: string, updates: Partial<ProcessingJob>): ProcessingJob {
  const job = jobs.get(jobId);
  if (!job) throw new Error(`Job ${jobId} not found`);
  
  Object.assign(job, updates);
  jobs.set(jobId, job);
  return job;
}

/**
 * Extract audio from MP4 using FFmpeg
 */
export async function extractAudio(
  inputPath: string,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .output(outputPath)
      .outputOptions('-q:a', '0')
      .on('end', () => resolve())
      .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
      .run();
  });
}

/**
 * Extract subtitles from MP4 using FFmpeg
 */
export async function extractSubtitle(
  inputPath: string,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .output(outputPath)
      .outputOptions('-map', '0:s:0') // Get first subtitle stream
      .on('end', () => {
        // Check if subtitle was actually extracted
        if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
          resolve();
        } else {
          reject(new Error('No subtitle stream found in video'));
        }
      })
      .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
      .run();
  });
}

/**
 * Get video information (duration, streams, etc)
 */
export async function getVideoInfo(
  inputPath: string
): Promise<{
  duration: number;
  hasSubtitles: boolean;
  hasAudio: boolean;
  width?: number;
  height?: number;
}> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) {
        reject(new Error(`FFprobe error: ${err.message}`));
        return;
      }

      const duration = metadata.format.duration || 0;
      const hasAudio = metadata.streams.some((s) => s.codec_type === 'audio');
      const hasSubtitles = metadata.streams.some((s) => s.codec_type === 'subtitle');
      const videoStream = metadata.streams.find((s) => s.codec_type === 'video');

      resolve({
        duration,
        hasAudio,
        hasSubtitles,
        width: videoStream?.width,
        height: videoStream?.height,
      });
    });
  });
}

/**
 * Merge video with audio and overlay logo
 */
export async function mergeVideoWithAudio(
  videoPath: string,
  audioPath: string,
  logoPath: string | null,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    let command = ffmpeg(videoPath)
      .input(audioPath)
      .outputOptions('-map', '0:v:0') // Video from input 1
      .outputOptions('-map', '1:a:0') // Audio from input 2
      .outputOptions('-c:v', 'libx264')
      .outputOptions('-c:a', 'aac')
      .outputOptions('-shortest');

    // Add logo overlay if provided
    if (logoPath) {
      command = command
        .input(logoPath)
        .outputOptions('-filter_complex', 'overlay=10:10:alpha=0.5'); // 50% opacity, positioned at 10:10
    }

    command
      .output(outputPath)
      .on('end', () => resolve())
      .on('error', (err) => reject(new Error(`FFmpeg merge error: ${err.message}`)))
      .run();
  });
}

/**
 * Burn subtitles into video
 */
export async function burnSubtitles(
  videoPath: string,
  subtitlePath: string,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const escapedSubtitlePath = subtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:');
    
    ffmpeg(videoPath)
      .input(subtitlePath)
      .outputOptions(
        '-vf',
        `subtitles='${escapedSubtitlePath}':force_style='FontSize=16,PrimaryColour=&H00FFFFFF&'`
      )
      .outputOptions('-c:v', 'libx264')
      .outputOptions('-c:a', 'aac')
      .output(outputPath)
      .on('end', () => resolve())
      .on('error', (err) => reject(new Error(`FFmpeg subtitle error: ${err.message}`)))
      .run();
  });
}

/**
 * Call Python script to separate vocals using Demucs
 */
export async function separateVocals(
  inputAudioPath: string,
  outputDir: string
): Promise<{
  accompaniment: string;
  vocals: string;
}> {
  const { execSync } = require('child_process');
  
  try {
    // Run Python script
    execSync(`python3 /Users/tuht1/Downloads/extract_background_music.py "${inputAudioPath}" "${outputDir}"`, {
      stdio: 'inherit',
    });

    // Find the output files
    const demucsOutputDir = path.join(outputDir, 'htdemucs', path.basename(inputAudioPath, path.extname(inputAudioPath)));
    
    return {
      accompaniment: path.join(demucsOutputDir, 'other.wav'),
      vocals: path.join(demucsOutputDir, 'vocals.wav'),
    };
  } catch (error) {
    throw new Error(`Demucs separation failed: ${error}`);
  }
}
