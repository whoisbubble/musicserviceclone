'use client';

import { Playlist } from '@/app/lib/types';
import { ListMusic, Calendar, Lock, Eye } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface PlaylistCardProps {
  playlist: Playlist;
}

export default function PlaylistCard({ playlist }: PlaylistCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <Link href={`/playlists/${playlist.id}`}>
      <div className="bg-white rounded-xl border hover:shadow-lg transition overflow-hidden cursor-pointer">
        {/* Обложка */}
        {playlist.thumbnail ? (
          <div className="aspect-video relative bg-gray-100">
            <Image
              src={playlist.thumbnail}
              alt={playlist.title}
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition flex items-center justify-center">
              <Eye className="w-8 h-8 text-white opacity-0 hover:opacity-100 transition" />
            </div>
          </div>
        ) : (
          <div className="aspect-video bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
            <ListMusic className="w-12 h-12 text-purple-400" />
          </div>
        )}
        
        <div className="p-4 space-y-3">
          <h3 className="font-semibold text-lg line-clamp-2">
            {playlist.title}
          </h3>
          
          <p className="text-sm text-gray-600 line-clamp-2">
            {playlist.description || 'Нет описания'}
          </p>
          
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <ListMusic className="w-3 h-3" />
              {playlist.count} треков
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(playlist.date_updated)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}