import { Heart } from 'lucide-react';
import { DONATE_URL } from '@/app/lib/constants';

export default function DonateButton() {
  return (
    <div className="flex justify-center">
      <a
        href={DONATE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-6 py-3 bg-pink-500 hover:bg-pink-600 text-white rounded-full font-medium transition shadow-lg"
      >
        <Heart className="w-5 h-5 fill-current" />
        Киньте бабла, я старался
      </a>
    </div>
  );
}