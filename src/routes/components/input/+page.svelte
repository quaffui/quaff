<script lang="ts">
  import { QInputDocs } from "#components/input/docs.js";
  import { QDocs, QDocsSection } from "#docs";
  import { docsCtx } from "#docs/QDocs.svelte";
  import { pageMeta } from "#docs/metadata.js";
  import { QBtn, QIcon, QIconBtn, QInput, QSwitch } from "#lib";
  import { useMeta } from "#lib/meta.js";
  import snippets from "./docs.snippets.js";

  useMeta(
    pageMeta(
      "QInput — Text Input for Svelte",
      "Use QInput for Svelte to enter text, check an email address, format a phone number, or search a list."
    )
  );

  docsCtx.set({ snippets, componentDocs: QInputDocs });

  const BOOKS = [
    { title: "Matilda", author: "Roald Dahl" },
    { title: "The Hobbit", author: "J. R. R. Tolkien" },
    { title: "The Secret Garden", author: "Frances Hodgson Burnett" },
  ];

  let displayName = $state("John");
  let dense = $state(false);
  let showEmailError = $state(false);
  let submittedFields = $state("");
  let phone = $state("");
  let orderNumber = $state("");
  let search = $state("");
  const query = $derived(search.trim().toLowerCase());
  const matchingBooks = $derived(
    BOOKS.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(query))
  );
</script>

<QDocs docDescription="A text field lets people enter a name, a number, or a short message.">
  {#snippet display()}
    <div class="input-preview surface q-pa-lg">
      <QInput label="Name" value="John Doe" filled>
        {#snippet prepend()}
          <QIcon name="person" aria-hidden="true" />
        {/snippet}
      </QInput>
    </div>
  {/snippet}

  {#snippet usage()}
    <QDocsSection title="Basic Usage">
      {#snippet sectionDescription()}
        Give the field a <code>label</code>. Start with
        <code>let displayName = $state("John")</code>. Use <code>bind:value</code> to update the character
        count as you type.
      {/snippet}
      <div class="input-example">
        <QInput
          label="Display name"
          bind:value={displayName}
          maxlength={40}
          autocomplete="nickname"
        />
        <p class="body-small text-on-surface-variant q-mt-sm">
          {displayName.length} / 40 characters
        </p>
      </div>
    </QDocsSection>

    <QDocsSection title="Input Styles">
      {#snippet sectionDescription()}
        The default field has an underline. Try <code>outlined</code>, <code>filled</code>, or
        <code>rounded</code> for a different look. Turn on <code>dense</code> to make the fields shorter.
      {/snippet}
      <div id="dense-layout" class="example-panel bg-surface-container-low q-pa-md">
        <QSwitch label="Dense fields" bind:value={dense} class="q-mb-lg" />
        <div class="field-grid q-gap-lg">
          <QInput label="Default" value="Weekend reads" {dense} />
          <QInput label="Outlined" value="Weekend reads" {dense} outlined />
          <QInput label="Filled" value="Weekend reads" {dense} filled />
          <QInput label="Rounded" value="Weekend reads" {dense} rounded />
        </div>
      </div>
    </QDocsSection>

    <QDocsSection title="Validation and Hints">
      {#snippet sectionDescription()}
        Type an incomplete email address, then press Tab. The example sets <code>error</code> and
        shows <code>errorMessage</code> in place of the <code>hint</code>. Fix the address to bring
        the hint back.
      {/snippet}
      <div class="input-example">
        <QInput
          label="Contact email"
          type="email"
          autocomplete="email"
          required
          outlined
          hint="Where should we send the confirmation?"
          error={showEmailError}
          errorMessage="Enter an email address such as name@example.com."
          onblur={(event) => (showEmailError = !event.currentTarget.validity.valid)}
          oninput={(event) => {
            if (event.currentTarget.validity.valid) {
              showEmailError = false;
            }
          }}
        />
      </div>
    </QDocsSection>

    <QDocsSection title="Native Input Attributes">
      {#snippet sectionDescription()}
        Give each field a <code>name</code> so you can read it with <code>FormData</code>. The form
        includes <code>readonly</code> fields and skips <code>disabled</code> ones. Try zero tickets
        to see how <code>min</code> works.
      {/snippet}
      <form
        class="column items-start q-gap-lg"
        onsubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          submittedFields = Array.from(fields, ([key, value]) => `${key}=${value}`).join(", ");
        }}
      >
        <div id="disabled-state" class="field-grid full-width q-gap-lg">
          <QInput label="Event" name="event" value="Book fair" readonly outlined />
          <QInput
            label="Tickets"
            name="tickets"
            type="number"
            value={2}
            hint="1 to 6 tickets"
            min={1}
            max={6}
            step={1}
            required
            outlined
          />
          <QInput label="Discount code" name="discount" value="MEMBER" disabled outlined />
        </div>
        <QBtn type="submit" variant="tonal" label="Show form data" />
        <p class="body-medium q-ma-none" role="status">
          {#if submittedFields}
            Submitted fields: <code>{submittedFields}</code>
          {/if}
        </p>
      </form>
    </QDocsSection>

    <QDocsSection title="Input Masks">
      {#snippet sectionDescription()}
        The <code>phone</code> mask adds spaces and punctuation. Use <code>unmaskedValue</code>
        to store just the digits. A form still sends the full text. For the order number,
        <code>AA-####</code> keeps two uppercase letters and four digits.
        <code>fillMask</code> shows where to type.
      {/snippet}
      <div class="field-grid q-gap-lg">
        <div>
          <QInput
            label="US phone number"
            type="tel"
            autocomplete="tel-national"
            bind:value={phone}
            mask="phone"
            unmaskedValue
            hint="Try 4155550123."
            outlined
          />
          <p class="body-small text-on-surface-variant q-mt-sm">
            Bound value: <code>{JSON.stringify(phone)}</code>
          </p>
        </div>
        <div>
          <QInput
            label="Order number"
            bind:value={orderNumber}
            mask="AA-####"
            fillMask
            hint="Try ab1234 to get AB-1234."
            outlined
          />
          <p class="body-small text-on-surface-variant q-mt-sm">
            Bound value: <code>{JSON.stringify(orderNumber)}</code>
          </p>
        </div>
      </div>
    </QDocsSection>

    <QDocsSection title="Mask Reference" noCode>
      <dl class="mask-tokens items-baseline q-gap-y-sm q-gap-x-md q-ma-none">
        <dt><code>#</code></dt>
        <dd>Digit (0–9)</dd>
        <dt><code>S</code> / <code>N</code></dt>
        <dd>Letter (A–Z or a–z) / letter or digit</dd>
        <dt><code>A</code> / <code>a</code></dt>
        <dd>Letter, converted to uppercase / lowercase</dd>
        <dt><code>X</code> / <code>x</code></dt>
        <dd>Letter or digit, with letters converted to uppercase / lowercase</dd>
      </dl>
      <p>
        The named masks are <code>date</code>, <code>datetime</code>, <code>time</code>,
        <code>fulltime</code>, <code>phone</code>, and <code>card</code>. A mask formats characters.
        Use a separate validity check for rules such as whether a date exists.
      </p>
      <p>
        Escape a token to display it literally. For example, <code>mask="\#XXXXXX"</code> keeps the
        leading <code>#</code>. In a JavaScript string, write the backslash as <code>\\</code>.
      </p>
    </QDocsSection>

    <QDocsSection title="Icons and Actions">
      {#snippet sectionDescription()}
        Use <code>prepend</code> or <code>append</code> to put an icon inside the field. Use
        <code>before</code>
        or <code>after</code> to put a button outside it. Try searching for a book by title or author.
      {/snippet}
      <div
        id="using-slots-for-icons-and-content"
        class="example-panel book-search bg-surface-container-low q-pa-md"
      >
        <QInput id="book-search" label="Search books" bind:value={search} outlined>
          {#snippet prepend()}
            <QIcon name="search" aria-hidden="true" />
          {/snippet}
          {#snippet after()}
            <QIconBtn
              type="button"
              variant="flat"
              icon="close"
              aria-label="Clear search"
              title="Clear search"
              disabled={!search}
              onclick={() => {
                search = "";
                document.getElementById("book-search")?.focus();
              }}
            />
          {/snippet}
        </QInput>
        <p class="label-medium text-on-surface-variant q-mt-md q-mb-xs" role="status">
          {#if matchingBooks.length}
            {matchingBooks.length} {matchingBooks.length === 1 ? "book" : "books"}
          {:else}
            No books found.
          {/if}
        </p>
        {#if matchingBooks.length}
          <ul role="list" aria-label="Matching books" class="q-ma-none q-pa-none">
            {#each matchingBooks as book (book.title)}
              <li
                class="flex items-baseline justify-between border-top border-outline-variant no-border-radius q-gap-sm q-py-sm"
              >
                <span class="title-small">{book.title}</span>
                <span class="body-small text-on-surface-variant">{book.author}</span>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </QDocsSection>
  {/snippet}
</QDocs>

<style>
  .input-preview,
  .example-panel {
    border-radius: 16px;
  }

  .input-preview {
    width: min(100%, 24rem);
  }

  .input-example {
    max-width: 26rem;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  }

  .book-search {
    max-width: 36rem;
  }

  .mask-tokens {
    display: grid;
    grid-template-columns: auto 1fr;
  }
</style>
