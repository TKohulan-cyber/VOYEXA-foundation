import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeChecklistProgress,
  MAX_PRE_DEPARTURE_TITLE_LENGTH,
} from '../lib/preDepartureChecklist';
import { PreDepartureTask, Trip } from '../types/voyexa';

interface PreDepartureProgressRingProps {
  tasks: PreDepartureTask[];
  onClick?: () => void;
  size?: 'compact' | 'large';
}

/**
 * Glassmorphic Royal SVG Progress Ring for Pre-Departure Checklist readiness.
 * Displays exact JetBrains Mono tabular-nums completion count ("3/6 Tasks Completed").
 */
export const PreDepartureProgressRing: React.FC<PreDepartureProgressRingProps> = ({
  tasks,
  onClick,
  size = 'compact',
}) => {
  const progress = useMemo(() => computeChecklistProgress(tasks), [tasks]);
  const svgSize = size === 'large' ? 76 : 56;
  const strokeWidth = size === 'large' ? 6 : 5;
  const radius = (svgSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress.percent / 100) * circumference;

  const content = (
    <div className="flex items-center gap-3.5">
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: svgSize, height: svgSize }}>
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-[#1E3A63]"
          />
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke={progress.percent === 100 ? '#10B981' : '#00D4FF'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-300 ease-out motion-reduce:transition-none"
          />
        </svg>
        <span
          className={`absolute font-mono text-xs font-extrabold tabular-nums transition-colors duration-300 ${
            progress.percent === 100
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
          }`}
        >
          {progress.percent}%
        </span>
      </div>

      <div className="min-w-0 text-left">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
          Pre-Departure Readiness
        </p>
        <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
          {progress.label}
        </p>
        {onClick && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tap to review checklist
          </p>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Open Pre-Departure Checklist (${progress.label})`}
        className="voyexa-tap flex min-h-[44px] w-full touch-manipulation items-center justify-between gap-4 rounded-2xl border border-[#00D4FF]/30 bg-white/75 px-4 py-3 backdrop-blur-md transition-all hover:border-[#00D4FF]/60 hover:bg-white/95 active:scale-95 dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/80 dark:hover:bg-[#143058]/90 sm:w-auto"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex items-center rounded-2xl border border-[#00D4FF]/30 bg-white/75 px-4 py-3 backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/80">
      {content}
    </div>
  );
};

interface PreDepartureChecklistPanelProps {
  trip: Trip;
  tasks: PreDepartureTask[];
  isCloudSignedIn: boolean;
  onToggleTask: (taskId: string) => void;
  onAddTask: (tripId: string, title: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSeedDefaultTasks: (tripId: string) => void;
  onClearTasks?: (tripId: string) => void;
  onResetTasks?: (tripId: string) => void;
}

type ChecklistConfirmAction = 'clear' | 'reset';

export const PreDepartureChecklistPanel: React.FC<PreDepartureChecklistPanelProps> = ({
  trip,
  tasks,
  isCloudSignedIn,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onSeedDefaultTasks,
  onClearTasks,
  onResetTasks,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [recentlyCheckedIds, setRecentlyCheckedIds] = useState<Record<string, boolean>>({});
  const [pendingConfirmAction, setPendingConfirmAction] =
    useState<ChecklistConfirmAction | null>(null);
  const animationTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = animationTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (!pendingConfirmAction) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPendingConfirmAction(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingConfirmAction]);

  const tripTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.tripId === trip.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)),
    [tasks, trip.id]
  );

  const completedCount = useMemo(
    () => tripTasks.filter((t) => t.completed).length,
    [tripTasks]
  );

  const customTaskCount = useMemo(
    () => tripTasks.filter((t) => !t.isDefault).length,
    [tripTasks]
  );

  const handleToggleWithAnimation = (task: PreDepartureTask) => {
    const becomingCompleted = !task.completed;
    onToggleTask(task.id);

    if (animationTimersRef.current[task.id]) {
      window.clearTimeout(animationTimersRef.current[task.id]);
      delete animationTimersRef.current[task.id];
    }

    if (becomingCompleted) {
      setRecentlyCheckedIds((prev) => ({ ...prev, [task.id]: true }));
      animationTimersRef.current[task.id] = window.setTimeout(() => {
        setRecentlyCheckedIds((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
        delete animationTimersRef.current[task.id];
      }, 460);
    } else {
      setRecentlyCheckedIds((prev) => {
        if (!prev[task.id]) return prev;
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trip.id, trimmed);
    setNewTaskTitle('');
  };

  const handleConfirmChecklistAction = () => {
    if (!pendingConfirmAction) return;
    if (pendingConfirmAction === 'clear') {
      if (onClearTasks) {
        onClearTasks(trip.id);
      } else {
        tripTasks.forEach((task) => onDeleteTask(task.id));
      }
    } else if (pendingConfirmAction === 'reset') {
      if (onResetTasks) {
        onResetTasks(trip.id);
      } else {
        tripTasks.forEach((task) => onDeleteTask(task.id));
        onSeedDefaultTasks(trip.id);
      }
    }
    setPendingConfirmAction(null);
  };

  return (
    <section aria-label="Smart Pre-Departure Checklist" className="space-y-5">
      {/* Header & Progress Ring */}
      <div className="voyexa-royal-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            Smart Pre-Departure Checklist · {isCloudSignedIn ? 'Offline + Cloud Synced' : 'Saved Offline (IndexedDB)'}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Departure Readiness for {trip.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Track essential passport, insurance, offline maps, banking, and encrypted Vault steps before departure on{' '}
            <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {trip.departureDate}
            </span>
            .
          </p>
        </div>

        <PreDepartureProgressRing tasks={tripTasks} size="large" />
      </div>

      {/* Add Custom Task Form */}
      <form
        onSubmit={handleSubmit}
        className="voyexa-royal-card flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center"
      >
        <label htmlFor="pre-departure-task-input" className="sr-only">
          Add custom pre-departure task
        </label>
        <input
          id="pre-departure-task-input"
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          maxLength={MAX_PRE_DEPARTURE_TITLE_LENGTH}
          placeholder="Add a custom pre-departure task (e.g., Reserve JR Pass, Charge power bank)..."
          className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-[#0B1F3B] placeholder:text-slate-400 focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!newTaskTitle.trim()}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
        >
          <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
          Add Task
        </button>
      </form>

      {/* Task List */}
      <div className="voyexa-royal-card overflow-hidden rounded-2xl">
        {tripTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/55 sm:px-5">
            <p className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
              {tripTasks.length} {tripTasks.length === 1 ? 'item' : 'items'} · {completedCount}{' '}
              completed
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirmAction('reset')}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF]/60 hover:bg-[#00D4FF]/10 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50 dark:hover:bg-[#143058]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Reset Checklist
              </button>
              <button
                type="button"
                onClick={() => setPendingConfirmAction('clear')}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2 text-xs font-semibold text-red-700 transition-all hover:border-red-300 hover:bg-red-100 active:scale-95 dark:border-red-500/35 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/55"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>
        )}

        {tripTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
              <CheckSquare className="h-6 w-6" />
            </div>
            <h4 className="mt-4 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              No pre-departure tasks yet
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Add your own custom reminders above, or load the 6 essential VOYEXA pre-departure checks in one tap.
            </p>
            <button
              type="button"
              onClick={() => onSeedDefaultTasks(trip.id)}
              className="voyexa-tap mt-5 inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:text-[#00D4FF]"
            >
              <RotateCcw className="h-4 w-4" />
              Restore 6 Essential Tasks
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-[#1E3A63]">
            {tripTasks.map((task) => {
              const isJustChecked = Boolean(recentlyCheckedIds[task.id]);
              return (
                <li
                  key={task.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-300 ease-out motion-reduce:transition-none sm:px-5 ${
                    task.completed
                      ? 'bg-[#00D4FF]/[0.06] hover:bg-[#00D4FF]/[0.1] dark:bg-[#00D4FF]/[0.08] dark:hover:bg-[#00D4FF]/[0.12]'
                      : 'hover:bg-slate-50/70 dark:hover:bg-[#143058]/40'
                  } ${isJustChecked ? 'voyexa-checklist-row-checked' : ''}`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    onClick={() => handleToggleWithAnimation(task)}
                    className="voyexa-tap flex min-h-[44px] flex-1 touch-manipulation items-center gap-3.5 text-left transition-transform active:scale-95"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all duration-300 ease-out motion-reduce:transition-none ${
                        task.completed
                          ? 'voyexa-checklist-box-checked scale-100 border-emerald-500 bg-[#0B1F3B] text-[#00D4FF] shadow-xs dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'scale-95 border-slate-300 bg-white text-transparent hover:border-[#0284C7] dark:border-[#2C5085] dark:bg-[#0B1F3B] dark:hover:border-[#00D4FF]'
                      }`}
                    >
                      <Check
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 stroke-[3] transition-all duration-300 ease-out motion-reduce:transition-none ${
                          task.completed
                            ? 'voyexa-check-stroke scale-100 opacity-100'
                            : 'scale-50 opacity-0'
                        }`}
                      />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug transition-colors duration-300 ease-out ${
                          task.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {task.isDefault ? 'Essential check' : 'Custom task'} ·{' '}
                        <span
                          className={`font-medium transition-colors duration-300 ease-out ${
                            task.completed
                              ? 'text-emerald-600 dark:text-[#00D4FF]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {task.completed ? 'Completed' : 'Pending'}
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task: ${task.title}`}
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 active:scale-95 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Confirmation Dialog before Clearing or Resetting Checklist Items */}
      {pendingConfirmAction && (
        <div
          className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="pre-departure-confirm-title"
          aria-describedby="pre-departure-confirm-desc"
          onClick={() => setPendingConfirmAction(null)}
        >
          <div
            className="voyexa-modal-panel relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 text-[#0B1F3B] shadow-2xl dark:border-[#00D4FF]/25 dark:bg-[#0E2444] dark:text-[#F5F7FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    pendingConfirmAction === 'clear'
                      ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                    PRE-DEPARTURE CHECKLIST
                  </p>
                  <h4
                    id="pre-departure-confirm-title"
                    className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    {pendingConfirmAction === 'clear'
                      ? 'Clear All Checklist Items?'
                      : 'Reset Pre-Departure Checklist?'}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPendingConfirmAction(null)}
                aria-label="Close confirmation dialog"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p
              id="pre-departure-confirm-desc"
              className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
            >
              {pendingConfirmAction === 'clear' ? (
                <>
                  This will remove all{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                    {tripTasks.length}
                  </span>{' '}
                  pre-departure checklist {tripTasks.length === 1 ? 'item' : 'items'}
                  {completedCount > 0 ? (
                    <>
                      {' '}
                      (including{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                        {completedCount}
                      </span>{' '}
                      completed)
                    </>
                  ) : null}{' '}
                  for <span className="font-semibold text-[#0B1F3B] dark:text-white">{trip.name}</span>. You
                  can restore the 6 default tasks anytime, but custom items will be deleted.
                </>
              ) : (
                <>
                  This will reset your checklist for{' '}
                  <span className="font-semibold text-[#0B1F3B] dark:text-white">{trip.name}</span> back to
                  the 6 default unchecked essential tasks
                  {completedCount > 0 || customTaskCount > 0 ? (
                    <>
                      , clearing{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                        {completedCount}
                      </span>{' '}
                      completed {completedCount === 1 ? 'check' : 'checks'}
                      {customTaskCount > 0 ? (
                        <>
                          {' '}
                          and removing{' '}
                          <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                            {customTaskCount}
                          </span>{' '}
                          custom {customTaskCount === 1 ? 'task' : 'tasks'}
                        </>
                      ) : null}
                    </>
                  ) : null}
                  .
                </>
              )}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingConfirmAction(null)}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#143058]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmChecklistAction}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-all active:scale-95 ${
                  pendingConfirmAction === 'clear'
                    ? 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400'
                    : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]'
                }`}
              >
                {pendingConfirmAction === 'clear' ? (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Clear All Items
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Reset Checklist
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

