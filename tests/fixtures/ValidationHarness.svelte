<script>
  // A small real form: two text fields, a radio group in a fieldset, an
  // ErrorSummary on the form when `summary` is set, and the enhance action.
  import ErrorSummary from '../../src/components/ErrorSummary.svelte';
  import TextField from '../../src/components/TextField.svelte';
  import { createForm, email, required } from '../../src/form.js';

  export let summary = true;
  export let onSubmit = undefined;
  export let validateOn = 'blur';

  export const form = createForm({
    initial: { name: '', email: '', plan: '' },
    rules: {
      // Declared out of page order on purpose: the summary and focus follow the page.
      plan: required('Choose a plan.'),
      email: [required('Enter your email.'), email()],
      name: required('Enter your name.'),
    },
    validateOn,
  });
  const { values, errors } = form;
</script>

<form use:form.enhance={onSubmit}>
  {#if summary}
    <ErrorSummary {form} />
  {/if}
  <TextField id="name" name="name" label="Name" bind:value={$values.name} error={$errors.name || ''} />
  <TextField id="email" name="email" label="Email" bind:value={$values.email} error={$errors.email || ''} />
  <fieldset id="plan">
    <legend>Plan</legend>
    <label><input type="radio" name="plan" value="free" bind:group={$values.plan} /> Free</label>
    <label><input type="radio" name="plan" value="pro" bind:group={$values.plan} /> Pro</label>
  </fieldset>
  <button type="submit">Create account</button>
</form>
