import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';
import { RULES } from '../../shared/api';

export const menu = new Hono();

// "Open ModGuard Dashboard" from subreddit menu
menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();
    return c.json<UiResponse>(
      { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}` },
      200
    );
  } catch (error) {
    console.error(`Error creating ModGuard post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create ModGuard dashboard' }, 400);
  }
});

// "Warn User" from a post
menu.post('/warn-from-post', async (c) => {
  try {
    const { postId, subredditName } = context;
    if (!postId) {
      return c.json<UiResponse>({ showToast: 'Could not identify post' }, 400);
    }
    const post = await reddit.getPostById(postId);
    const author = post?.authorName ?? '';
    if (!author) {
      return c.json<UiResponse>({ showToast: 'Could not identify post author' }, 400);
    }
    return c.json<UiResponse>(
      {
        showForm: {
          name: 'warnUser',
          form: {
            title: '⚠️ Warn User',
            acceptLabel: 'Issue Warning',
            cancelLabel: 'Cancel',
            fields: [
              { type: 'string', name: 'username', label: 'Username', defaultValue: author, required: true },
              { type: 'select', name: 'rule', label: 'Rule Violated', options: RULES.map((r) => ({ label: r, value: r })), required: true },
              { type: 'paragraph', name: 'note', label: 'Note (optional)' },
              { type: 'select', name: 'severity', label: 'Severity', options: [{ label: '⚠️ Warning', value: 'warning' }, { label: '🚨 Final Warning', value: 'final-warning' }], defaultValue: ['warning'] },
            ],
          },
          data: { postUrl: `https://reddit.com/r/${subredditName}/comments/${postId}` },
        },
      },
      200
    );
  } catch (error) {
    console.error(`Error in warn-from-post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to open warning form' }, 400);
  }
});

// "Warn User" from a comment
menu.post('/warn-from-comment', async (c) => {
  try {
    const { commentId, subredditName } = context;
    if (!commentId) {
      return c.json<UiResponse>({ showToast: 'Could not identify comment' }, 400);
    }
    const comment = await reddit.getCommentById(commentId);
    const author = comment?.authorName ?? '';
    if (!author) {
      return c.json<UiResponse>({ showToast: 'Could not identify comment author' }, 400);
    }
    return c.json<UiResponse>(
      {
        showForm: {
          name: 'warnUser',
          form: {
            title: '⚠️ Warn User',
            acceptLabel: 'Issue Warning',
            cancelLabel: 'Cancel',
            fields: [
              { type: 'string', name: 'username', label: 'Username', defaultValue: author, required: true },
              { type: 'select', name: 'rule', label: 'Rule Violated', options: RULES.map((r) => ({ label: r, value: r })), required: true },
              { type: 'paragraph', name: 'note', label: 'Note (optional)' },
              { type: 'select', name: 'severity', label: 'Severity', options: [{ label: '⚠️ Warning', value: 'warning' }, { label: '🚨 Final Warning', value: 'final-warning' }], defaultValue: ['warning'] },
            ],
          },
          data: { postUrl: `https://reddit.com/r/${subredditName}/comments/${comment.postId}` },
        },
      },
      200
    );
  } catch (error) {
    console.error(`Error in warn-from-comment: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to open warning form' }, 400);
  }
});

// "View User Warnings" from a post
menu.post('/view-warnings-post', async (c) => {
  try {
    const { postId } = context;
    if (!postId) {
      return c.json<UiResponse>({ showToast: 'Could not identify post' }, 400);
    }
    const post = await reddit.getPostById(postId);
    const author = post?.authorName ?? '';
    if (!author) {
      return c.json<UiResponse>({ showToast: 'Could not identify post author' }, 400);
    }
    return c.json<UiResponse>(
      { navigateTo: `https://www.reddit.com/u/${author}` },
      200
    );
  } catch (error) {
    console.error(`Error in view-warnings-post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to view warnings' }, 400);
  }
});

// "View User Warnings" from a comment
menu.post('/view-warnings-comment', async (c) => {
  try {
    const { commentId } = context;
    if (!commentId) {
      return c.json<UiResponse>({ showToast: 'Could not identify comment' }, 400);
    }
    const comment = await reddit.getCommentById(commentId);
    const author = comment?.authorName ?? '';
    if (!author) {
      return c.json<UiResponse>({ showToast: 'Could not identify comment author' }, 400);
    }
    return c.json<UiResponse>(
      { navigateTo: `https://www.reddit.com/u/${author}` },
      200
    );
  } catch (error) {
    console.error(`Error in view-warnings-comment: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to view warnings' }, 400);
  }
});

