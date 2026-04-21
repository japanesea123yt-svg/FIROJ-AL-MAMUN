import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Download, Volume2 } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface AudioPlayerProps {
  base64Data: string;
  onDownload?: () => void;
}

export function AudioPlayer({ base64Data }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (base64Data) {
      try {
        setError(null);
        setIsPlaying(false);
        setProgress(0);

        const binary = atob(base64Data);
        const array = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          array[i] = binary.charCodeAt(i);
        }
        
        // Wrap PCM in WAV header (Gemini returns 24000Hz 16-bit mono)
        const wavHeader = createWavHeader(array.length, 24000);
        const wavBlob = new Blob([wavHeader, array], { type: 'audio/wav' });
        const url = URL.createObjectURL(wavBlob);
        
        if (audioRef.current) {
          audioRef.current.src = url;
          audioRef.current.load(); // Vital for updating the source
        }

        return () => URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Audio Decoding Error:", err);
        setError("Audio decode korte somossa hoyeche.");
      }
    }
  }, [base64Data]);

  const togglePlay = async () => {
    if (audioRef.current && !error) {
      try {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          await audioRef.current.play();
          setIsPlaying(true);
        }
      } catch (err) {
        console.error("Playback error:", err);
        setError("Playback failed. Please try again.");
      }
    }
  };

  const handleDownload = () => {
    if (audioRef.current?.src) {
      const link = document.createElement('a');
      link.href = audioRef.current.src;
      link.download = `voice-${Date.now()}.wav`;
      link.click();
    }
  };

  return (
    <div className="glass-card p-4 flex flex-col gap-4">
      <audio 
        ref={audioRef} 
        onEnded={() => setIsPlaying(false)}
        onTimeUpdate={(e) => {
          const target = e.target as HTMLAudioElement;
          setProgress((target.currentTime / target.duration) * 100);
        }}
      />
      
      <div className="flex items-center gap-4">
        <button 
          onClick={togglePlay}
          className="w-12 h-12 flex items-center justify-center bg-blue-500 hover:bg-blue-600 rounded-full transition-colors"
        >
          {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-1" />}
        </button>

        <div className="flex-1">
          <div className="flex justify-between text-xs text-neutral-400 mb-1 font-mono">
            <span className={cn(error ? "text-red-400" : "text-neutral-400 uppercase")}>
              {error ? error : isPlaying ? 'PLAYING' : 'READY'}
            </span>
            <span>24.0 kHz</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-400 transition-[width] duration-100 ease-linear" 
              style={{ width: `${progress}%` }} 
            />
          </div>
        </div>

        <button 
          onClick={handleDownload}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors text-neutral-400 hover:text-white"
          title="Download WAV"
        >
          <Download className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

function createWavHeader(dataLength: number, sampleRate: number) {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk length
  view.setUint32(4, 36 + dataLength, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (1 is PCM)
  view.setUint16(20, 1, true);
  // channel count
  view.setUint16(22, 1, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, sampleRate * 2, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, 2, true);
  // bits per sample
  view.setUint16(34, 16, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, dataLength, true);

  return new Uint8Array(header);
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
