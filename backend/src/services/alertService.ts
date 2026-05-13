import axios from 'axios';
import { SeedReport } from './calendarService.js';

const ALERT_WEBHOOK_URL = process.env.ALERT_WEBHOOK_URL;

export async function sendSeedAlert(report: SeedReport): Promise<void> {
  if (!ALERT_WEBHOOK_URL) {
    console.log('[ALERT] No ALERT_WEBHOOK_URL configured, skipping');
    return;
  }

  const status = report.zonesFailed === 0 ? 'SUCCESS' : 'PARTIAL FAILURE';
  const message = [
    `[WaktuSolat] Cron Seed ${status}`,
    `Trigger: ${report.trigger}`,
    `Zones: ${report.zonesSuccess}/${report.zonesTotal} OK`,
    report.zonesFailed > 0 ? `Failed: ${report.failedZones.join(', ')}` : '',
    `Started: ${report.startedAt}`,
    `Completed: ${report.completedAt}`,
  ].filter(Boolean).join('\n');

  try {
    if (ALERT_WEBHOOK_URL.includes('discord.com')) {
      await axios.post(ALERT_WEBHOOK_URL, { content: message }, { timeout: 10000 });
    } else if (ALERT_WEBHOOK_URL.includes('ntfy.sh')) {
      await axios.post(ALERT_WEBHOOK_URL, message, {
        headers: { Title: `WaktuSolat Seed ${status}` },
        timeout: 10000,
      });
    } else if (ALERT_WEBHOOK_URL.includes('api.telegram.org')) {
      await axios.post(ALERT_WEBHOOK_URL, { text: message }, { timeout: 10000 });
    } else {
      await axios.post(
        ALERT_WEBHOOK_URL,
        { text: message, title: `WaktuSolat Seed ${status}` },
        { timeout: 10000 }
      );
    }
    console.log(`[ALERT] Sent: ${status}`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[ALERT] Failed to send: ${msg}`);
  }
}
