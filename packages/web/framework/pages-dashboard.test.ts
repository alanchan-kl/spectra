import { expect } from '@playwright/test';
import { test } from './test';
import {
  type Dashboard,
  redirectPage,
  renderDashboard,
  statusOf,
  updateProject,
} from '../../../scripts/pages/dashboard.mjs';

const stat = (o: Partial<Record<string, number>>) => ({
  failed: 0,
  broken: 0,
  skipped: 0,
  passed: 0,
  unknown: 0,
  total: 0,
  ...o,
});

const run = {
  finishedAt: '2026-12-27T13:20:00Z',
  ref: 'master',
  commit: 'abc1234def',
  runUrl: 'https://github.com/o/spectra/actions/runs/1',
};

test.describe('Report site dashboard', () => {
  test('statusOf: failed or broken is failed, nothing run is empty, otherwise passed', () => {
    expect(statusOf(stat({ failed: 1, passed: 9, total: 10 }))).toBe('failed');
    expect(statusOf(stat({ broken: 1, passed: 9, total: 10 }))).toBe('failed');
    expect(statusOf(stat({ passed: 10, skipped: 2, total: 12 }))).toBe('passed');
    expect(statusOf(stat({ total: 0 }))).toBe('empty');
    expect(statusOf(undefined)).toBe('empty');
  });

  test('updating one platform keeps the others', () => {
    let data: Dashboard = { projects: {} };
    data = updateProject(data, {
      project: 'lanternreach',
      platform: 'mobile',
      statistic: stat({ passed: 1, total: 1 }),
      ...run,
    });
    data = updateProject(data, {
      project: 'lanternreach',
      platform: 'web',
      statistic: stat({ passed: 349, failed: 1, total: 350 }),
      ...run,
    });
    const p = data.projects.lanternreach;
    expect(p.platforms.mobile.status).toBe('passed');
    expect(p.platforms.web.status).toBe('failed');
    expect(p.platforms.web.counts).toMatchObject({ passed: 349, failed: 1, total: 350 });
    expect(p.platforms.web).toMatchObject({ ref: 'master', commit: 'abc1234def' });
  });

  test('a missing summary is an empty entry', () => {
    const data = updateProject(
      { projects: {} },
      { project: 'x', platform: 'web', statistic: undefined, ...run },
    );
    expect(data.projects.x.platforms.web.status).toBe('empty');
    expect(renderDashboard(data)).toContain('no results');
  });

  test('renders one card per project with links to each platform and the run', () => {
    let data: Dashboard = { projects: {} };
    for (const project of ['lanternreach', 'shop'])
      data = updateProject(data, {
        project,
        platform: 'web',
        statistic: stat({ passed: 3, total: 3 }),
        ...run,
      });
    const html = renderDashboard(data);
    expect(html.match(/class="card/g)).toHaveLength(2);
    expect(html).toContain('href="./lanternreach/web/"');
    expect(html).toContain('href="./shop/web/"');
    expect(html).toContain(`href="${run.runUrl}"`);
    expect(html).toContain('abc1234');
  });

  test('escapes every value', () => {
    const data = updateProject(
      { projects: {} },
      { project: '<script>x</script>', platform: 'web', ...run, ref: 'a"&b' },
    );
    const html = renderDashboard(data);
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('a&quot;&amp;b');
  });

  test('redirectPage sends old links to the new address', () => {
    const html = redirectPage('../lanternreach/web/');
    expect(html).toContain('http-equiv="refresh" content="0; url=../lanternreach/web/"');
    expect(html).toContain('href="../lanternreach/web/"');
  });
});
