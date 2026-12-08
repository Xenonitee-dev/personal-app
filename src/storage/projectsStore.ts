import type {
  ProjectItem,
  ProjectKind,
  ProjectStage,
  ProjectTask,
  ProjectsData,
  ScoreRating,
} from '../types/life';
import { getTodayKey, shiftDateKey } from './localStore';

export type EffortPotentialQuadrant =
  | 'Quick Win'
  | 'Major Bet'
  | 'Fill-In'
  | 'Reconsider';

export interface EffortPotentialEvaluation {
  effort: ScoreRating;
  potential: ScoreRating;
  /** Weighted priority score from 0 to 100 favoring high potential & low effort */
  priorityScore: number;
  /** Potential-to-effort ratio rounded to 1 decimal */
  leverageRatio: number;
  quadrant: EffortPotentialQuadrant;
}

export function clampScoreRating(value: number): ScoreRating {
  const n = Math.round(Number(value) || 3);
  if (n <= 1) return 1;
  if (n >= 5) return 5;
  return n as ScoreRating;
}

export function evaluateEffortPotential(
  effortInput: number,
  potentialInput: number
): EffortPotentialEvaluation {
  const effort = clampScoreRating(effortInput);
  const potential = clampScoreRating(potentialInput);

  // Raw range: potential*2 - effort is between (2 - 5) = -3 and (10 - 1) = 9 (span 12)
  const raw = potential * 2 - effort;
  const priorityScore = Math.max(0, Math.min(100, Math.round(((raw + 3) / 12) * 100)));
  const leverageRatio = Math.round((potential / effort) * 10) / 10;

  let quadrant: EffortPotentialQuadrant;
  if (potential >= 4 && effort <= 2) {
    quadrant = 'Quick Win';
  } else if (potential >= 4 && effort >= 3) {
    quadrant = 'Major Bet';
  } else if (potential <= 3 && effort <= 2) {
    quadrant = 'Fill-In';
  } else {
    quadrant = 'Reconsider';
  }

  return {
    effort,
    potential,
    priorityScore,
    leverageRatio,
    quadrant,
  };
}

export function getProjectTaskStats(item: Pick<ProjectItem, 'tasks'>): {
  done: number;
  total: number;
  percent: number;
} {
  const total = item.tasks.length;
  if (total === 0) return { done: 0, total: 0, percent: 0 };
  const done = item.tasks.filter((t) => t.completed).length;
  return {
    done,
    total,
    percent: Math.round((done / total) * 100),
  };
}

export interface CalendarProjectEntry {
  kind: 'deadline' | 'task';
  projectId: string;
  projectTitle: string;
  projectKind: ProjectKind;
  stage: ProjectStage;
  task?: ProjectTask;
}

/**
 * Returns non-archived project deadlines and project task due dates occurring on targetDateKey.
 */
export function getProjectDeadlinesForDate(
  items: ProjectItem[],
  targetDateKey: string
): CalendarProjectEntry[] {
  const entries: CalendarProjectEntry[] = [];
  for (const item of items) {
    if (item.archived) continue;
    if (item.deadline && item.deadline === targetDateKey) {
      entries.push({
        kind: 'deadline',
        projectId: item.id,
        projectTitle: item.title,
        projectKind: item.kind,
        stage: item.stage,
      });
    }
    for (const task of item.tasks) {
      if (task.dueDate && task.dueDate === targetDateKey) {
        entries.push({
          kind: 'task',
          projectId: item.id,
          projectTitle: item.title,
          projectKind: item.kind,
          stage: item.stage,
          task,
        });
      }
    }
  }
  return entries;
}

export function createEmptyProjectsData(): ProjectsData {
  return { items: [] };
}

export function createSeedProjectsData(today: string = getTodayKey()): ProjectsData {
  const dPlus2 = shiftDateKey(today, 2);
  const dPlus5 = shiftDateKey(today, 5);
  const dPlus9 = shiftDateKey(today, 9);
  const dPlus14 = shiftDateKey(today, 14);
  const dMinus4 = shiftDateKey(today, -4);
  const now = new Date().toISOString();

  const items: ProjectItem[] = [
    {
      id: 'proj_1',
      kind: 'project',
      title: 'Personal Knowledge Garden Site',
      summary: 'A fast static site publishing essays, reading notes, and annotated book highlights.',
      stage: 'building',
      category: 'Software',
      notes:
        'Keep navigation ultra-minimal with clean editorial typography.\n\nNext focus: wire RSS feed and export notes straight from the reading shelf.',
      tasks: [
        { id: 'pt_1', title: 'Finalize editorial layout & dark/light tokens', completed: true, completedAt: dMinus4, dueDate: null },
        { id: 'pt_2', title: 'Write three cornerstone essays', completed: true, completedAt: today, dueDate: null },
        { id: 'pt_3', title: 'Set up RSS feed and custom domain', completed: false, dueDate: dPlus2 },
        { id: 'pt_4', title: 'Publish launch note and share with friends', completed: false, dueDate: dPlus5 },
      ],
      deadline: dPlus5,
      effort: 2,
      potential: 5,
      businessModel: '',
      targetAudience: '',
      tags: ['writing', 'web', 'portfolio'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_2',
      kind: 'project',
      title: 'Home Desk Cable & Lighting Overhaul',
      summary: 'Minimal single-cable desk setup with warm task lighting for evening focus.',
      stage: 'researching',
      category: 'Personal',
      notes: 'Compare under-desk trays and warm 2700K monitor light bars. Measure desk clearance before ordering.',
      tasks: [
        { id: 'pt_5', title: 'Measure desk depth and cable lengths', completed: true, completedAt: dMinus4, dueDate: null },
        { id: 'pt_6', title: 'Compare monitor light bar reviews', completed: false, dueDate: today },
      ],
      deadline: dPlus9,
      effort: 2,
      potential: 3,
      businessModel: '',
      targetAudience: '',
      tags: ['workspace', 'craft'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_3',
      kind: 'project',
      title: 'Weekly Audio Reflection Archive',
      summary: 'Record 3-minute Sunday voice summaries to capture how thinking evolves year over year.',
      stage: 'idea',
      category: 'Personal',
      notes: 'Could stay strictly private in local folder synced monthly.',
      tasks: [
        { id: 'pt_7', title: 'Draft 4 repeating Sunday questions', completed: false, dueDate: null },
      ],
      deadline: null,
      effort: 1,
      potential: 4,
      businessModel: '',
      targetAudience: '',
      tags: ['reflection', 'audio'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_4',
      kind: 'project',
      title: 'Keyboard-First Focus Timer Utility',
      summary: 'Lightweight distraction-free Pomodoro and deep-work log utility shipped last month.',
      stage: 'launched',
      category: 'Software',
      notes: 'Shipped v1.0. Collecting light user feedback for v1.1 ambient sound toggle.',
      tasks: [
        { id: 'pt_8', title: 'Ship v1.0 release build', completed: true, completedAt: dMinus4, dueDate: null },
        { id: 'pt_9', title: 'Fix Safari audio chime timing', completed: true, completedAt: dMinus4, dueDate: null },
      ],
      deadline: null,
      effort: 3,
      potential: 4,
      businessModel: '',
      targetAudience: '',
      tags: ['productivity', 'shipped'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    // Dedicated Business Ideas
    {
      id: 'biz_1',
      kind: 'business',
      title: 'Minimalist Financial Template Kit for Freelancers',
      summary: 'Plug-and-play cashflow, tax buffer, and invoice tracker bundle tailored for Southeast Asian solo creatives.',
      stage: 'building',
      category: 'Product',
      notes:
        'Position around clarity in 15 minutes a week.\n\nInclude PHP & USD presets, quarterly tax reserve worksheet, and a short 10-minute walkthrough video.',
      tasks: [
        { id: 'pt_10', title: 'Interview 5 freelance designers on cashflow pain points', completed: true, completedAt: dMinus4, dueDate: null },
        { id: 'pt_11', title: 'Build core monthly cashflow & tax reserve sheets', completed: true, completedAt: today, dueDate: null },
        { id: 'pt_12', title: 'Record 10-minute setup walkthrough & landing page', completed: false, dueDate: dPlus2 },
      ],
      deadline: dPlus14,
      effort: 2,
      potential: 5,
      businessModel: 'Digital Product',
      targetAudience: 'Freelance designers, developers & solo consultants',
      tags: ['finance', 'templates', 'digital-product'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'biz_2',
      kind: 'business',
      title: 'Design System Audit Sprint (Fixed-Fee)',
      summary: 'A 5-day productized UI clarity and accessibility teardown for early-stage SaaS founders.',
      stage: 'researching',
      category: 'Service',
      notes: 'Deliverable: annotated Figma/Loom teardown + prioritized 2-week fix checklist. Low overhead, high margin.',
      tasks: [
        { id: 'pt_13', title: 'Create 1-page sample teardown report', completed: false, dueDate: dPlus5 },
        { id: 'pt_14', title: 'Reach out to 10 indie founders for beta feedback', completed: false, dueDate: dPlus9 },
      ],
      deadline: dPlus9,
      effort: 2,
      potential: 4,
      businessModel: 'Consulting / Service',
      targetAudience: 'Bootstrapped & seed-stage SaaS teams',
      tags: ['design', 'productized-service'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'biz_3',
      kind: 'business',
      title: 'Local Specialty Coffee Subscription Box',
      summary: 'Curated monthly micro-lot roast drops from independent regional farms with tasting cards.',
      stage: 'idea',
      category: 'Product',
      notes: 'Higher logistics effort — validate unit economics and packaging supplier minimums before committing.',
      tasks: [
        { id: 'pt_15', title: 'Estimate shipping + roaster wholesale margin per box', completed: false, dueDate: null },
      ],
      deadline: null,
      effort: 4,
      potential: 4,
      businessModel: 'E-Commerce',
      targetAudience: 'Home pour-over coffee enthusiasts',
      tags: ['coffee', 'subscription'],
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { items };
}

const VALID_STAGES: ProjectStage[] = ['idea', 'researching', 'building', 'launched'];

export function hydrateProjectsData(
  raw: unknown,
  today: string = getTodayKey()
): ProjectsData {
  if (!raw || typeof raw !== 'object') {
    return createSeedProjectsData(today);
  }
  const obj = raw as Partial<ProjectsData>;
  if (!Array.isArray(obj.items)) {
    return createSeedProjectsData(today);
  }

  const now = new Date().toISOString();
  const rawItems: unknown[] = obj.items;
  const items: ProjectItem[] = rawItems
    .filter((entry): entry is Partial<ProjectItem> => Boolean(entry && typeof entry === 'object'))
    .map((entry, idx) => {
      const rawTasks: unknown[] = Array.isArray(entry.tasks) ? entry.tasks : [];
      return {
        id: typeof entry.id === 'string' && entry.id ? entry.id : `proj_${idx}_${Date.now()}`,
        kind: entry.kind === 'business' ? 'business' : 'project',
        title: typeof entry.title === 'string' ? entry.title : 'Untitled project',
        summary: typeof entry.summary === 'string' ? entry.summary : '',
        stage: VALID_STAGES.includes(entry.stage as ProjectStage)
          ? (entry.stage as ProjectStage)
          : 'idea',
        category: typeof entry.category === 'string' && entry.category ? entry.category : 'Product',
        notes: typeof entry.notes === 'string' ? entry.notes : '',
        tasks: rawTasks
          .filter((t): t is Partial<ProjectTask> => Boolean(t && typeof t === 'object'))
          .map((t, tIdx) => ({
            id: typeof t.id === 'string' && t.id ? t.id : `pt_${tIdx}_${Date.now()}`,
            title: typeof t.title === 'string' ? t.title : '',
            completed: Boolean(t.completed),
            completedAt: typeof t.completedAt === 'string' ? t.completedAt : undefined,
            dueDate: typeof t.dueDate === 'string' && t.dueDate ? t.dueDate : null,
          }))
          .filter((t) => t.title.trim().length > 0),
        deadline: typeof entry.deadline === 'string' && entry.deadline ? entry.deadline : null,
        effort: clampScoreRating(entry.effort ?? 3),
        potential: clampScoreRating(entry.potential ?? 3),
        businessModel: typeof entry.businessModel === 'string' ? entry.businessModel : '',
        targetAudience: typeof entry.targetAudience === 'string' ? entry.targetAudience : '',
        tags: Array.isArray(entry.tags)
          ? entry.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          : [],
        archived: Boolean(entry.archived),
        archivedAt: typeof entry.archivedAt === 'string' ? entry.archivedAt : undefined,
        createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : now,
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : now,
      };
    });

  return { items };
}
