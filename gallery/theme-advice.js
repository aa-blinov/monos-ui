/**
 * The words under the theme builder's Fix contrast button. `fixTheme` only
 * moves the inks, so when it cannot help, the advice depends on which rules
 * fail: an ink rule means the surfaces are too far apart for any ink, and a
 * signal rule means a signal colour has to change, which the fix never does.
 */

// The rules an ink colour takes part in; every other rule is about a signal.
const INK_RULES = new Set(['text', 'control', 'icon', 'pressed']);

const isInkFailure = (check) =>
  !check.pass && (INK_RULES.has(check.rule) || (check.rule === 'button' && check.label === 'primary button text'));

export function fixAdvice(report, fixedFailures) {
  if (report.pass || report.invalid.length) {
    return 'Fix contrast moves the ink ramp, keeping its hue, until the text rules pass. Two signals of the same colour are left for you.';
  }
  if (fixedFailures < report.failures) {
    return `Fix contrast would leave ${fixedFailures} failing ${fixedFailures === 1 ? 'check' : 'checks'} instead of ${report.failures}.`;
  }
  if (report.results.some(isInkFailure)) {
    return 'Fix contrast cannot improve these colours: no shade of the inks clears the page, the card and the pressed surface together. Bring those surfaces closer in lightness.';
  }
  const failing = report.results.filter((check) => !check.pass);
  const reasons = [];
  if (failing.some((check) => check.rule === 'distinct')) reasons.push('two signals share a colour');
  if (failing.some((check) => check.rule !== 'distinct')) {
    reasons.push('a signal cannot reach its contrast as a word, on the danger button or as a chart series');
  }
  return `Fix contrast only moves the inks, and the failing checks are about the signal colours: ${reasons.join(', and ')}. Change those signals.`;
}
