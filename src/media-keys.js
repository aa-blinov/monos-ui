/**
 * The keyboard shortcuts both players answer, the ones people already know
 * from video sites: Space or K plays and pauses, the arrows seek five seconds
 * and change volume, J and L seek ten, M mutes, Home and End jump, a digit
 * jumps to that tenth. F and C are passed to the player (full screen and
 * captions) through `extra`. Internal.
 *
 * A key aimed at a control that already owns it is left alone: the seek bar
 * keeps its arrows, a button its Space and Enter, a menu its letters.
 */
export function handleMediaKey(event, media, extra = {}) {
  if (!media || event.metaKey || event.ctrlKey || event.altKey) return false;
  const target = event.target;
  const tag = target?.tagName;
  const isRange = tag === 'INPUT' && target.type === 'range';
  const inMenu = target?.closest?.('[role="menu"], [role="dialog"]');
  if (inMenu || (tag === 'INPUT' && !isRange) || tag === 'TEXTAREA' || tag === 'SELECT') return false;
  const onButton = tag === 'BUTTON' || target?.getAttribute?.('role') === 'button';
  const key = event.key;
  const lower = key.length === 1 ? key.toLowerCase() : key;
  const seekTo = (time) => {
    const end = Number.isFinite(media.duration) ? media.duration : time;
    media.currentTime = Math.max(0, Math.min(end, time));
  };
  const toggle = () => {
    if (media.paused) void media.play()?.catch?.(() => {});
    else media.pause();
  };

  if ((key === ' ' && !onButton) || lower === 'k') toggle();
  else if (key === 'ArrowLeft' && !isRange) seekTo(media.currentTime - 5);
  else if (key === 'ArrowRight' && !isRange) seekTo(media.currentTime + 5);
  else if (lower === 'j') seekTo(media.currentTime - 10);
  else if (lower === 'l') seekTo(media.currentTime + 10);
  else if (key === 'ArrowUp' && !isRange) media.volume = Math.min(1, media.volume + 0.1);
  else if (key === 'ArrowDown' && !isRange) media.volume = Math.max(0, media.volume - 0.1);
  else if (lower === 'm') media.muted = !media.muted;
  else if (key === 'Home' && !isRange) seekTo(0);
  else if (key === 'End' && !isRange) seekTo(media.duration);
  else if (/^[0-9]$/.test(key) && Number.isFinite(media.duration)) seekTo((media.duration * Number(key)) / 10);
  else if (lower === 'f' && extra.fullscreen) extra.fullscreen();
  else if (lower === 'c' && extra.captions) extra.captions();
  else return false;
  event.preventDefault();
  return true;
}
