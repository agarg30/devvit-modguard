import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  DashboardInitResponse,
  UserWarningsResponse,
  AllUsersResponse,
} from '../../shared/api';
import {
  getUserWarnings,
  getWarnedUsers,
  getSettings,
  removeWarning,
} from '../core/warnings';

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId, subredditName } = context;

  if (!postId || !subredditName) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Missing context' }, 400);
  }

  try {
    const [username, settings, warnedUsers] = await Promise.all([
      reddit.getCurrentUsername(),
      getSettings(subredditName),
      getWarnedUsers(subredditName),
    ]);

    // Gather recent warnings across all warned users (last 10)
    const allWarningsNested = await Promise.all(
      warnedUsers.map((u) => getUserWarnings(subredditName, u))
    );
    const allWarnings = allWarningsNested.flat().sort((a, b) => b.timestamp - a.timestamp);
    const totalWarnings = allWarnings.length;
    const recentWarnings = allWarnings.slice(0, 10);

    // Check mod status
    let isMod = false;
    try {
      for await (const mod of reddit.getModerators({ subredditName })) {
        if (mod.username === username) { isMod = true; break; }
      }
    } catch {
      isMod = false;
    }

    return c.json<DashboardInitResponse>({
      type: 'init',
      postId,
      username: username ?? 'anonymous',
      isMod,
      totalWarnings,
      totalWarnedUsers: warnedUsers.length,
      recentWarnings,
      settings,
    });
  } catch (error) {
    console.error(`Init error: ${error}`);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load dashboard' }, 500);
  }
});

api.get('/users', async (c) => {
  const { subredditName } = context;
  if (!subredditName) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Missing subreddit context' }, 400);
  }

  try {
    const settings = await getSettings(subredditName);
    const warnedUsers = await getWarnedUsers(subredditName);
    const usersData = await Promise.all(
      warnedUsers.map(async (username) => {
        const warnings = await getUserWarnings(subredditName, username);
        warnings.sort((a, b) => b.timestamp - a.timestamp);
        return {
          username,
          strikeCount: warnings.length,
          lastWarning: warnings[0],
          settings,
        };
      })
    );

    const sorted = usersData
      .filter((u) => u.strikeCount > 0)
      .sort((a, b) => b.strikeCount - a.strikeCount);

    return c.json<AllUsersResponse>({
      type: 'all-users',
      users: sorted
        .filter((u) => u.lastWarning !== undefined)
        .map(({ username, strikeCount, lastWarning }) => ({
          username,
          strikeCount,
          lastWarning: lastWarning!,
        })),
    });
  } catch (error) {
    console.error(`Users error: ${error}`);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load users' }, 500);
  }
});

api.get('/user/:username', async (c) => {
  const { subredditName } = context;
  const username = c.req.param('username');
  if (!subredditName || !username) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Missing params' }, 400);
  }

  try {
    const [warnings, settings] = await Promise.all([
      getUserWarnings(subredditName, username),
      getSettings(subredditName),
    ]);
    warnings.sort((a, b) => b.timestamp - a.timestamp);

    return c.json<UserWarningsResponse>({
      type: 'user-warnings',
      username,
      warnings,
      strikeCount: warnings.length,
      settings,
    });
  } catch (error) {
    console.error(`User warnings error: ${error}`);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load user warnings' }, 500);
  }
});

api.delete('/user/:username/warning/:warningId', async (c) => {
  const { subredditName, username: modUsername } = context;
  const username = c.req.param('username');
  const warningId = c.req.param('warningId');
  if (!subredditName || !username || !warningId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Missing params' }, 400);
  }

  try {
    // Check if caller is a moderator
    let isMod = false;
    for await (const mod of reddit.getModerators({ subredditName })) {
      if (mod.username === modUsername) {
        isMod = true;
        break;
      }
    }
    if (!isMod) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Unauthorized' }, 403);
    }

    const updated = await removeWarning(subredditName, username, warningId);
    return c.json({ status: 'ok', warnings: updated });
  } catch (error) {
    console.error(`Remove warning error: ${error}`);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to remove warning' }, 500);
  }
});
