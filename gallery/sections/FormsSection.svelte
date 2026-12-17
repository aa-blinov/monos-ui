<script>
  import { locale } from '../locale.js';
  import {
    Combobox,
    CurrencyField,
    DatePicker,
    Fieldset,
    FileUpload,
    FormField,
    MultiSelect,
    PhoneField,
    RangeSlider,
    Slider,
    TransferList,
    Button,
    Checkbox,
    ErrorSummary,
    MaskedField,
    PasswordField,
    TextField,
    createForm,
    email,
    match,
    minLength,
    required,
  } from '../../src/index.js';

  let budget = 1250;
  let phoneCountry = 'US';
  let phoneValue = '5550192834';
  const roleItems = [
    { value: 'read', label: 'Read notes' },
    { value: 'write', label: 'Edit notes' },
    { value: 'share', label: 'Share links' },
    { value: 'export', label: 'Export archives' },
    { value: 'billing', label: 'Manage billing' },
    { value: 'admin', label: 'Workspace admin' },
  ];
  let selectedRoles = ['read', 'write'];

  // A sign-up form: rules, a summary that takes focus after a failed submit,
  // errors that clear as they are fixed, and a server that refuses one address.
  const signup = createForm({
    initial: { name: '', email: '', phone: null, password: '', confirm: '', terms: false },
    rules: {
      name: required('Enter your name.'),
      email: [required('Enter your email address.'), email()],
      phone: (value) => (value && String(value).length < 10 ? 'Enter all ten digits of the phone number.' : ''),
      password: [required('Create a password.'), minLength(10, (n) => `Use at least ${n} characters.`)],
      confirm: [required('Enter the password again.'), match('password', 'The two passwords do not match.')],
      terms: required('Agree to the terms to continue.'),
    },
    // Prefixed ids: the gallery is one long page with other forms on it.
    idFor: (name) => `signup-${name}`,
  });
  const { values: signupValues, errors: signupErrors, submitting: signupSubmitting } = signup;
  let signedUp = '';

  async function createAccount(data) {
    signedUp = '';
    // A pretend server: one address is taken, so the answer comes back as a field error.
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (data.email.trim().toLowerCase() === 'taken@example.com') {
      return { errors: { email: 'That email address already has an account. Sign in instead.' } };
    }
    signedUp = `Account created for ${data.name}.`;
    signup.reset();
    return null;
  }

  let comboFolder = 'home';
  let tags = ['design'];
  let dueDate = '2024-03-15';
  let quietHours = 22;
  let uploads = [];
  let wordRange = [300, 1200];

  const folderOptions = [
    { value: 'inbox', label: 'Inbox' },
    { value: 'home', label: 'Home' },
    { value: 'work', label: 'Work' },
    { value: 'archive', label: 'Archive' },
  ];

  const tagOptions = [
    { value: 'design', label: 'Design' },
    { value: 'paper', label: 'Paper' },
    { value: 'code', label: 'Code' },
    { value: 'reading', label: 'Reading' },
  ];

  const quietFormat = (value) => `${String(value).padStart(2, '0')}:00`;
</script>

<section id="forms" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Form controls</h2>
  <p class="mt-1 text-xs text-ink-soft">
    Search, multiple values, a drawn calendar, a native slider and a drop zone. All controlled; no hidden state.
  </p>
  <div class="mt-4 grid gap-6 md:grid-cols-2">
    <Combobox label="Folder" options={folderOptions} bind:value={comboFolder} hint="Type to filter the list" />
    <MultiSelect label="Tags" options={tagOptions} bind:values={tags} hint="Backspace removes the last tag" />
    <DatePicker locale={$locale} label="Due date" bind:value={dueDate} hint="The calendar is drawn by the kit" />
    <FormField label="Quiet hours" forId="quiet-hours">
      <Slider
        id="quiet-hours"
        label=""
        bind:value={quietHours}
        min={18}
        max={23}
        step={1}
        format={quietFormat}
        hint="No notifications after this time"
      />
    </FormField>
    <RangeSlider
      label="Note length"
      bind:value={wordRange}
      min={0}
      max={3000}
      step={50}
      minDistance={100}
      minLabel="Fewest words"
      maxLabel="Most words"
      format={(words) => `${words} words`}
      hint="Two thumbs; they never cross"
    />
    <Fieldset legend="Attachments" hint="Files stay on this device until sync" class="md:col-span-2">
      <FileUpload
        label="Drop files here"
        chooseLabel="Choose files"
        bind:files={uploads}
        hint="Markdown and images are fine"
      />
    </Fieldset>
  </div>

  <div class="mt-10 max-w-xl">
    <h3 class="text-sm font-bold">Validation and an error summary</h3>
    <p class="mt-1 text-xs text-ink-soft">
      Submit it empty: the summary takes focus and each line links to its field. Errors clear as they are fixed. The
      address taken@example.com comes back from the pretend server as a field error.
    </p>
    <form class="mt-4 space-y-5" method="post" action="#forms" use:signup.enhance={createAccount}>
      <ErrorSummary form={signup} />
      <TextField
        id="signup-name"
        name="name"
        label="Name"
        autocomplete="name"
        bind:value={$signupValues.name}
        error={$signupErrors.name || ''}
      />
      <TextField
        id="signup-email"
        name="email"
        type="email"
        label="Email"
        autocomplete="email"
        bind:value={$signupValues.email}
        error={$signupErrors.email || ''}
      />
      <MaskedField
        id="signup-phone"
        name="phone"
        label="Phone (optional)"
        mask="(999) 999-9999"
        autocomplete="tel-national"
        bind:value={$signupValues.phone}
        error={$signupErrors.phone || ''}
      />
      <PasswordField
        id="signup-password"
        name="password"
        label="Password"
        autocomplete="new-password"
        strength
        hint="At least ten characters"
        bind:value={$signupValues.password}
        error={$signupErrors.password || ''}
      />
      <PasswordField
        id="signup-confirm"
        name="confirm"
        label="Repeat password"
        autocomplete="new-password"
        bind:value={$signupValues.confirm}
        error={$signupErrors.confirm || ''}
      />
      <div>
        <Checkbox
          id="signup-terms"
          name="terms"
          bind:checked={$signupValues.terms}
          aria-invalid={$signupErrors.terms ? 'true' : undefined}
          aria-describedby={$signupErrors.terms ? 'signup-terms-error' : undefined}>I agree to the terms</Checkbox
        >
        {#if $signupErrors.terms}
          <p id="signup-terms-error" class="mt-1.5 text-xs text-danger-text"><bdi>{$signupErrors.terms}</bdi></p>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={$signupSubmitting} loadingLabel="Creating account">Create account</Button>
        <Button type="button" variant="ghost" on:click={() => ((signedUp = ''), signup.reset())}>Clear</Button>
      </div>
      <p class="text-xs text-success-text" aria-live="polite">{signedUp}</p>
    </form>
  </div>

  <div class="mt-10 grid gap-6 md:grid-cols-2">
    <CurrencyField
      label="Monthly budget"
      bind:value={budget}
      currency="USD"
      symbol="$"
      locale={$locale}
      variant="boxed"
      hint="Formatted on blur, stored as a number."
    />
    <PhoneField
      label="Phone number"
      bind:country={phoneCountry}
      bind:value={phoneValue}
      variant="boxed"
      hint="Country dial code + grouped local digits."
    />
  </div>

  <div class="mt-8">
    <p class="mb-3 text-whisper uppercase tracking-widest text-ink-faint">TransferList</p>
    <TransferList
      items={roleItems}
      bind:value={selectedRoles}
      availableTitle="Available permissions"
      chosenTitle="Assigned permissions"
    />
  </div>
</section>
