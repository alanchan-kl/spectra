/** Types for dashboard.mjs (the report site's dashboard). */
export interface Statistic {
  failed: number;
  broken: number;
  skipped: number;
  passed: number;
  unknown: number;
  total: number;
}
export type Status = 'passed' | 'failed' | 'empty';
export interface PlatformEntry {
  status: Status;
  counts: Statistic | null;
  finishedAt: string;
  ref: string;
  commit: string;
  runUrl: string;
}
export interface Dashboard {
  projects: Record<string, { platforms: Record<string, PlatformEntry> }>;
}
export interface Update {
  project: string;
  platform: string;
  statistic?: Statistic;
  finishedAt: string;
  ref: string;
  commit: string;
  runUrl: string;
}
export function statusOf(statistic?: Statistic): Status;
export function updateProject(data: Dashboard, update: Update): Dashboard;
export function renderDashboard(data: Dashboard): string;
export function redirectPage(target: string): string;
export function update(options: {
  site: string;
  project: string;
  platform: string;
  ref: string;
  commit: string;
  runUrl: string;
  finishedAt?: string;
}): Dashboard;
