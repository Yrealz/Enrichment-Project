import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  FileEdit,
  FlaskConical,
  FolderPlus,
  History,
  ListChecks,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActivityCategory,
  ProjectFilterStatus,
  ProjectSortOption,
  ProjectStatus,
  SurveyProject,
} from '../types/project';
import { PROJECT_JSON_SCHEMA_SPEC } from '../data/projectHistoryStore';
import type { ToolkitTabId } from './InstrumentQualityPage';
import type { ScreenType } from '../types';

export type ProjectLaunchTarget =
  | { type: 'toolkit'; tab: ToolkitTabId }
  | { type: 'screen'; screen: ScreenType };

interface RiwayatProyekPageProps {
  projects: SurveyProject[];
  activeProjectId: string | null;
  onOpenProject: (project: SurveyProject, target?: ProjectLaunchTarget) => void;
  onCreateProject: (payload: {
    title: string;
    topic: string;
    objective: string;
    status: ProjectStatus;
    notes: string;
  }) => SurveyProject;
  onSaveCurrentWorkspaceAsProject: () => void;
  onDuplicateProject: (projectId: string) => SurveyProject | null;
  onUpdateProjectMeta: (
    projectId: string,
    updates: { title: string; notes: string; status: ProjectStatus }
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onAddManualActivity: (projectId: string, title: string, description: string) => void;
  onResetDemoProjects: () => void;
}

const STATUS_META: Record<
  ProjectStatus,
  {
    label: string;
    textColor: string;
    dotColor: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  draf: {
    label: 'Draf',
    textColor: 'text-[#5B6B78]',
    dotColor: 'bg-[#5B6B78]',
    icon: FileEdit,
  },
  'uji-instrumen': {
    label: 'Uji Instrumen',
    textColor: 'text-[#B45309]',
    dotColor: 'bg-[#D97706]',
    icon: FlaskConical,
  },
  selesai: {
    label: 'Selesai',
    textColor: 'text-[#15803D]',
    dotColor: 'bg-[#16A34A]',
    icon: CheckCircle2,
  },
};

function formatDateTimeId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDateShortId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatRelativeId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatDateShortId(iso);
}

function getActivityIcon(category: ActivityCategory) {
  switch (category) {
    case 'validity':
      return { Icon: CheckCircle2, color: 'text-[#0B6E69] bg-[#E3F2F1]' };
    case 'reliability':
      return { Icon: FlaskConical, color: 'text-[#0B6E69] bg-[#E3F2F1]' };
    case 'sample':
      return { Icon: Calculator, color: 'text-[#1D4ED8] bg-[#EFF6FF]' };
    case 'questionnaire':
      return { Icon: ListChecks, color: 'text-[#0F1D28] bg-[#F1F5F9]' };
    case 'status':
      return { Icon: Check, color: 'text-[#15803D] bg-[#ECFDF5]' };
    case 'duplicated':
      return { Icon: Copy, color: 'text-[#5B6B78] bg-[#F1F5F9]' };
    case 'edited':
      return { Icon: Pencil, color: 'text-[#B45309] bg-[#FEF3C7]' };
    case 'created':
    default:
      return { Icon: FolderPlus, color: 'text-[#0B6E69] bg-[#E3F2F1]' };
  }
}

function getDefaultLaunchTarget(project: SurveyProject): ProjectLaunchTarget {
  if (project.status === 'draf') {
    return { type: 'screen', screen: 'hasil-survei' };
  }
  if (project.status === 'uji-instrumen') {
    return { type: 'toolkit', tab: 'cek-validitas' };
  }
  return { type: 'toolkit', tab: 'cek-reliabilitas' };
}

export const RiwayatProyekPage: React.FC<RiwayatProyekPageProps> = ({
  projects,
  activeProjectId,
  onOpenProject,
  onCreateProject,
  onSaveCurrentWorkspaceAsProject,
  onDuplicateProject,
  onUpdateProjectMeta,
  onDeleteProject,
  onAddManualActivity,
  onResetDemoProjects,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectFilterStatus>('semua');
  const [sortBy, setSortBy] = useState<ProjectSortOption>('newest');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    () => activeProjectId ?? projects[0]?.id ?? null
  );
  const [activityFilter, setActivityFilter] = useState<'semua' | 'instrumen' | 'kuesioner'>('semua');

  // Feedback banner
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newStatus, setNewStatus] = useState<ProjectStatus>('draf');
  const [newNotes, setNewNotes] = useState('');

  // Edit / Rename Modal state
  const [editingProject, setEditingProject] = useState<SurveyProject | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<ProjectStatus>('draf');

  // Delete Confirm Modal state
  const [deletingProject, setDeletingProject] = useState<SurveyProject | null>(null);

  // JSON Schema / Inspector Modal state
  const [jsonModalProject, setJsonModalProject] = useState<SurveyProject | null>(null);
  const [jsonModalMode, setJsonModalMode] = useState<'data' | 'schema'>('data');
  const [copiedJson, setCopiedJson] = useState(false);

  // Quick manual note input in Activity Log
  const [noteLogText, setNoteLogText] = useState('');

  useEffect(() => {
    if (!selectedProjectId || !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(activeProjectId ?? projects[0]?.id ?? null);
    }
  }, [projects, activeProjectId, selectedProjectId]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const t = setTimeout(() => setFeedbackMessage(null), 3500);
    return () => clearTimeout(t);
  }, [feedbackMessage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreateOpen(false);
        setEditingProject(null);
        setDeletingProject(null);
        setJsonModalProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const counts = useMemo(() => {
    let draf = 0;
    let uji = 0;
    let selesai = 0;
    for (const p of projects) {
      if (p.status === 'draf') draf += 1;
      else if (p.status === 'uji-instrumen') uji += 1;
      else selesai += 1;
    }
    return { total: projects.length, draf, uji, selesai };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (statusFilter !== 'semua' && p.status !== statusFilter) return false;
      if (!q) return true;
      const variableNames = p.goals
        .flatMap((g) => g.variables.map((v) => v.name))
        .join(' ')
        .toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        variableNames.includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.title.localeCompare(b.title, 'id');
      }
      const timeA = new Date(a.updatedAt).getTime();
      const timeB = new Date(b.updatedAt).getTime();
      return sortBy === 'oldest' ? timeA - timeB : timeB - timeA;
    });

    return list;
  }, [projects, searchQuery, statusFilter, sortBy]);

  const selectedProject = useMemo(
    () =>
      projects.find((p) => p.id === selectedProjectId) ??
      filteredProjects[0] ??
      projects[0] ??
      null,
    [projects, filteredProjects, selectedProjectId]
  );

  const filteredActivities = useMemo(() => {
    if (!selectedProject) return [];
    if (activityFilter === 'semua') return selectedProject.activities;
    if (activityFilter === 'instrumen') {
      return selectedProject.activities.filter((a) =>
        ['sample', 'validity', 'reliability'].includes(a.category)
      );
    }
    return selectedProject.activities.filter((a) =>
      ['created', 'questionnaire', 'edited', 'status', 'duplicated'].includes(a.category)
    );
  }, [selectedProject, activityFilter]);

  const openEditModal = (project: SurveyProject) => {
    setEditingProject(project);
    setEditTitle(project.title);
    setEditNotes(project.notes);
    setEditStatus(project.status);
  };

  const handleConfirmCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = onCreateProject({
      title: newTitle,
      topic: newTopic || newTitle,
      objective:
        newObjective ||
        `Mengukur variabel penelitian terkait ${newTopic.trim() || newTitle.trim()}`,
      status: newStatus,
      notes: newNotes,
    });
    setSelectedProjectId(created.id);
    setIsCreateOpen(false);
    setNewTitle('');
    setNewTopic('');
    setNewObjective('');
    setNewStatus('draf');
    setNewNotes('');
    setFeedbackMessage(`Proyek "${created.title}" berhasil dibuat.`);
  };

  const handleConfirmEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editTitle.trim()) return;
    onUpdateProjectMeta(editingProject.id, {
      title: editTitle.trim(),
      notes: editNotes.trim(),
      status: editStatus,
    });
    setFeedbackMessage(`Perubahan pada "${editTitle.trim()}" telah disimpan ke log aktivitas.`);
    setEditingProject(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingProject) return;
    const deletedTitle = deletingProject.title;
    onDeleteProject(deletingProject.id);
    setDeletingProject(null);
    setFeedbackMessage(`Proyek "${deletedTitle}" telah dihapus.`);
  };

  const handleDuplicate = (project: SurveyProject) => {
    const copy = onDuplicateProject(project.id);
    if (copy) {
      setSelectedProjectId(copy.id);
      setFeedbackMessage(`Salinan "${copy.title}" berhasil dibuat.`);
    }
  };

  const handleCopyJson = (obj: unknown) => {
    const serialized = JSON.stringify(obj, null, 2);
    navigator.clipboard.writeText(serialized);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleDownloadJson = (project: SurveyProject) => {
    const serialized = JSON.stringify(project, null, 2);
    const blob = new Blob([serialized], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmitManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !noteLogText.trim()) return;
    onAddManualActivity(
      selectedProject.id,
      'Catatan progres ditambahkan',
      noteLogText.trim()
    );
    setNoteLogText('');
    setFeedbackMessage('Catatan aktivitas baru tercatat pada riwayat proyek.');
  };

  return (
    <motion.article
      key="riwayat-proyek"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.001 : 0.18 }}
      className="w-full"
    >
      <div className="w-full max-w-[1240px] mx-auto pb-10 space-y-6">
        {/* Breadcrumb */}
        <nav
          aria-label="Navigasi Jejak"
          className="flex items-center gap-1.5 text-xs md:text-sm text-[#5B6B78] font-medium"
        >
          <span>Toolkit</span>
          <span className="material-symbols-outlined text-[16px] text-[#5B6B78]/70">
            chevron_right
          </span>
          <span className="text-[#0B6E69] font-bold">Riwayat proyek</span>
        </nav>

        {/* Page Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DDE3E8] pb-6">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-[32px] font-extrabold text-[#12202B] tracking-tight leading-tight">
              Riwayat Proyek &amp; Log Aktivitas
            </h1>
            <p className="text-sm sm:text-[15px] text-[#5B6B78] leading-relaxed">
              Kelola seluruh proyek riset surveimu, pantau status penyusunan variabel hingga uji validitas &amp; reliabilitas, dan telusuri catatan perubahan setiap instrumen.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSaveCurrentWorkspaceAsProject}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-[#E3F2F1]/60 border border-[#DDE3E8] hover:border-[#0B6E69]/40 text-[#0B6E69] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Simpan Sesi Aktif</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Buat Proyek Baru</span>
            </button>
          </div>
        </header>

        {/* Feedback Toast / Inline Alert */}
        {feedbackMessage && (
          <div
            role="status"
            aria-live="polite"
            className="bg-[#E3F2F1] border border-[#0B6E69]/25 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#005450] font-medium"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B6E69]" aria-hidden="true" />
              <span>{feedbackMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              aria-label="Tutup pemberitahuan"
              className="p-1 rounded-md hover:bg-[#0B6E69]/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4-Column Summary KPI Strip */}
        <section aria-label="Ringkasan Status Proyek" className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-4 sm:p-5 flex flex-col justify-between h-full">
            <span className="text-xs font-semibold text-[#5B6B78]">Total Proyek</span>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#12202B] tabular-nums">
                {counts.total}
              </span>
              <span className="text-xs text-[#5B6B78]">tersimpan lokal</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-4 sm:p-5 flex flex-col justify-between h-full">
            <span className="text-xs font-semibold text-[#5B6B78]">Tahap Draf</span>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#12202B] tabular-nums">
                {counts.draf}
              </span>
              <span className="text-xs text-[#5B6B78]">susun variabel</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-4 sm:p-5 flex flex-col justify-between h-full">
            <span className="text-xs font-semibold text-[#B45309]">Uji Instrumen</span>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#B45309] tabular-nums">
                {counts.uji}
              </span>
              <span className="text-xs text-[#5B6B78]">validitas &amp; alpha</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-4 sm:p-5 flex flex-col justify-between h-full">
            <span className="text-xs font-semibold text-[#15803D]">Siap / Selesai</span>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#15803D] tabular-nums">
                {counts.selesai}
              </span>
              <span className="text-xs text-[#5B6B78]">siap sebar data</span>
            </div>
          </div>
        </section>

        {/* Search, Filter Status & Sort Controls */}
        <section
          aria-label="Filter dan Pencarian Proyek"
          className="bg-white rounded-2xl border border-[#DDE3E8] p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5"
        >
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 text-[#5B6B78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul proyek, topik, variabel, atau catatan..."
              aria-label="Cari proyek"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] placeholder:text-[#5B6B78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan kata kunci"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#5B6B78] hover:text-[#12202B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Status Filter */}
            <div
              role="group"
              aria-label="Filter berdasarkan status progres"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8]"
            >
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'draf', label: 'Draf' },
                  { id: 'uji-instrumen', label: 'Uji Instrumen' },
                  { id: 'selesai', label: 'Selesai' },
                ] as { id: ProjectFilterStatus; label: string }[]
              ).map((opt) => {
                const active = statusFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#0B6E69] shadow-xs font-bold'
                        : 'text-[#5B6B78] hover:text-[#12202B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2">
              <label htmlFor="sort-projects" className="text-xs font-semibold text-[#5B6B78] whitespace-nowrap">
                Urutkan:
              </label>
              <select
                id="sort-projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                className="h-10 px-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-xs sm:text-sm font-semibold text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69] cursor-pointer"
              >
                <option value="newest">Terbaru diperbarui</option>
                <option value="oldest">Terlama diperbarui</option>
                <option value="name-asc">Nama A–Z</option>
              </select>
            </div>
          </div>
        </section>

        {/* Main Workspace: Project Cards List + Activity Log Inspector */}
        {projects.length === 0 ? (
          /* Completely empty state */
          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center mx-auto">
              <History className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-[#12202B]">Belum ada proyek tersimpan</h2>
              <p className="text-sm text-[#5B6B78] leading-relaxed">
                Buat proyek riset baru atau muat ulang proyek contoh agar kamu bisa langsung mencoba alur penyusunan kuesioner, sampel, dan uji validitas.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Buat Proyek Pertama</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemoProjects();
                  setFeedbackMessage('4 contoh proyek riset berhasil dimuat ulang.');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] border border-[#DDE3E8] text-[#12202B] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Muat Contoh Proyek</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Project Cards */}
            <div className="xl:col-span-7 space-y-4">
              {filteredProjects.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDE3E8] p-8 text-center space-y-3">
                  <p className="text-base font-bold text-[#12202B]">
                    Tidak ada proyek yang cocok dengan filter saat ini
                  </p>
                  <p className="text-sm text-[#5B6B78]">
                    Coba ubah kata kunci pencarian atau pilih filter status "Semua".
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('semua');
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E3F2F1] text-[#0B6E69] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Filter</span>
                  </button>
                </div>
              ) : (
                filteredProjects.map((project) => {
                  const isActiveWorkspace = project.id === activeProjectId;
                  const isSelected = selectedProject?.id === project.id;
                  const statusMeta = STATUS_META[project.status];
                  const StatusIcon = statusMeta.icon;
                  const varNames = project.goals
                    .flatMap((g) => g.variables.map((v) => v.name.trim()))
                    .filter(Boolean);

                  return (
                    <article
                      key={project.id}
                      onClick={() => setSelectedProjectId(project.id)}
                      className={`bg-white rounded-2xl border p-5 sm:p-6 transition-colors cursor-pointer space-y-4 ${
                        isSelected
                          ? 'border-[#0B6E69] ring-1 ring-[#0B6E69]/30'
                          : 'border-[#DDE3E8] hover:border-[#0B6E69]/50'
                      }`}
                    >
                      {/* Top Row: Title + Unboxed Status Text */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          {isActiveWorkspace && (
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B6E69]">
                              Proyek aktif di workspace
                            </div>
                          )}
                          <h2 className="text-base sm:text-lg font-bold text-[#12202B] leading-snug">
                            {project.title}
                          </h2>
                        </div>

                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 whitespace-nowrap ${statusMeta.textColor}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{statusMeta.label}</span>
                        </div>
                      </div>

                      {/* Topic & Short Variable Summary */}
                      <div className="space-y-1.5">
                        <p className="text-sm text-[#12202B] leading-relaxed line-clamp-2">
                          <span className="font-semibold text-[#5B6B78]">Topik: </span>
                          {project.topic}
                        </p>
                        {varNames.length > 0 && (
                          <p className="text-xs text-[#5B6B78] leading-relaxed truncate">
                            <span className="font-semibold">Variabel: </span>
                            {varNames.join(' · ')}
                          </p>
                        )}
                        {project.notes && (
                          <p className="text-xs text-[#5B6B78] italic leading-relaxed line-clamp-2">
                            “{project.notes}”
                          </p>
                        )}
                      </div>

                      {/* Unboxed Timestamp Metadata Row (Zero-Pill Rule) */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B6B78] tabular-nums">
                        <span>Dibuat {formatDateShortId(project.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Diperbarui {formatRelativeId(project.updatedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.activities.length} catatan log</span>
                      </div>

                      {/* Achievement Summary Strip (Hairline divider, tabular-nums, no nested cards) */}
                      <div className="pt-3.5 border-t border-[#DDE3E8] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                        <div>
                          <span className="block text-[#5B6B78] font-medium mb-0.5">
                            Struktur Kuesioner
                          </span>
                          <span className="font-bold text-[#12202B]">
                            {project.summary.variableCount} variabel · {project.summary.questionCount} butir
                          </span>
                        </div>

                        <div>
                          <span className="block text-[#5B6B78] font-medium mb-0.5">
                            Target Sampel
                          </span>
                          <span className="font-bold text-[#12202B]">
                            {project.summary.sampleSizeN !== null
                              ? `n = ${project.summary.sampleSizeN.toLocaleString('id-ID')} responden`
                              : 'Belum dihitung'}
                          </span>
                        </div>

                        <div>
                          <span className="block text-[#5B6B78] font-medium mb-0.5">
                            Validitas &amp; Reliabilitas
                          </span>
                          {project.summary.validityTested ? (
                            <span className="font-bold text-[#0B6E69]">
                              Valid {project.summary.validItemCount}/{project.summary.totalItemCount} ·{' '}
                              {project.summary.reliabilityValue !== null
                                ? `${project.summary.reliabilityValue.toFixed(3).replace('.', ',')}`
                                : '—'}
                            </span>
                          ) : (
                            <span className="font-semibold text-[#5B6B78]">Belum diuji coba</span>
                          )}
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div
                        className="pt-3 border-t border-[#DDE3E8] flex flex-wrap items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onOpenProject(project, getDefaultLaunchTarget(project))
                          }
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{isActiveWorkspace ? 'Lanjutkan Proyek' : 'Buka / Lanjutkan'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(project)}
                            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-[#12202B] hover:text-[#0B6E69] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Duplikat</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-[#12202B] hover:text-[#0B6E69] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ubah Nama / Catatan</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingProject(project)}
                            aria-label={`Hapus proyek ${project.title}`}
                            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#FEE2E2] text-[#5B6B78] hover:text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}

              {/* Bottom Reset Demo Action */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6B78]">
                <span>
                  Menampilkan {filteredProjects.length} dari {projects.length} proyek tersimpan.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoProjects();
                    setFeedbackMessage('Data contoh proyek riset telah dipulihkan.');
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#5B6B78] hover:text-[#0B6E69] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pulihkan 4 contoh proyek awal</span>
                </button>
              </div>
            </div>

            {/* Right Column: Selected Project Detail & Activity Log */}
            <aside
              aria-label="Detail Proyek dan Riwayat Aktivitas"
              className="xl:col-span-5 xl:sticky xl:top-24 bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-5"
            >
              {selectedProject ? (
                <>
                  {/* Detail Header */}
                  <div className="space-y-2 pb-4 border-b border-[#DDE3E8]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <span className="text-xs font-bold text-[#0B6E69] block">
                          Detail &amp; Riwayat Perubahan
                        </span>
                        <h2 className="text-lg font-bold text-[#12202B] leading-snug">
                          {selectedProject.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setJsonModalMode('data');
                          setJsonModalProject(selectedProject);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-[#12202B] hover:text-[#0B6E69] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Lihat struktur JSON proyek & log aktivitas"
                      >
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Struktur JSON</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B6B78] tabular-nums">
                      <span>Status: {STATUS_META[selectedProject.status].label}</span>
                      <span aria-hidden="true">·</span>
                      <span>Terakhir ubah {formatDateTimeId(selectedProject.updatedAt)}</span>
                    </div>
                  </div>

                  {/* Quick Jump to Workspace Stages */}
                  <div className="space-y-2">
                    <span className="block text-xs font-bold text-[#5B6B78]">
                      Buka Tahap Spesifik Proyek Ini
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProject(selectedProject, {
                            type: 'screen',
                            screen: 'hasil-survei',
                          })
                        }
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-left text-xs font-semibold text-[#12202B] hover:text-[#0B6E69] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span>1. Variabel &amp; Draf Kuesioner ({selectedProject.summary.variableCount} var)</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProject(selectedProject, {
                            type: 'toolkit',
                            tab: 'kalkulator-sampel',
                          })
                        }
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-left text-xs font-semibold text-[#12202B] hover:text-[#0B6E69] flex items-center justify-between gap-2 transition-colors cursor-pointer tabular-nums"
                      >
                        <span>
                          2. Kalkulator Sampel (
                          {selectedProject.summary.sampleSizeN
                            ? `n = ${selectedProject.summary.sampleSizeN}`
                            : 'belum'}
                          )
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProject(selectedProject, {
                            type: 'toolkit',
                            tab: 'cek-validitas',
                          })
                        }
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-left text-xs font-semibold text-[#12202B] hover:text-[#0B6E69] flex items-center justify-between gap-2 transition-colors cursor-pointer tabular-nums"
                      >
                        <span>
                          3. Uji Validitas &amp; Reliabilitas (
                          {selectedProject.summary.validityTested
                            ? `${selectedProject.summary.validItemCount}/${selectedProject.summary.totalItemCount} valid`
                            : 'belum'}
                          )
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>

                  {/* Activity Log Header & Filter */}
                  <div className="pt-4 border-t border-[#DDE3E8] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <History className="w-4 h-4 text-[#0B6E69]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-[#12202B]">
                          Riwayat Aktivitas ({selectedProject.activities.length})
                        </h3>
                      </div>

                      <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F4F6F8] border border-[#DDE3E8]">
                        {(
                          [
                            { id: 'semua', label: 'Semua' },
                            { id: 'kuesioner', label: 'Proyek' },
                            { id: 'instrumen', label: 'Uji & Sampel' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActivityFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              activityFilter === tab.id
                                ? 'bg-white text-[#0B6E69] shadow-xs font-bold'
                                : 'text-[#5B6B78] hover:text-[#12202B]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Note Log Input */}
                    <form onSubmit={handleSubmitManualLog} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={noteLogText}
                        onChange={(e) => setNoteLogText(e.target.value)}
                        placeholder="Catat revisi/progress baru (mis. Revisi butir P3)..."
                        aria-label="Catat aktivitas baru pada proyek"
                        className="flex-1 h-10 px-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-xs text-[#12202B] placeholder:text-[#5B6B78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                      />
                      <button
                        type="submit"
                        disabled={!noteLogText.trim()}
                        className="h-10 px-3.5 rounded-xl bg-[#0B6E69] hover:bg-[#005450] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Catat
                      </button>
                    </form>

                    {/* Timeline Entries */}
                    <div className="max-h-[420px] overflow-y-auto pr-1 space-y-3 pt-1">
                      {filteredActivities.length === 0 ? (
                        <p className="text-xs text-[#5B6B78] py-4 text-center">
                          Belum ada aktivitas pada kategori ini.
                        </p>
                      ) : (
                        filteredActivities.map((act, idx) => {
                          const { Icon, color } = getActivityIcon(act.category);
                          const isLast = idx === filteredActivities.length - 1;
                          return (
                            <div key={act.id} className="relative flex items-start gap-3">
                              {!isLast && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-[14px] top-8 bottom-[-12px] w-px bg-[#DDE3E8]"
                                />
                              )}
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${color}`}
                              >
                                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                              </div>
                              <div className="min-w-0 flex-1 pb-2 space-y-0.5">
                                <div className="flex flex-wrap items-baseline justify-between gap-1">
                                  <span className="text-xs font-bold text-[#12202B]">
                                    {act.title}
                                  </span>
                                  <span className="text-[11px] text-[#5B6B78] tabular-nums whitespace-nowrap">
                                    {formatRelativeId(act.timestamp)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#5B6B78] leading-relaxed">
                                  {act.description}
                                </p>
                                <div className="flex items-center gap-1.5 text-[11px] text-[#5B6B78]/90 tabular-nums pt-0.5">
                                  <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>{formatDateTimeId(act.timestamp)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{act.actor}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-sm text-[#5B6B78] py-8 text-center">
                  Pilih proyek di sebelah kiri untuk melihat detail dan log aktivitasnya.
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* Modal 1: Create New Project */}
      {isCreateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-create-title"
          className="fixed inset-0 z-50 bg-[#0F1D28]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="w-full max-w-[520px] bg-white rounded-2xl border border-[#DDE3E8] shadow-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="modal-create-title" className="text-lg font-bold text-[#12202B]">
                Buat Proyek Survei Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreate} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-proj-title" className="block text-xs font-bold text-[#12202B]">
                  Judul Proyek
                </label>
                <input
                  id="new-proj-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Skripsi Pengaruh Kualitas Layanan terhadap Loyalitas"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-proj-topic" className="block text-xs font-bold text-[#12202B]">
                  Topik Penelitian
                </label>
                <input
                  id="new-proj-topic"
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Contoh: Persepsi mahasiswa terhadap aplikasi akademik kampus"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-proj-obj" className="block text-xs font-bold text-[#12202B]">
                  Tujuan Awal Penelitian
                </label>
                <input
                  id="new-proj-obj"
                  type="text"
                  value={newObjective}
                  onChange={(e) => setNewObjective(e.target.value)}
                  placeholder="Contoh: Mengetahui hubungan kemudahan penggunaan dengan kepuasan"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="new-proj-status" className="block text-xs font-bold text-[#12202B]">
                    Status Awal
                  </label>
                  <select
                    id="new-proj-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as ProjectStatus)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                  >
                    <option value="draf">Draf</option>
                    <option value="uji-instrumen">Uji Instrumen</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-proj-notes" className="block text-xs font-bold text-[#12202B]">
                  Catatan Singkat (Opsional)
                </label>
                <textarea
                  id="new-proj-notes"
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Catatan target responden, jadwal bimbingan, atau revisi..."
                  className="w-full p-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DDE3E8] text-sm font-semibold text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-sm font-bold cursor-pointer"
                >
                  Simpan Proyek
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit / Rename / Update Notes & Status */}
      {editingProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-title"
          className="fixed inset-0 z-50 bg-[#0F1D28]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditingProject(null)}
        >
          <div
            className="w-full max-w-[500px] bg-white rounded-2xl border border-[#DDE3E8] shadow-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="modal-edit-title" className="text-lg font-bold text-[#12202B]">
                Ubah Nama, Status &amp; Catatan
              </h2>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="edit-proj-title" className="block text-xs font-bold text-[#12202B]">
                  Nama Proyek
                </label>
                <input
                  id="edit-proj-title"
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-proj-status" className="block text-xs font-bold text-[#12202B]">
                  Status Progres
                </label>
                <select
                  id="edit-proj-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                >
                  <option value="draf">Draf</option>
                  <option value="uji-instrumen">Uji Instrumen</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-proj-notes" className="block text-xs font-bold text-[#12202B]">
                  Catatan Peneliti
                </label>
                <textarea
                  id="edit-proj-notes"
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Tambahkan catatan revisi, target jadwal, atau pengingat..."
                  className="w-full p-3 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8] text-sm text-[#12202B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DDE3E8] text-sm font-semibold text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-sm font-bold cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Delete Confirmation */}
      {deletingProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-delete-title"
          className="fixed inset-0 z-50 bg-[#0F1D28]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDeletingProject(null)}
        >
          <div
            className="w-full max-w-[440px] bg-white rounded-2xl border border-[#DDE3E8] shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 id="modal-delete-title" className="text-lg font-bold text-[#12202B]">
                Hapus proyek ini?
              </h2>
              <p className="text-sm text-[#5B6B78] leading-relaxed">
                Proyek <strong className="text-[#12202B]">{deletingProject.title}</strong> beserta{' '}
                {deletingProject.activities.length} catatan log aktivitasnya akan dihapus dari riwayat tersimpan.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DDE3E8] text-sm font-semibold text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-bold cursor-pointer"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: JSON Schema & Project Data Viewer */}
      {jsonModalProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-json-title"
          className="fixed inset-0 z-50 bg-[#0F1D28]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setJsonModalProject(null)}
        >
          <div
            className="w-full max-w-[720px] bg-white rounded-2xl border border-[#DDE3E8] shadow-xl p-6 space-y-4 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="modal-json-title" className="text-lg font-bold text-[#12202B]">
                  Struktur Data &amp; JSON Proyek
                </h2>
                <p className="text-xs text-[#5B6B78]">
                  Inspeksi atau ekspor format penyimpanan JSON untuk proyek dan riwayat aktivitas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJsonModalProject(null)}
                aria-label="Tutup modal JSON"
                className="p-1.5 rounded-lg text-[#5B6B78] hover:bg-[#F4F6F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-[#F4F6F8] border border-[#DDE3E8]">
                <button
                  type="button"
                  onClick={() => setJsonModalMode('data')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    jsonModalMode === 'data'
                      ? 'bg-white text-[#0B6E69] font-bold shadow-xs'
                      : 'text-[#5B6B78]'
                  }`}
                >
                  Data Proyek Ini
                </button>
                <button
                  type="button"
                  onClick={() => setJsonModalMode('schema')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    jsonModalMode === 'schema'
                      ? 'bg-white text-[#0B6E69] font-bold shadow-xs'
                      : 'text-[#5B6B78]'
                  }`}
                >
                  Rancangan JSON Schema
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyJson(
                      jsonModalMode === 'data' ? jsonModalProject : PROJECT_JSON_SCHEMA_SPEC
                    )
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-xs font-semibold text-[#12202B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedJson ? 'Tersalin!' : 'Salin JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadJson(jsonModalProject)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh .json</span>
                </button>
              </div>
            </div>

            <pre className="flex-1 overflow-auto rounded-xl bg-[#0F1D28] text-[#E2E8F0] p-4 text-xs font-mono leading-relaxed">
              {JSON.stringify(
                jsonModalMode === 'data' ? jsonModalProject : PROJECT_JSON_SCHEMA_SPEC,
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}
    </motion.article>
  );
};
