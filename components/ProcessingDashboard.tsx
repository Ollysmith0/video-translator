'use client';

import { useEffect, useState } from 'react';

interface ProcessingJob {
  jobId: string;
  status: string;
  progress: number;
  error?: string;
  files: Record<string, any>;
}

export default function ProcessingDashboard({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<ProcessingJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/process/status/${jobId}`);
        if (!response.ok) throw new Error('Failed to fetch status');
        
        const data = await response.json();
        setJob(data);

        // Continue polling if not completed
        if (data.status !== 'completed' && data.status !== 'error') {
          setTimeout(checkStatus, 3000); // Poll every 3 seconds
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error checking status');
      } finally {
        setLoading(false);
      }
    };

    checkStatus();
  }, [jobId]);

  const getStepStatus = (stepName: string) => {
    if (!job) return 'pending';
    
    const steps = ['uploading', 'extracting', 'translating', 'synthesizing', 'editing', 'completed'];
    const currentStep = steps.indexOf(job.status);
    const checkStep = steps.indexOf(stepName);

    if (checkStep < currentStep) return 'completed';
    if (checkStep === currentStep) return 'in-progress';
    return 'pending';
  };

  const steps = [
    { name: 'uploading', label: 'Upload Video' },
    { name: 'extracting', label: 'Extract Audio & Subtitles' },
    { name: 'translating', label: 'Translate Subtitles' },
    { name: 'synthesizing', label: 'Generate Voice-Over' },
    { name: 'editing', label: 'Edit & Merge' },
    { name: 'completed', label: 'Complete' },
  ];

  if (error) {
    return (
      <div className="w-full max-w-2xl">
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          <p className="font-semibold">Error</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Processing Video</h2>
        <p className="text-gray-600">Job ID: {jobId}</p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-gray-700">Overall Progress</span>
          <span className="text-sm font-semibold text-gray-700">{job?.progress || 0}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-blue-500 h-3 rounded-full transition-all duration-300"
            style={{ width: `${job?.progress || 0}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-4">
        {steps.map((step) => {
          const status = getStepStatus(step.name);
          
          return (
            <div key={step.name} className="flex items-start">
              <div className="flex-shrink-0">
                {status === 'completed' && (
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-500">
                    <svg
                      className="h-5 w-5 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}
                {status === 'in-progress' && (
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-500 animate-pulse">
                    <span className="text-white text-sm font-bold">•</span>
                  </div>
                )}
                {status === 'pending' && (
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-gray-300">
                    <span className="text-gray-600 text-sm">-</span>
                  </div>
                )}
              </div>

              <div className="ml-4">
                <p
                  className={`text-sm font-semibold ${
                    status === 'completed'
                      ? 'text-green-600'
                      : status === 'in-progress'
                      ? 'text-blue-600'
                      : 'text-gray-500'
                  }`}
                >
                  {step.label}
                </p>
                {status === 'in-progress' && (
                  <p className="text-xs text-gray-500 mt-1">Processing...</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Error Message */}
      {job?.error && (
        <div className="mt-8 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          <p className="font-semibold">Processing Error</p>
          <p className="text-sm mt-2">{job.error}</p>
        </div>
      )}

      {/* Completion Message */}
      {job?.status === 'completed' && (
        <div className="mt-8 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
          <p className="font-semibold">✓ Processing Complete!</p>
          <p className="text-sm mt-2">Your video is ready to download.</p>
        </div>
      )}
    </div>
  );
}
