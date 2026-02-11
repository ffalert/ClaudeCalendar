'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SetupWizard } from '@/components/smarthome/SetupWizard';

export default function SetupPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/home"
          className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Home Assistant Setup
        </h1>
      </div>
      <SetupWizard />
    </div>
  );
}
