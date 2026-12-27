'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Circle } from 'lucide-react';
import { useCachedSession } from '@/lib/use-cached-session';
import { toast } from 'sonner';

interface Milestone {
  id: string;
  label: string;
  date: string;
  desc: string;
}

const MILESTONES: Milestone[] = [
  { id: 'register', label: 'Register & Explore', date: 'Jan–Feb', desc: 'Create account, browse orgs, make first contributions.' },
  { id: 'apply', label: 'Student Application', date: 'Feb–Mar', desc: 'Submit proposals to up to 3 orgs using the builder.' },
  { id: 'results', label: 'Results & Bonding', date: 'Apr', desc: 'Accepted? Start bonding period with mentors.' },
  { id: 'coding1', label: 'Coding Period 1', date: 'May–Jun', desc: 'First evaluations. Track PRs here.' },
  { id: 'coding2', label: 'Coding Period 2', date: 'Jul–Aug', desc: 'Final stretch + final eval.' },
  { id: 'final', label: 'Final Results', date: 'Sep', desc: 'Celebrate & update your stage to alumni!' },
];

export default function TimelineClient() {
  const { data: session, isPending } = useCachedSession();
  const [completed, setCompleted] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const stage = (session as any)?.user?.gsocStage || '';
  const progressJson = (session as any)?.user?.gsocProgress || '{}';

  // Load from profile on mount / session change (optimized, no poll)
  useEffect(() => {
    if (!session) return;
    try {
      const p = JSON.parse(progressJson || '{}');
      if (Array.isArray(p.completed)) setCompleted(p.completed);
    } catch {}
  }, [progressJson, session]);

  const toggle = async (id: string) => {
    const next = completed.includes(id)
      ? completed.filter(c => c !== id)
      : [...completed, id];

    setCompleted(next); // optimistic

    setSaving(true);
    try {
      const newProgress = JSON.stringify({ completed: next, updatedAt: new Date().toISOString() });
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gsocProgress: newProgress })
      });
      if (!res.ok) throw new Error();
      // cache will be invalidated by api
      toast.success('Progress saved');
    } catch {
      // revert on fail
      setCompleted(completed);
      toast.error('Failed to save progress');
    } finally {
      setSaving(false);
    }
  };

  if (isPending) return <div className="p-8 text-neutral-500">Loading timeline...</div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-2xl font-medium">
          <Calendar className="text-yellow-400" /> GSoC Timeline
        </div>
        <p className="text-sm text-neutral-400 mt-1">Mark your personal progress. Changes sync to your profile instantly.</p>
        {stage && <p className="mt-1 text-emerald-400 text-sm">Current stage: <span className="capitalize">{stage}</span></p>}
      </div>

      <div className="space-y-3">
        {MILESTONES.map((m, idx) => {
          const done = completed.includes(m.id);
          return (
            <button
              key={m.id}
              onClick={() => toggle(m.id)}
              disabled={saving}
              className={`w-full text-left flex gap-4 p-4 border rounded-lg transition ${done ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-neutral-800/50 hover:bg-[#181819]'} disabled:opacity-60`}
            >
              <div className="mt-0.5 shrink-0">
                {done ? <CheckCircle2 className="text-emerald-400" size={20} /> : <Circle className="text-neutral-500" size={20} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className={`font-medium ${done ? 'line-through text-neutral-400' : 'text-white'}`}>{m.label}</span>
                  <span className="text-xs text-neutral-500">{m.date}</span>
                </div>
                <p className="text-sm text-neutral-400 mt-0.5">{m.desc}</p>
              </div>
              <div className="text-[10px] self-center text-neutral-500">{idx + 1}</div>
            </button>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-neutral-500">Tip: Update your stage in Settings for personalized recommendations across the app.</p>
    </div>
  );
}
