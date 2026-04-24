# 🎬 Video Translator & Dubber

A Next.js full-stack web application that automatically extracts subtitles from videos, translates them to Vietnamese, and generates dubbed audio using Google Cloud Text-to-Speech.

## ✨ Features

- **Video Upload**: Drag-and-drop or click to upload MP4/MOV/AVI videos (up to 5GB)
- **Audio Extraction**: Automatically extract audio from video files using FFmpeg
- **Subtitle Extraction**: Extract embedded subtitles from videos (or upload SRT files)
- **AI Translation**: Translate subtitles to Vietnamese using Claude API or Google Translate
- **Voice Synthesis**: Generate natural-sounding Vietnamese voice-over using Google Cloud TTS
- **Video Editing**: Automatically merge video, new audio, subtitles, and logo overlay
- **Progress Tracking**: Real-time processing status dashboard
- **Download**: Download final dubbed video

## 🏗️ Architecture

### Frontend (React + Next.js)
- **Pages**:
  - `/` - Home page with upload form
  - `/processing/[jobId]` - Processing dashboard with live progress

- **Components**:
  - `UploadForm.tsx` - File upload with drag-and-drop
  - `ProcessingDashboard.tsx` - Progress tracking UI

### Backend (Node.js + Next.js API Routes)
- `/api/process/upload` - File upload handler
- `/api/process/extract` - Audio & subtitle extraction
- `/api/process/translate` - Subtitle translation
- `/api/process/synthesize` - Vietnamese voice generation
- `/api/process/edit` - Video merging and editing
- `/api/process/status/[jobId]` - Job status query
- `/api/process/download/[jobId]` - Video download

### Utilities
- `lib/video.ts` - FFmpeg wrappers, job management
- `lib/translation.ts` - SRT parsing, translation logic
- `lib/tts.ts` - Google Cloud TTS integration

## 📋 Prerequisites

### System Requirements
- Node.js 16+
- Python 3.10+
- FFmpeg
- Google Cloud SDK (for TTS)

### Installation

1. **Install FFmpeg**:
   ```bash
   # macOS
   brew install ffmpeg
   
   # Ubuntu
   sudo apt-get install ffmpeg
   
   # Windows - Download from https://ffmpeg.org/download.html
   ```

2. **Install Demucs** (for vocal separation):
   ```bash
   pip3 install demucs torch
   ```

3. **Setup Google Cloud**:
   - Create a Google Cloud project
   - Enable Text-to-Speech API
   - Create a service account and download JSON key
   - Save as `google-cloud-key.json` in project root

4. **Install Node Dependencies**:
   ```bash
   npm install
   ```

5. **Configure Environment**:
   ```bash
   cp .env.local.example .env.local
   # Edit .env.local with your API keys and paths
   ```

## 🚀 Quick Start

### Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build
```bash
npm run build
npm start
```

## 🔧 Configuration

### `.env.local`
```env
# Google Cloud
GOOGLE_APPLICATION_CREDENTIALS=./google-cloud-key.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id

# APIs
OPENAI_API_KEY=your-key (optional)
ANTHROPIC_API_KEY=your-key (optional)

# File Handling
MAX_FILE_SIZE=5000000000
UPLOAD_DIR=./public/uploads
TMP_DIR=./tmp

# Processing
FFMPEG_PATH=ffmpeg
DEMUCS_PATH=demucs

# App
NODE_ENV=development
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## 📊 Processing Flow

```
1. Upload Video
   ↓
2. Extract Audio & Subtitles (FFmpeg)
   ↓
3. Translate Subtitles to Vietnamese (Claude/Google)
   ↓
4. Generate Vietnamese Voice-Over (Google TTS)
   ↓
5. Merge Video + Audio + Subtitles + Logo (FFmpeg)
   ↓
6. Download Final Video
```

## 🎯 Supported Formats

### Video Input
- ✅ MP4 (H.264, H.265)
- ✅ MOV (QuickTime)
- ✅ AVI
- ✅ Up to 5GB file size
- ✅ All frame rates (24, 25, 29.97, 30, 60fps)
- ✅ 4K resolution supported

### Output
- MP4 (H.264 codec, AAC audio)
- Contains Vietnamese subtitles and voice-over
- Logo overlay with 50% opacity
- Original video dimensions preserved

## ⚙️ API Endpoints

### Upload
```bash
POST /api/process/upload
Content-Type: multipart/form-data

file: <video file>

Response:
{
  jobId: "uuid",
  filename: "filename",
  size: 123456,
  status: "extracting"
}
```

### Extract
```bash
POST /api/process/extract
Content-Type: application/json

{ jobId: "uuid" }

Response:
{
  jobId: "uuid",
  status: "success",
  data: {
    audioExtracted: true,
    subtitleExtracted: true,
    videoDuration: 120
  }
}
```

### Translate
```bash
POST /api/process/translate
Content-Type: application/json

{
  jobId: "uuid",
  srtContent: "srt file content",
  method: "google|claude",
  targetLanguage: "Vietnamese"
}

Response:
{
  jobId: "uuid",
  status: "success",
  data: {
    entriesCount: 50,
    translatedSrtPath: "path/to/file"
  }
}
```

### Synthesize
```bash
POST /api/process/synthesize
Content-Type: application/json

{ jobId: "uuid", voice: "female|male" }

Response:
{
  jobId: "uuid",
  status: "success",
  data: {
    mp3Path: "path/to/file",
    segmentsProcessed: 50,
    voiceUsed: "vi-VN-Neural2-A"
  }
}
```

### Edit
```bash
POST /api/process/edit
Content-Type: application/json

{
  jobId: "uuid",
  logoPath: "path/to/logo.png"  // optional
}

Response:
{
  jobId: "uuid",
  status: "success",
  data: {
    finalVideoPath: "uuid-final.mp4",
    downloadUrl: "/api/process/download/uuid"
  }
}
```

### Status
```bash
GET /api/process/status/[jobId]

Response:
{
  jobId: "uuid",
  status: "extracting|translating|synthesizing|editing|completed|error",
  progress: 45,
  error: null,
  files: { ... }
}
```

### Download
```bash
GET /api/process/download/[jobId]

Response:
<binary video file>
Headers:
  Content-Type: video/mp4
  Content-Disposition: attachment; filename="uuid-final.mp4"
```

## 🧪 Testing

### Manual Testing

1. **Upload Test Video**:
   ```bash
   # Download a sample video from online or use an existing one
   # Upload via the web interface
   ```

2. **Monitor Progress**:
   - Watch the dashboard update in real-time
   - Check browser console for errors
   - Check server logs for processing status

3. **Verify Output**:
   - Download the final video
   - Play in VLC or browser
   - Check for:
     - ✅ Vietnamese subtitles visible
     - ✅ Vietnamese audio playing
     - ✅ Logo overlay visible (if provided)
     - ✅ No original vocals

### Automated Testing (Todo)
```bash
npm test
```

## 📁 Project Structure

```
video-translator/
├── app/
│   ├── api/
│   │   └── process/
│   │       ├── upload/
│   │       ├── extract/
│   │       ├── translate/
│   │       ├── synthesize/
│   │       ├── edit/
│   │       ├── status/
│   │       └── download/
│   ├── processing/
│   │   └── [jobId]/
│   │       └── page.tsx
│   └── page.tsx
├── components/
│   ├── UploadForm.tsx
│   └── ProcessingDashboard.tsx
├── lib/
│   ├── video.ts
│   ├── translation.ts
│   └── tts.ts
├── public/
│   └── uploads/
├── tmp/
├── .env.local
├── .env.example
└── package.json
```

## 🔐 Security Considerations

- ✅ File upload size limited to 5GB
- ✅ File type validation (video/* only)
- ✅ Job IDs are UUIDs (hard to guess)
- ✅ Temporary files cleaned after processing
- ⚠️ TODO: Add authentication for multi-user deployments
- ⚠️ TODO: Add rate limiting
- ⚠️ TODO: Add CSRF protection

## 🐛 Troubleshooting

### FFmpeg not found
```bash
# Check if FFmpeg is installed
which ffmpeg

# Or specify path in .env.local
FFMPEG_PATH=/usr/local/bin/ffmpeg
```

### Google Cloud TTS errors
```bash
# Check credentials file exists
ls -la google-cloud-key.json

# Verify API is enabled in Google Cloud Console
# Verify service account has TTS permissions
```

### Subtitle extraction fails
```bash
# Video might not have embedded subtitles
# Upload SRT file separately instead
# Or use external tool to extract first
```

### Python/Demucs issues
```bash
# Verify Python 3.10+
python3 --version

# Verify Demucs installed
python3 -m demucs --help

# Reinstall Demucs
pip3 install --upgrade demucs torch
```

## 📈 Performance Notes

- **Processing Time**: 10-15 minutes per video (depends on length and resolution)
- **Disk Space**: Requires ~2x video size for temporary files
- **CPU**: Demucs and FFmpeg are CPU-intensive
- **RAM**: Recommend 8GB+ for smooth processing

## 🚧 Future Enhancements

- [ ] Multi-user support with authentication
- [ ] Queue-based background processing (Redis/Bull)
- [ ] Cloud storage support (AWS S3, Google Cloud Storage)
- [ ] Database for job history (PostgreSQL)
- [ ] Batch processing
- [ ] Custom voice selection
- [ ] Subtitle timing adjustment UI
- [ ] Support for more languages
- [ ] Docker containerization
- [ ] WebSocket real-time progress updates

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues or questions, please open a GitHub issue or contact the maintainers.

---

**Made with ❤️ for content creators**

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
