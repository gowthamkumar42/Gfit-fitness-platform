'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TrainerPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/chat?tab=trainer');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
