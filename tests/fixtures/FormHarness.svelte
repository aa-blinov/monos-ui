<script>
  import Checkbox from '../../src/components/Checkbox.svelte';
  import ColorPicker from '../../src/components/ColorPicker.svelte';
  import Combobox from '../../src/components/Combobox.svelte';
  import DatePicker from '../../src/components/DatePicker.svelte';
  import DateRangePicker from '../../src/components/DateRangePicker.svelte';
  import MultiSelect from '../../src/components/MultiSelect.svelte';
  import NumberField from '../../src/components/NumberField.svelte';
  import PinInput from '../../src/components/PinInput.svelte';
  import Rating from '../../src/components/Rating.svelte';
  import Select from '../../src/components/Select.svelte';
  import Slider from '../../src/components/Slider.svelte';
  import Switch from '../../src/components/Switch.svelte';
  import TagInput from '../../src/components/TagInput.svelte';
  import TimePicker from '../../src/components/TimePicker.svelte';

  const options = [
    { value: 'work', label: 'Work' },
    { value: 'home', label: 'Home' },
  ];
</script>

<form data-testid="form">
  <Select name="folder" label="Folder" value="work" {options} />
  <Combobox name="owner" label="Owner" value="home" {options} />
  <MultiSelect name="labels" label="Labels" values={['work', 'home']} {options} />
  <DatePicker name="due" label="Due" value="2026-03-10" />
  <DateRangePicker name="trip" label="Trip" value={{ start: '2026-03-01', end: '2026-03-05' }} />
  <ColorPicker
    name="tint"
    label="Tint"
    value="var(--ui-accent)"
    swatches={[{ value: 'var(--ui-accent)', label: 'Accent' }]}
  />
  <Rating name="score" label="Score" value={4} />
  <TagInput name="tags" label="Tags" tags={['garden', 'spring']} />
  <Switch name="sync" checked>Sync</Switch>
  <Switch name="share">Share</Switch>
  <Slider name="size" label="Size" value={14} min={8} max={24} />
  <NumberField name="count" label="Count" value={1234567} locale="en-US" />
  <TimePicker name="at" label="At" value="21:30" locale="en-US" />
  <PinInput name="pin" label="Pin" length={4} value="1234" disabled />
  <Checkbox name="agree" checked>Agree</Checkbox>
  <Checkbox name="news">News</Checkbox>
</form>
