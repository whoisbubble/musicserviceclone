'use client';

import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';

export default function MusicPage() {
  const access = useAccessState();

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="MusSearch доступен по подписке"
        description="Расширенный поиск музыки остаётся частью платного доступа. В бесплатном режиме оставили обычный поиск по каталогу."
      />
    );
  }

  return (
    <div className="panel-card p-8 text-center">
      <h1 className="text-2xl font-semibold text-white">MusSearch</h1>
      <p className="mt-3 text-slate-300">
        Раздел в разработке. Скоро здесь появится расширенный поиск музыки.
      </p>
    </div>
  );
}
