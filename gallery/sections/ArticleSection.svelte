<script>
  import { locale } from '../locale.js';
  import { ArticleMeta, Figure, FootnoteRef, Footnotes, Prose, TableOfContents } from '../../src/index.js';

  // The pictures are rendered for the gallery with ffmpeg's test sources:
  // original content, no licence to carry.
  const base = import.meta.env.BASE_URL;
  const photo = (file) => `${base}media/photos/${file}`;

  const author = { name: 'Ada Lovelace', href: '#article' };
  // Fixed dates, so the line reads the same on every visit.
  const published = '2026-10-04T09:00:00Z';
  const updated = '2026-11-21T16:30:00Z';
  const tags = [{ label: 'Garden', href: '#article' }, { label: 'Notes', href: '#article' }, 'Field guide'];

  const notes = {
    survey: 'Counted by hand over three springs, one bed at a time.',
  };

  const body = `A notebook kept beside the beds outlives any app. It has no battery, survives
    rain in a pocket and asks for nothing but a pencil. Over three years the notes became a
    habit, and the habit became a method worth writing down.`;
</script>

<section id="article" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Articles</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    An article page from the kit's parts: the meta line, figures that hold their place while they load, footnotes that
    number themselves and link both ways, and a table of contents that marks the section being read.
  </p>

  <div class="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-10">
    <div class="mb-6 lg:order-2 lg:mb-0">
      <TableOfContents container="#article-body" levels={[4]} label="On this page" class="lg:sticky lg:top-20" />
    </div>

    <article id="article-body" class="min-w-0 lg:order-1">
      <h3 class="text-2xl font-bold tracking-tight">Keeping a garden notebook</h3>
      <ArticleMeta class="mt-3" {author} {published} {updated} locale={$locale} text={body.repeat(14)} {tags} />

      <Footnotes {notes} preview headingLevel={5} class="mt-6">
        <Prose>
          <p>
            {body}
          </p>

          <h4 id="article-why">Why paper</h4>
          <p>
            A phone in a muddy hand is a phone in danger. Paper takes a smear and keeps going, and a page can be read in
            full sun<FootnoteRef note="An e-ink reader manages too, at forty times the price." />. More than that, the
            slowness of writing makes you choose what matters: a sentence about the soil, not a photo of everything.
          </p>
          <p>
            The notebook is small enough for a back pocket and has numbered pages, so an index at the back can point to
            them. Nothing else about it is special.
          </p>

          <h4 id="article-what">What goes on a page</h4>
          <p>
            Each visit gets a dated line: the weather, what was sown or picked, and one observation. The observation is
            the point. Over a season the lines show when the first slugs come out, how long the beans take, and which
            corner floods<FootnoteRef id="survey" />.
          </p>
          <Figure
            src={photo('moss-rings.jpg')}
            alt="Concentric green rings spreading over a dark ground, like moss growing outward"
            ratio="4 / 3"
            caption="Rings of growth, the kind of pattern a season of notes reveals."
            credit="Gallery render."
            zoom
          />
          <p>
            Sketches help more than expected. A rough plan of the beds, redrawn each spring, records the rotation better
            than any list.
          </p>

          <h4 id="article-patterns">Finding patterns</h4>
          <p>
            Once a year the notes are read from the start. The counts go into a small table, and a few lines make a
            summary: what to sow earlier, what to stop growing. The second year's notes confirmed the first year's
            guesses about the flooding corner<FootnoteRef id="survey" />.
          </p>
          <Figure
            src={photo('dusk-spiral.jpg')}
            alt="A spiral of warm light turning toward a darker centre"
            ratio="3 / 2"
            caption="A year read in one sitting turns into a spiral: the same months, a little further on."
          />
          <p>
            Patterns are modest. They are not proof of anything, only a better guess than memory, which keeps the good
            years and forgets the bad ones.
          </p>

          <h4 id="article-tools">Tools that help</h4>
          <p>
            A pencil, because ink runs. A rubber band to keep the notebook shut. A second notebook, because the first
            one will be left on a fence post at least once<FootnoteRef
              note="It was found a week later, a little damp and entirely legible."
            />.
          </p>
          <p>
            Some notes end up typed into a spreadsheet in winter. That copy is for sums; the notebook stays the record.
          </p>

          <h4 id="article-next">Starting your own</h4>
          <p>
            Start with one line a visit and keep it up for a month. Add counts once the habit holds. Read it all back at
            the end of the season, then decide what to keep doing. A notebook that is easy to keep is one that gets
            kept.
          </p>
        </Prose>
      </Footnotes>
    </article>
  </div>
</section>
