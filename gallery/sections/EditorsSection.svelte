<script>
  import { locale } from '../locale.js';
  import { CommentThread, DiffView, MarkdownEditor, RichTextEditor, SegmentedControl } from '../../src/index.js';

  let markdown = `## Trip to Porto

- Book the train to **Campanhã**
- Ask Ana about the _tile museum_
- Pack the \`travel adapter\``;

  // A tiny renderer, enough for the demo. A real host renders with a Markdown
  // library and sanitizes the result before it reaches the preview.
  function escape(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function inline(text) {
    return escape(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  }
  function render(source) {
    const out = [];
    let list = null;
    const close = () => {
      if (list) out.push(`</${list}>`);
      list = null;
    };
    for (const line of source.split('\n')) {
      const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
      const number = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      const heading = /^(#{1,3})\s+(.*)$/.exec(line);
      if (bullet || number) {
        const kind = bullet ? 'ul' : 'ol';
        if (list !== kind) {
          close();
          out.push(`<${kind}>`);
          list = kind;
        }
        out.push(`<li>${inline((bullet || number)[1])}</li>`);
        continue;
      }
      close();
      if (heading) out.push(`<h${heading[1].length + 1}>${inline(heading[2])}</h${heading[1].length + 1}>`);
      else if (line.startsWith('> ')) out.push(`<blockquote><p>${inline(line.slice(2))}</p></blockquote>`);
      else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
    close();
    return out.join('');
  }

  let rich =
    '<h2>Meeting notes</h2><p>We agreed to ship the <strong>charts</strong> first and the <em>editors</em> next.</p><ul><li>Ana owns the gallery</li><li>Tom writes the docs</li></ul><p>See the <a href="https://example.com/plan">plan</a>.</p>';

  const now = Date.now();
  let comments = [
    {
      id: 'c1',
      author: { name: 'Ana Duarte' },
      body: 'Should the first paragraph mention the date of the trip?',
      createdAt: now - 3 * 60 * 60 * 1000,
      replies: [
        {
          id: 'c1r1',
          author: { name: 'Tom Okafor' },
          body: 'Yes, and the return day too.',
          createdAt: now - 2 * 60 * 60 * 1000,
        },
      ],
    },
    {
      id: 'c2',
      author: { name: 'Lea Martin' },
      body: 'Typo in "Campanha": it takes a tilde.',
      createdAt: now - 26 * 60 * 60 * 1000,
      resolved: true,
    },
  ];
  let next = 1;

  function addComment(event) {
    comments = [
      ...comments,
      { id: `n${next++}`, author: { name: 'You' }, body: event.detail.body, createdAt: Date.now() },
    ];
  }
  function addReply(event) {
    comments = comments.map((comment) =>
      comment.id === event.detail.id
        ? {
            ...comment,
            replies: [
              ...(comment.replies || []),
              { id: `n${next++}`, author: { name: 'You' }, body: event.detail.body, createdAt: Date.now() },
            ],
          }
        : comment,
    );
  }
  function setResolved(event) {
    comments = comments.map((comment) =>
      comment.id === event.detail.id ? { ...comment, resolved: event.detail.resolved } : comment,
    );
  }

  const before = `import { Button } from '@monos/ui';

export function save(note) {
  if (!note.title) return;
  store.put(note);
  toast('Saved');
}

export function remove(id) {
  store.delete(id);
}

export function archive(id) {
  store.move(id, 'archive');
}`;
  const after = `import { Button, toast } from '@monos/ui';

export async function save(note) {
  if (!note.title.trim()) return false;
  await store.put(note);
  toast('Saved');
  return true;
}

export function remove(id) {
  store.delete(id);
}

export function archive(id) {
  store.move(id, 'archive');
}`;
  let diffMode = 'unified';
</script>

<section id="editors" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Editors</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    Fields for longer writing and the tools around it: a Markdown field with a preview, a small rich text field, a
    comment thread and a line diff. The toolbars are one tab stop each and every button has a name.
  </p>

  <div class="mt-6 grid gap-x-10 gap-y-10 lg:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Markdown</h3>
      <MarkdownEditor
        class="mt-3"
        label="Notes"
        bind:value={markdown}
        {render}
        hint="Enter continues a list; Tab moves an item in."
      />
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Rich text</h3>
      <RichTextEditor class="mt-3" label="Minutes" bind:value={rich} placeholder="Write the minutes" />
      <details class="mt-3 text-xs text-ink-soft">
        <summary class="cursor-pointer">The HTML it reports</summary>
        <pre
          class="mt-2 overflow-auto whitespace-pre-wrap break-all rounded-ui bg-surface p-2 font-mono"
          dir="ltr">{rich}</pre>
      </details>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Comments</h3>
      <CommentThread
        locale={$locale}
        class="mt-3"
        label="Comments on the trip note"
        {comments}
        on:submit={addComment}
        on:reply={addReply}
        on:resolve={setResolved}
      />
    </div>
    <div class="min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-sm font-bold">Diff</h3>
        <div class="w-48">
          <SegmentedControl
            label="Diff layout"
            full
            size="sm"
            bind:value={diffMode}
            options={[
              { value: 'unified', label: 'Unified' },
              { value: 'split', label: 'Split' },
            ]}
          />
        </div>
      </div>
      <DiffView class="mt-3" label="notes.js" {before} {after} mode={diffMode} context={2} />
    </div>
  </div>
</section>
