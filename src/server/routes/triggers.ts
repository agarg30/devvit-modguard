import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createPost();

    // Send a welcome modmail
    try {
      await reddit.sendPrivateMessage({
        to: `/r/${context.subredditName}`,
        subject: '🛡️ ModGuard has been installed',
        text: `ModGuard Warning & Strike System is now active in r/${context.subredditName}.\n\n**How to use:**\n- Use the **⚠️ Warn User** menu on any post or comment to issue a warning\n- View the **ModGuard Dashboard** post pinned in your subreddit\n- Default thresholds: 3 warnings = temp ban (7 days), 5 warnings = permanent ban\n\nTo change thresholds, use the ModGuard Settings form from the subreddit menu.\n\n[View Dashboard](https://reddit.com/r/${context.subredditName}/comments/${post.id})`,
      });
    } catch (e) {
      console.warn(`Could not send welcome modmail: ${e}`);
    }

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `ModGuard dashboard created in r/${context.subredditName} (post: ${post.id})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error during ModGuard install: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to set up ModGuard',
      },
      400
    );
  }
});
