'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface UpdateNoticeProps {
  message: string;        // Текст уведомления
  storageKey?: string;    // Ключ для localStorage (по умолчанию 'update-notice-shown')
}

export default function UpdateNotice({ 
  message, 
  storageKey = 'update-notice-shown' 
}: UpdateNoticeProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Проверяем, видел ли пользователь это уведомление
    const hasSeen = localStorage.getItem(storageKey);
    if (!hasSeen) {
      // Показываем только если не видел
      setIsVisible(true);
    }
  }, [storageKey]);

  const handleClose = () => {
    // Сохраняем в localStorage, что пользователь видел уведомление
    localStorage.setItem(storageKey, 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 max-w-md bg-blue-600 text-white rounded-lg shadow-lg z-50 animate-slide-up">
      <div className="flex items-start p-4">
        <div className="flex-1 mr-2">
          <p className="text-sm">{message}</p>
        </div>
        <button
          onClick={handleClose}
          className="text-white/80 hover:text-white transition p-1"
          aria-label="Закрыть уведомление"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}