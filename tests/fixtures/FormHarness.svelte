<script>
  import ColorPicker from '../../src/components/ColorPicker.svelte';
  import Combobox from '../../src/components/Combobox.svelte';
  import DatePicker from '../../src/components/DatePicker.svelte';
  import DateRangePicker from '../../src/components/DateRangePicker.svelte';
  import MultiSelect from '../../src/components/MultiSelect.svelte';
  import Rating from '../../src/components/Rating.svelte';
  import Select from '../../src/components/Select.svelte';
  import Slider from '../../src/components/Slider.svelte';
  import Switch from '../../src/components/Switch.svelte';
  import TagInput from '../../src/components/TagInput.svelte';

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
</form>
