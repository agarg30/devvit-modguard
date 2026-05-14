import { redis, reddit } from '@devvit/web/server';
import type { Warning, ModGuardSettings } from '../../shared/api';
import { DEFAULT_SETTINGS } from '../../shared/api';

const warningsKey = (subreddit: string, username: string) =>
  `warnings:${subreddit}:${username}`;
const warnedUsersKey = (subreddit: string) => `warned-users:${subreddit}`;
const settingsKey = (subreddit: string) => `settings:${subreddit}`;

export async function getSettings(subreddit: string): Promise<ModGuardSettings> {
  const raw = await redis.get(settingsKey(subreddit));
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as ModGuardSettings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(subreddit: string, settings: ModGuardSettings): Promise<void> {
  await redis.set(settingsKey(subreddit), JSON.stringify(settings));
}

export async function getUserWarnings(subreddit: string, username: string): Promise<Warning[]> {
  const raw = await redis.get(warningsKey(subreddit, username));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Warning[];
  } catch {
    return [];
  }
}

export async function getWarnedUsers(subreddit: string): Promise<string[]> {
  const raw = await redis.get(warnedUsersKey(subreddit));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function issueWarning(
  subreddit: string,
  warning: Warning
): Promise<{ warnings: Warning[]; autoAction: string | null }> {
  const warnings = await getUserWarnings(subreddit, warning.username);
  warnings.push(warning);
  await redis.set(warningsKey(subreddit, warning.username), JSON.stringify(warnings));

  // Add to warned users index if not already there
  const warnedUsers = await getWarnedUsers(subreddit);
  if (!warnedUsers.includes(warning.username)) {
    warnedUsers.push(warning.username);
    await redis.set(warnedUsersKey(subreddit), JSON.stringify(warnedUsers));
  }

  const settings = await getSettings(subreddit);
  const strikeCount = warnings.length;
  let autoAction: string | null = null;

  if (strikeCount >= settings.permBanThreshold) {
    try {
      await reddit.banUser({
        subredditName: subreddit,
        username: warning.username,
        reason: `ModGuard: ${strikeCount} warnings - permanent ban threshold reached`,
        message: `You have been permanently banned from r/${subreddit}. You have accumulated ${strikeCount} warnings. Please review the community rules.`,
      });
      autoAction = `permanently banned`;
    } catch (e) {
      console.error(`Failed to perm-ban ${warning.username}: ${e}`);
    }
  } else if (strikeCount >= settings.tempBanThreshold) {
    try {
      await reddit.banUser({
        subredditName: subreddit,
        username: warning.username,
        duration: settings.tempBanDays,
        reason: `ModGuard: ${strikeCount} warnings - temp ban threshold reached`,
        message: `You have been temporarily banned from r/${subreddit} for ${settings.tempBanDays} days. You have accumulated ${strikeCount} warnings. Please review the community rules.`,
      });
      autoAction = `temporarily banned for ${settings.tempBanDays} days`;
    } catch (e) {
      console.error(`Failed to temp-ban ${warning.username}: ${e}`);
    }
  } else {
    // Send a DM to the user about their warning
    try {
      await reddit.sendPrivateMessage({
        to: warning.username,
        subject: `Warning from r/${subreddit} moderators`,
        text: `Hi u/${warning.username},\n\nYou have received a warning from the moderators of r/${subreddit}.\n\n**Rule violated:** ${warning.rule}\n**Note from mods:** ${warning.note || 'No additional notes.'}\n\nThis is warning #${strikeCount}. Please review the [community rules](https://www.reddit.com/r/${subreddit}/wiki/rules).\n\n*This message was sent automatically by ModGuard.*`,
      });
    } catch (e) {
      console.error(`Failed to DM ${warning.username}: ${e}`);
    }
  }

  return { warnings, autoAction };
}

export async function removeWarning(
  subreddit: string,
  username: string,
  warningId: string
): Promise<Warning[]> {
  const warnings = await getUserWarnings(subreddit, username);
  const filtered = warnings.filter((w) => w.id !== warningId);
  await redis.set(warningsKey(subreddit, username), JSON.stringify(filtered));
  return filtered;
}
