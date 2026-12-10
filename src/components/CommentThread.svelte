<script context="module">
  let counter = 0;

  const DEFAULT_LABELS = {
    reply: 'Reply',
    resolve: 'Resolve',
    reopen: 'Reopen',
    resolved: 'Resolved',
    show: 'Show',
    hide: 'Hide',
    composer: 'Add a comment',
    replyComposer: 'Reply',
    submit: 'Comment',
    sendReply: 'Reply',
    cancel: 'Cancel',
    empty: 'No comments yet',
    resolvedNotice: 'Thread resolved',
    reopenedNotice: 'Thread reopened',
    replies: 'Replies',
  };
</script>

<script>
  /**
   * A discussion beside a document: comments with their author and time, one
   * level of replies, resolving and reopening, and a box for a new comment.
   * `comments` is `{ id, author: { name, avatar? }, body, createdAt, replies?,
   * resolved? }[]`; a reply has the same shape without `replies`. The host
   * owns the data: the thread dispatches `submit` with `{ body }`, `reply`
   * with `{ id, body }` (the top comment's id) and `resolve` with
   * `{ id, resolved }`, and shows whatever comes back.
   *
   * A resolved thread folds to one line that says so and can be opened; the
   * change is announced. The composers send with their button or mod+Enter,
   * and Escape closes a reply box and puts focus back on its Reply button.
   * A body is plain text with its line breaks kept; the `body` slot
   * (`let:comment`) can render something richer.
   *
   * `labels`: reply, resolve, reopen, resolved, show, hide, composer,
   * replyComposer, submit, sendReply, cancel, empty, resolvedNotice,
   * reopenedNotice, replies.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { shortcutMatcher } from '../shortcuts.js';
  import Avatar from './Avatar.svelte';
  import Button from './Button.svelte';
  import LiveRegion from './LiveRegion.svelte';
  import RelativeTime from './RelativeTime.svelte';

  export let comments = [];
  export let label = 'Comments';
  export let locale = undefined;
  export let canReply = true;
  export let canResolve = true;
  export let composer = true;
  export let placeholder = '';
  export let labels = {};

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const isSend = shortcutMatcher('mod+enter');

  $: text = { ...DEFAULT_LABELS, ...labels };

  let draft = '';
  let replying = null;
  let replyDraft = '';
  let opened = new Set();
  let announcement = '';
  let announceKey = 0;
  let replyField;

  const authorId = (id) => `ui-comment-${uid}-${id}`;

  function submit() {
    const body = draft.trim();
    if (!body) return;
    dispatch('submit', { body });
    draft = '';
  }

  async function startReply(id) {
    replying = id;
    replyDraft = '';
    await tick();
    replyField?.focus();
  }

  async function cancelReply() {
    const id = replying;
    replying = null;
    await tick();
    document.getElementById(`ui-comment-${uid}-reply-${id}`)?.focus();
  }

  function sendReply() {
    const body = replyDraft.trim();
    if (!body || replying === null) return;
    dispatch('reply', { id: replying, body });
    replyDraft = '';
    replying = null;
  }

  function resolve(comment) {
    const resolved = !comment.resolved;
    dispatch('resolve', { id: comment.id, resolved });
    announcement = resolved ? text.resolvedNotice : text.reopenedNotice;
    announceKey += 1;
    opened.delete(comment.id);
    opened = opened;
  }

  function toggleOpen(id) {
    if (opened.has(id)) opened.delete(id);
    else opened.add(id);
    opened = opened;
  }

  function onComposerKeydown(event, send) {
    if (isSend(event)) {
      event.preventDefault();
      send();
    }
  }

  function onReplyKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelReply();
      return;
    }
    onComposerKeydown(event, sendReply);
  }

  function firstLine(body) {
    return String(body ?? '').split('\n')[0];
  }

  const fieldClass =
    'block w-full resize-y rounded-ui border border-line-control bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint focus:border-ink';
</script>

<section class="min-w-0 {className}" aria-label={label}>
  {#if comments.length}
    <ol class="space-y-3">
      {#each comments as comment (comment.id)}
        <li class="rounded-ui border border-line bg-canvas">
          {#if comment.resolved && !opened.has(comment.id)}
            <div class="flex min-w-0 items-center gap-2 px-3 py-2 text-xs text-ink-soft">
              <span class="shrink-0 font-bold uppercase tracking-widest text-success-text">{text.resolved}</span>
              <span class="min-w-0 flex-1 truncate" dir="auto"
                ><span class="text-ink">{comment.author?.name}</span>: {firstLine(comment.body)}</span
              >
              <Button
                variant="ghost"
                size="sm"
                aria-expanded="false"
                aria-label="{text.show}: {comment.author?.name}, {text.resolved}"
                on:click={() => toggleOpen(comment.id)}>{text.show}</Button
              >
            </div>
          {:else}
            <article class="p-3" aria-labelledby={authorId(comment.id)}>
              <header class="flex min-w-0 items-center gap-2">
                <Avatar name={comment.author?.name} src={comment.author?.avatar} size="xs" />
                <span id={authorId(comment.id)} class="min-w-0 truncate text-sm font-bold text-ink" dir="auto"
                  >{comment.author?.name}</span
                >
                {#if comment.createdAt}
                  <bdi class="shrink-0"
                    ><RelativeTime date={comment.createdAt} {locale} class="text-xs text-ink-faint" /></bdi
                  >
                {/if}
                {#if comment.resolved}
                  <span class="ms-auto text-whisper font-bold uppercase tracking-widest text-success-text"
                    >{text.resolved}</span
                  >
                {/if}
              </header>
              <div class="mt-1.5 whitespace-pre-wrap break-words text-sm text-ink">
                <slot name="body" {comment}>{comment.body}</slot>
              </div>
              {#if comment.replies?.length}
                <ol class="mt-3 space-y-3 border-s-2 border-line ps-3" aria-label={text.replies}>
                  {#each comment.replies as reply (reply.id)}
                    <li>
                      <article aria-labelledby={authorId(reply.id)}>
                        <header class="flex min-w-0 items-center gap-2">
                          <Avatar name={reply.author?.name} src={reply.author?.avatar} size="xs" />
                          <span id={authorId(reply.id)} class="min-w-0 truncate text-sm font-bold text-ink" dir="auto"
                            >{reply.author?.name}</span
                          >
                          {#if reply.createdAt}
                            <bdi class="shrink-0"
                              ><RelativeTime date={reply.createdAt} {locale} class="text-xs text-ink-faint" /></bdi
                            >
                          {/if}
                        </header>
                        <div class="mt-1 whitespace-pre-wrap break-words text-sm text-ink">
                          <slot name="body" comment={reply}>{reply.body}</slot>
                        </div>
                      </article>
                    </li>
                  {/each}
                </ol>
              {/if}
              {#if replying === comment.id}
                <div class="mt-3">
                  <label for="ui-comment-{uid}-field-{comment.id}" class="sr-only"
                    >{text.replyComposer}: {comment.author?.name}</label
                  >
                  <textarea
                    bind:this={replyField}
                    bind:value={replyDraft}
                    id="ui-comment-{uid}-field-{comment.id}"
                    rows="2"
                    {placeholder}
                    class={fieldClass}
                    on:keydown={onReplyKeydown}
                  ></textarea>
                  <div class="mt-2 flex flex-wrap justify-end gap-2">
                    <Button variant="ghost" size="sm" on:click={cancelReply}>{text.cancel}</Button>
                    <Button size="sm" disabled={!replyDraft.trim()} on:click={sendReply}>{text.sendReply}</Button>
                  </div>
                </div>
              {:else if canReply || canResolve}
                <div class="mt-2 flex flex-wrap gap-1">
                  {#if canReply && !comment.resolved}
                    <Button
                      variant="ghost"
                      size="sm"
                      id="ui-comment-{uid}-reply-{comment.id}"
                      aria-label="{text.reply}: {comment.author?.name}"
                      on:click={() => startReply(comment.id)}>{text.reply}</Button
                    >
                  {/if}
                  {#if canResolve}
                    <Button variant="ghost" size="sm" on:click={() => resolve(comment)}
                      >{comment.resolved ? text.reopen : text.resolve}</Button
                    >
                  {/if}
                  {#if comment.resolved}
                    <Button variant="ghost" size="sm" aria-expanded="true" on:click={() => toggleOpen(comment.id)}
                      >{text.hide}</Button
                    >
                  {/if}
                </div>
              {/if}
            </article>
          {/if}
        </li>
      {/each}
    </ol>
  {:else}
    <p class="text-sm text-ink-faint">{text.empty}</p>
  {/if}

  {#if composer}
    <div class="mt-4">
      <label for="ui-comment-{uid}-new" class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
        >{text.composer}</label
      >
      <textarea
        bind:value={draft}
        id="ui-comment-{uid}-new"
        rows="3"
        {placeholder}
        class={fieldClass}
        on:keydown={(event) => onComposerKeydown(event, submit)}
      ></textarea>
      <div class="mt-2 flex justify-end">
        <Button size="sm" disabled={!draft.trim()} on:click={submit}>{text.submit}</Button>
      </div>
    </div>
  {/if}
  <LiveRegion message={announcement} key={announceKey} />
</section>
