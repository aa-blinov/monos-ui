/**
 * The order overlays opened in, shared by every overlay that answers Escape:
 * Modal, Drawer, BottomSheet, CommandPalette and Popover. Escape closes only the top one, so a
 * DatePicker inside a Modal over a Drawer takes one Escape per layer instead
 * of all three at once. Tab is held by the top modal one: a popover open
 * inside a dialog does not free Tab from the dialog.
 */
const stack = [];

export function openOverlay(token, { modal = false } = {}) {
  if (!stack.some((entry) => entry.token === token)) stack.push({ token, modal });
}

export function closeOverlay(token) {
  const at = stack.findIndex((entry) => entry.token === token);
  if (at >= 0) stack.splice(at, 1);
}

export function isTopOverlay(token) {
  return stack[stack.length - 1]?.token === token;
}

export function isTopModal(token) {
  const modals = stack.filter((entry) => entry.modal);
  return modals[modals.length - 1]?.token === token;
}
