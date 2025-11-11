
import React, { useState, useCallback, useRef } from 'react';
import { generateSrtFromAudio } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, FileIcon, SpinnerIcon, DownloadIcon, CopyIcon, BackIcon } from './components/icons';

type AppState = 'idle' | 'file-selected' | 'processing' | 'success' | 'error';

export default function App() {
  const [mp3File, setMp3File] = useState<File | null>(null);
  const [srtContent, setSrtContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>('idle');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type === 'audio/mpeg' || file.name.endsWith('.mp3')) {
        setMp3File(file);
        setAppState('file-selected');
        setError(null);
      } else {
        setError('Please select a valid MP3 file.');
        setAppState('error');
      }
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleGenerateSrt = useCallback(async () => {
    if (!mp3File) {
      setError('No file selected.');
      setAppState('error');
      return;
    }

    setAppState('processing');
    setError(null);
    setSrtContent('');

    try {
      const base64Audio = await fileToBase64(mp3File);
      const generatedSrt = await generateSrtFromAudio(base64Audio, mp3File.type);
      
      // Clean up the response from markdown code blocks if any
      const cleanedSrt = generatedSrt.replace(/```srt\n|```/g, '').trim();
      
      setSrtContent(cleanedSrt);
      setAppState('success');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setAppState('error');
    }
  }, [mp3File]);
  
  const handleDownload = () => {
    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mp3File?.name.replace(/\.mp3$/, '') || 'captions'}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(srtContent).catch(err => {
        setError("Failed to copy text.");
    });
  };

  const handleReset = () => {
    setMp3File(null);
    setSrtContent('');
    setError(null);
    setAppState('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };


  const renderContent = () => {
    switch (appState) {
      case 'processing':
        return (
          <div className="text-center p-8">
            <SpinnerIcon className="w-12 h-12 mx-auto animate-spin text-indigo-400" />
            <p className="mt-4 text-lg font-medium">Generating subtitles...</p>
            <p className="text-sm text-gray-400">This may take a few moments.</p>
          </div>
        );
      case 'success':
        return (
          <div className="w-full flex flex-col space-y-4">
            <h3 className="text-lg font-semibold text-center">Generated SRT Content</h3>
            <textarea
              readOnly
              value={srtContent}
              className="w-full h-64 p-3 bg-gray-900 border border-gray-600 rounded-md font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <button onClick={handleDownload} className="flex-1 btn-primary">
                <DownloadIcon className="w-5 h-5 mr-2" /> Download .srt
              </button>
              <button onClick={handleCopy} className="flex-1 btn-secondary">
                <CopyIcon className="w-5 h-5 mr-2" /> Copy to Clipboard
              </button>
            </div>
            <button onClick={handleReset} className="btn-secondary w-full">
              <BackIcon className="w-5 h-5 mr-2" /> Start Over
            </button>
          </div>
        );
      case 'idle':
      case 'file-selected':
      case 'error':
      default:
        return (
          <div className="w-full flex flex-col items-center space-y-6">
            <div
              onClick={triggerFileSelect}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className={`w-full p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200 text-center ${
                isDragging ? 'border-indigo-400 bg-gray-700' : 'border-gray-600 hover:border-indigo-500'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => handleFileChange(e.target.files)}
                accept="audio/mpeg,.mp3"
                className="hidden"
              />
              <UploadIcon className="w-12 h-12 mx-auto text-gray-400" />
              <p className="mt-4 font-semibold text-gray-200">
                Drag & Drop your MP3 file here
              </p>
              <p className="text-sm text-gray-400">or click to select file</p>
            </div>
            {mp3File && (
              <div className="w-full p-4 bg-gray-700 rounded-lg flex items-center justify-between">
                 <div className="flex items-center space-x-3">
                    <FileIcon className="w-6 h-6 text-indigo-400" />
                    <span className="font-medium text-gray-200 truncate">{mp3File.name}</span>
                 </div>
                 <button onClick={handleReset} className="text-gray-400 hover:text-white">&times;</button>
              </div>
            )}
            {error && <p className="text-red-400 text-center">{error}</p>}
            <button
              onClick={handleGenerateSrt}
              disabled={!mp3File}
              className="w-full btn-primary disabled:bg-indigo-800 disabled:cursor-not-allowed"
            >
              Generate SRT
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-900 text-gray-100 font-sans">
        <style>{`
            .btn-primary {
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0.75rem 1.5rem;
                font-weight: 600;
                color: white;
                background-color: #4f46e5;
                border-radius: 0.5rem;
                transition: background-color 0.2s;
            }
            .btn-primary:hover:not(:disabled) {
                background-color: #4338ca;
            }
             .btn-secondary {
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0.75rem 1.5rem;
                font-weight: 600;
                color: #e5e7eb;
                background-color: #374151;
                border-radius: 0.5rem;
                transition: background-color 0.2s;
            }
            .btn-secondary:hover {
                background-color: #4b5563;
            }
        `}</style>
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center">
        <header className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            Khmer SRT Generator
          </h1>
          <p className="mt-3 text-lg text-gray-300 max-w-xl">
            Upload your Khmer MP3 audio and instantly get a formatted SRT subtitle file, powered by Gemini.
          </p>
        </header>
        <main className="w-full p-6 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl shadow-2xl flex justify-center items-center">
            {renderContent()}
        </main>
        <footer className="mt-8 text-sm text-gray-500">
          <p>Powered by Google Gemini</p>
        </footer>
      </div>
    </div>
  );
}
