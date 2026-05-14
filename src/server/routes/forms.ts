import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { issueWarning, getSettings, saveSettings } from '../core/warnings';
import type { Warning, ModGuardSettings } from '../../shared/api';

type WarnFormValues = {
  username?: string;
  rule?: string | string[];
  note?: string;
  severity?: string | string[];
  postUrl?: string;
};

type SettingsFormValues = {
  tempBanThreshold?: string;
  tempBanDays?: string;
  permBanThreshold?: string;
};

export const forms = new Hono();

forms.post('/warn-submit', async (c) => {
  const { subredditName, username: modUsername } = context;
  const body = await c.req.json<WarnFormValues>();
  const username = body.username;
  const rule = Array.isArray(body.rule) ? body.rule[0] : body.rule;
  const note = body.note;
  const severity = (Array.isArray(body.severity) ? body.severity[0] : body.severity) as 'warning' | 'final-warning' | undefined;
  const postUrl = body.postUrl;

  if (!subredditName) {
    return c.json<UiResponse>({ showToast: 'Missing subreddit context' }, 400);
  }
  if (!username || !rule) {
    return c.json<UiResponse>({ showToast: 'Username and rule are required' }, 400);
  }

  const warning: Warning = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username,
    rule,
    note: note ?? '',
    modUsername: modUsername ?? 'unknown',
    timestamp: Date.now(),
    postUrl: postUrl ?? '',
    severity: severity ?? 'warning',
  };

  try {
    const { warnings, autoAction } = await issueWarning(subredditName, warning);
    const strikeCount = warnings.length;
    let toastMsg = `⚠️ Warning issued to u/${username} (${strikeCount} total)`;
    if (autoAction) {
      toastMsg = `⚠️ u/${username} has been ${autoAction} after ${strikeCount} warnings`;
    }
    return c.json<UiResponse>({ showToast: toastMsg }, 200);
  } catch (error) {
    console.error(`Error issuing warning: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to issue warning' }, 400);
  }
});

forms.post('/settings-submit', async (c) => {
  const { subredditName } = context;
  const body = await c.req.json<SettingsFormValues>();

  if (!subredditName) {
    return c.json<UiResponse>({ showToast: 'Missing subreddit context' }, 400);
  }

  const currentSettings = await getSettings(subredditName);
  const updated: ModGuardSettings = {
    tempBanThreshold: body.tempBanThreshold
      ? Math.max(1, parseInt(body.tempBanThreshold))
      : currentSettings.tempBanThreshold,
    tempBanDays: body.tempBanDays
      ? Math.max(1, parseInt(body.tempBanDays))
      : currentSettings.tempBanDays,
    permBanThreshold: body.permBanThreshold
      ? Math.max(1, parseInt(body.permBanThreshold))
      : currentSettings.permBanThreshold,
  };

  try {
    await saveSettings(subredditName, updated);
    return c.json<UiResponse>(
      { showToast: `✅ Settings saved: temp ban at ${updated.tempBanThreshold} warnings, perm ban at ${updated.permBanThreshold}` },
      200
    );
  } catch (error) {
    console.error(`Error saving settings: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to save settings' }, 400);
  }
});

