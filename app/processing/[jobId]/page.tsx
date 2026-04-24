'use client';


import ProcessingDashboard from '@/components/ProcessingDashboard';
import Link from 'next/link';
import { use } from 'react';

export default function ProcessingPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-block mb-8 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm"
        >
          ← Back to Home
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <ProcessingDashboard jobId={jobId} />
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>Processing video... Please keep this page open.</p>
          <p className="mt-2">You will be notified when processing is complete.</p>
        </div>
      </div>
    </main>
  );
}
