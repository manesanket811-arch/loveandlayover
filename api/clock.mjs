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
  if (h === 0 || h === 2) jobs.push('daily-briefing.yml');          // 8:17 AM SGT, retry 10:17 (no-op if done)
  if (h === 16) jobs.push('monthly-events.yml');                    // 00:17 SGT, switches the month page on the 1st
  if (h === 22) jobs.push('update-channel-stats.yml');              // 6:17 AM SGT, media kit numbers and FX rate
  if (day === 5 && h === 11) jobs.push('update-videos.yml');        // Fridays 7:17 PM SGT
  if (day === 1 && h === 1) jobs.push('lighthouse-weekly.yml');     // Mondays 9:17 AM SGT
  if ((day === 1 || day === 4) && h === 1) jobs.push('site-health.yml');  // Mondays and Thursdays 9:17 AM SGT, every test
  if (date === 5 && h === 3) jobs.push('update-rents.yml');         // 5th of the month, 11:17 AM SGT
  if (date === 27 && h === 3) jobs.push('update-prices.yml');       // 27th of the month, 11:17 AM SGT
  if (date === 10 && h === 2) jobs.push('visa-watch.yml');          // 10th of the month, 10:17 AM SGT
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
