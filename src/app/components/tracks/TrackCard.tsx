'use client';

import { Track } from '@/app/lib/types';
import { usePlayUrl } from '@/app/hooks/usePlayUrl';
import { Play, Download, Clock, Music2, Hash, Globe } from 'lucide-react';
import { useState } from 'react';
import { STAGES } from '@/app/lib/constants';

interface TrackCardProps {
  track: Track;
}

export default function TrackCard({ track }: TrackCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioId = track.audios?.[0]?.audio_id;
  const { data: streamUrl, isLoading: urlLoading } = usePlayUrl(audioId);
  
  const stageInfo = STAGES.find(s => s.value === track.stage);
  
  const duration = track.audios?.[0]?.length 
    ? Math.floor(track.audios[0].length / 60) + ':' + 
      Math.floor(track.audios[0].length % 60).toString().padStart(2, '0')
    : '—';

  const handleDownload = () => {
    if (!streamUrl) return;
    window.open(streamUrl, '_blank');
  };

  return (
    <div className="bg-white rounded-xl border hover:shadow-lg transition p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-semibold text-lg">{track.title}</h3>
            {track.hit_year && (
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                ХИТ {track.hit_year}
              </span>
            )}
            {track.in_top && (
              <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                ТОП
              </span>
            )}
          </div>
          
          <p className="text-gray-600 mb-2">{track.artist}</p>
          
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
            {stageInfo && (
              <span className={`px-2 py-1 rounded-full ${stageInfo.color}`}>
                {stageInfo.label}
              </span>
            )}
            
            <span className="flex items-center gap-1">
              <Music2 className="w-3 h-3" />
              {track.genre?.name || '—'}
            </span>
            
            <span className="flex items-center gap-1">
              <Hash className="w-3 h-3" />
              {track.bpm} BPM / {track.key || '—'}
            </span>
            
            <span className="flex items-center gap-1">
              <Globe className="w-3 h-3" />
              {track.language === 'RUS' ? 'Русский' : 'English'}
            </span>
            
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {duration}
            </span>
          </div>
        </div>

        <div className="flex gap-2 ml-4">
          {streamUrl && (
            <>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition"
                title="Прослушать"
              >
                <Play className="w-5 h-5" fill={isPlaying ? 'currentColor' : 'none'} />
              </button>
              
              <button
                onClick={handleDownload}
                className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition"
                title="Скачать"
              >
                <Download className="w-5 h-5" />
              </button>
            </>
          )}
          {urlLoading && (
            <div className="p-2">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin"></div>
            </div>
          )}
        </div>
      </div>

      {isPlaying && streamUrl && (
        <div className="mt-4 pt-4 border-t">
          <audio
            controls
            src={streamUrl}
            className="w-full h-10"
            autoPlay
            onEnded={() => setIsPlaying(false)}
          />
        </div>
      )}
    </div>
  );
}