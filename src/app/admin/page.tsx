'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DistributionTab } from '@/components/admin/DistributionTab';
import { MembersTab } from '@/components/admin/MembersTab';
import { PairingsTab } from '@/components/admin/PairingsTab';
import { ProfilesTab } from '@/components/admin/ProfilesTab';
import { LoadingEnvelope, MobileShell } from '@/components/scrapbook/ScrapbookPrimitives';
import type { MeResponse } from '@/lib/client-types';
import type {
  AdminProfileReviewDto,
  AdminSecretNoteDto,
  DistributionRowDto,
} from '@/lib/permissions/admin-review-service';
import type {
  AdminParticipantDto,
  PairingDiagnosticsDto,
  PairingEntryDto,
  PartySettingsDto,
} from '@/lib/permissions/service';

type AdminTab = 'members' | 'pairings' | 'profiles' | 'distribution';

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('members');
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [settings, setSettings] = useState<PartySettingsDto | null>(null);
  const [participants, setParticipants] = useState<AdminParticipantDto[]>([]);
  const [pairings, setPairings] = useState<PairingEntryDto[]>([]);
  const [diagnostics, setDiagnostics] = useState<PairingDiagnosticsDto | null>(null);
  const [profiles, setProfiles] = useState<AdminProfileReviewDto[]>([]);
  const [distribution, setDistribution] = useState<DistributionRowDto[]>([]);
  const [notes, setNotes] = useState<AdminSecretNoteDto[]>([]);

  const loadAll = async () => {
    const meRes = await fetch('/api/me');
    if (meRes.status === 401) {
      router.replace('/login');
      return;
    }
    if (!meRes.ok) return;
    const meData = (await meRes.json()) as MeResponse;
    if (meData.user.role !== 'admin') {
      router.replace('/');
      return;
    }
    setMe(meData);

    const [setRes, partRes, pairRes, profRes, distRes, noteRes] = await Promise.all([
      fetch('/api/admin/settings'),
      fetch('/api/admin/participants'),
      fetch('/api/admin/pairings'),
      fetch('/api/admin/profiles'),
      fetch('/api/admin/distribution'),
      fetch('/api/admin/notes'),
    ]);

    if (setRes.ok) setSettings(((await setRes.json()) as { settings: PartySettingsDto }).settings);
    if (partRes.ok) {
      setParticipants(((await partRes.json()) as { participants: AdminParticipantDto[] }).participants);
    }
    if (pairRes.ok) {
      const pairData = (await pairRes.json()) as {
        pairings: PairingEntryDto[];
        diagnostics: PairingDiagnosticsDto;
      };
      setPairings(pairData.pairings);
      setDiagnostics(pairData.diagnostics);
    }
    if (profRes.ok) {
      setProfiles(((await profRes.json()) as { profiles: AdminProfileReviewDto[] }).profiles);
    }
    if (distRes.ok) {
      setDistribution(((await distRes.json()) as { rows: DistributionRowDto[] }).rows);
    }
    if (noteRes.ok) {
      setNotes(((await noteRes.json()) as { notes: AdminSecretNoteDto[] }).notes);
    }
  };

  useEffect(() => {
    let active = true;
    loadAll().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading || !me || !settings || !diagnostics) {
    return (
      <MobileShell title="邮局长工作台" showNav={false}>
        <LoadingEnvelope text="正在打开邮局长档案柜..." />
      </MobileShell>
    );
  }

  const pendingCount = profiles.filter((p) => p.profileStatus === 'pending_review').length;

  return (
    <MobileShell
      title="邮局长工作台"
      subtitle="发号 · 配对 · 审阅派发 · 线下对照"
      isAdmin
      unreadNotesCount={me.unreadReceivedNotesCount}
      recipientReady={me.recipientStatus === 'ready' && !me.user.hasOpenedLetter}
    >
      {/* 4 Crisp Snow-Night Index Tabs */}
      <div className="mb-4 grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-white/90 bg-white/95 p-1.5 shadow-jelly-sm backdrop-blur-md">
        {(
          [
            ['members', '发号'],
            ['pairings', '配对'],
            ['profiles', pendingCount > 0 ? `审阅(${pendingCount})` : '审阅'],
            ['distribution', '对照'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`min-h-[38px] rounded-xl text-xs font-extrabold transition-all ${
              tab === key
                ? 'bg-santa-red text-white shadow-wax-red'
                : 'text-ink-soft hover:bg-snow-hill hover:text-ink-navy'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'members' && (
        <MembersTab
          currentUserId={me.user.id}
          settings={settings}
          participants={participants}
          onReload={loadAll}
        />
      )}

      {tab === 'pairings' && (
        <PairingsTab
          participants={participants}
          pairings={pairings}
          diagnostics={diagnostics}
          onReload={loadAll}
        />
      )}

      {tab === 'profiles' && <ProfilesTab profiles={profiles} onReload={loadAll} />}

      {tab === 'distribution' && <DistributionTab rows={distribution} notes={notes} />}
    </MobileShell>
  );
}
