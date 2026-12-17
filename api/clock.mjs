// Reliable clock for the site's GitHub jobs. GitHub's own schedules often start hours late,
// so this Worker's hourly Cron Trigger (wrangler.toml) starts each job on time with a
// workflow_dispatch. The GitHub schedules stay as a backup; each job skips work it has
// already done, so a second start is harmless.
// Needs the Worker secret GH_DISPATCH_TOKEN: a fine-grained GitHub token for this repository
// with "Actions: read and write" only.

const REPO = 'manesanket811-arch/loveandlayover';

// Which workflows are due at a given UTC time (the trigger fires at minute 17 of every hour)
export function dueJobs(now) {
  const h = now.getUTCHours(), day = now.getUTCDay(), date = now.getUTCDate();
  const jobs = [];
  // The five jobs below now run on GitLab (its own schedules), so the clock no longer starts them.
  if (day === 1 && h === 1) jobs.push('lighthouse-weekly.yml', 'site-health.yml');  // Mondays 9:17 AM SGT
  return jobs;
}

export async function runClock(now, env) {
  const jobs = dueJobs(now);
  if (!jobs.length) return [];
  if (!env.GH_DISPATCH_TOKEN) { console.log('clock: GH_DISPATCH_TOKEN not set; skipping', jobs.join(', ')); return []; }
  const results = [];
  for (const file of jobs) {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${file}/dispatches`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.GH_DISPATCH_TOKEN}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'loveandlayover-clock',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    });
    results.push(`${file}: ${res.status}`);
  }
  console.log('clock:', results.join(', '));
  return results;
}
