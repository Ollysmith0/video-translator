import UploadForm from '@/components/UploadForm';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🎬 Video Translator & Dubber
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            Extract subtitles, translate, and dub your videos to Vietnamese
          </p>
          <p className="text-gray-500">
            Powered by AI for seamless translation and professional voice-over
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Feature Cards */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-3xl mb-3">🎵</div>
            <h3 className="font-semibold text-gray-900 mb-2">Extract Audio</h3>
            <p className="text-gray-600 text-sm">
              Automatically extract audio and subtitles from your video file
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-3xl mb-3">🌐</div>
            <h3 className="font-semibold text-gray-900 mb-2">Translate</h3>
            <p className="text-gray-600 text-sm">
              AI-powered translation of subtitles to Vietnamese
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-3xl mb-3">🎤</div>
            <h3 className="font-semibold text-gray-900 mb-2">Dub</h3>
            <p className="text-gray-600 text-sm">
              Generate natural-sounding Vietnamese voice-over
            </p>
          </div>
        </div>

        {/* Upload Form Section */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <UploadForm />
        </div>

        {/* Instructions */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-blue-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              How It Works
            </h3>
            <ol className="space-y-3 text-sm text-gray-700">
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">1.</span>
                <span>Upload your MP4 video file</span>
              </li>
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">2.</span>
                <span>App extracts audio and subtitles</span>
              </li>
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">3.</span>
                <span>Subtitles translated to Vietnamese</span>
              </li>
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">4.</span>
                <span>Vietnamese voice-over generated</span>
              </li>
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">5.</span>
                <span>Video merged with new audio and subtitles</span>
              </li>
              <li className="flex">
                <span className="font-bold text-blue-600 mr-3">6.</span>
                <span>Download your dubbed video</span>
              </li>
            </ol>
          </div>

          <div className="bg-indigo-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Supported Formats
            </h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li>✓ MP4 (H.264, H.265)</li>
              <li>✓ MOV (QuickTime)</li>
              <li>✓ AVI</li>
              <li>✓ File size up to 5GB</li>
              <li>✓ All frame rates supported</li>
              <li>✓ 4K resolution supported</li>
            </ul>
            <p className="text-xs text-gray-500 mt-4">
              Processing time: ~10-15 minutes depending on video length
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
