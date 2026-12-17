import { PreDepartureTask } from '../types/voyexa';

export const DEFAULT_PRE_DEPARTURE_TASK_TITLES: readonly string[] = [
  'Check passport validity (6+ months)',
  'Buy travel insurance',
  'Download offline maps',
  'Book airport transfer',
  'Notify bank of travel dates',
  'Print/save travel documents to Vault',
] as const;

export const MAX_PRE_DEPARTURE_TITLE_LENGTH = 140;

function sanitizeTaskIdSegment(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 64);
  return clean.length > 0 ? clean : 'trip';
}

/**
 * Seeds the 6 standard VOYEXA Pre-Departure Checklist tasks for a trip.
 * 100% offline ($0.00) with Firestore-safe document IDs (`^[a-zA-Z0-9._-]+$`).
 */
export function createDefaultPreDepartureTasks(
  tripId: string,
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): PreDepartureTask[] {
  const safeTrip = sanitizeTaskIdSegment(tripId);
  return DEFAULT_PRE_DEPARTURE_TASK_TITLES.map((title, idx) => ({
    id: `pdc-${safeTrip}-${idx + 1}`,
    tripId,
    ...(ownerId ? { ownerId } : {}),
    title,
    completed: false,
    isDefault: true,
    sortOrder: idx,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

/**
 * Creates a validated custom pre-departure task clamped to Firestore schema limits (<=140 chars).
 */
export function createCustomPreDepartureTask(
  tripId: string,
  rawTitle: string,
  existingTasksForTrip: PreDepartureTask[],
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): PreDepartureTask | null {
  const title = rawTitle.trim().slice(0, MAX_PRE_DEPARTURE_TITLE_LENGTH);
  if (!title) return null;

  const maxSort = existingTasksForTrip.reduce(
    (max, task) => (task.sortOrder > max ? task.sortOrder : max),
    -1
  );
  const safeTrip = sanitizeTaskIdSegment(tripId).slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 7);

  return {
    id: `pdc-${safeTrip}-${Date.now()}-${suffix}`,
    tripId,
    ...(ownerId ? { ownerId } : {}),
    title,
    completed: false,
    isDefault: false,
    sortOrder: Math.min(500, maxSort + 1),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface ChecklistProgressSummary {
  completed: number;
  total: number;
  percent: number;
  label: string;
}

export function computeChecklistProgress(
  tasks: Pick<PreDepartureTask, 'completed'>[]
): ChecklistProgressSummary {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return {
    completed,
    total,
    percent,
    label: `${completed}/${total} Tasks Completed`,
  };
}

/**
 * Removes all pre-departure tasks belonging to a specific trip while preserving
 * tasks for all other trips.
 */
export function clearPreDepartureTasksForTrip(
  allTasks: PreDepartureTask[],
  tripId: string
): {
  nextTasks: PreDepartureTask[];
  removedTaskIds: string[];
} {
  const removedTaskIds: string[] = [];
  const nextTasks: PreDepartureTask[] = [];
  for (const task of allTasks) {
    if (task.tripId === tripId) {
      removedTaskIds.push(task.id);
    } else {
      nextTasks.push(task);
    }
  }
  return { nextTasks, removedTaskIds };
}

/**
 * Resets a trip's pre-departure checklist back to the 6 default unchecked VOYEXA
 * tasks, removing any custom tasks for that trip while preserving other trips.
 */
export function resetPreDepartureTasksForTrip(
  allTasks: PreDepartureTask[],
  tripId: string,
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): {
  nextTasks: PreDepartureTask[];
  removedTaskIds: string[];
  seededTasks: PreDepartureTask[];
} {
  const seededTasks = createDefaultPreDepartureTasks(tripId, ownerId, nowIso);
  const seededIdSet = new Set(seededTasks.map((t) => t.id));
  const { nextTasks: otherTripTasks, removedTaskIds: allTripRemovedIds } =
    clearPreDepartureTasksForTrip(allTasks, tripId);

  const removedTaskIds = allTripRemovedIds.filter((id) => !seededIdSet.has(id));
  return {
    nextTasks: [...otherTripTasks, ...seededTasks],
    removedTaskIds,
    seededTasks,
  };
}

