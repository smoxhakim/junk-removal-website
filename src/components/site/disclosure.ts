/** The parts of a <details> element the dismiss behaviour needs. */
export type Disclosure = EventTarget & {
  open: boolean;
  contains(node: Node | null): boolean;
  querySelector(selector: 'summary'): { focus(): void } | null;
};

/**
 * Closes an open <details> menu when:
 * - Escape is pressed inside it (unless already handled); focus returns to its summary,
 * - focus moves to an element outside it,
 * - a link inside it is clicked (including a link to the current page),
 * - a pointer is pressed outside it (listened for on `doc`).
 * Returns the cleanup function.
 */
export function bindDisclosureDismiss(disclosure: Disclosure, doc: EventTarget): () => void {
  const onKeyDown = (event: Event) => {
    if ((event as KeyboardEvent).key !== 'Escape' || event.defaultPrevented || !disclosure.open) return;
    disclosure.open = false;
    disclosure.querySelector('summary')?.focus();
  };
  const onFocusOut = (event: Event) => {
    // Only when focus moves to another element outside. A blur to nowhere (null)
    // is ignored: Safari blurs on mousedown before a link click, and closing then
    // would swallow the click. Pointer presses outside are handled below.
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (disclosure.open && next && !disclosure.contains(next)) disclosure.open = false;
  };
  const onClick = (event: Event) => {
    const target = event.target as Element | null;
    if (disclosure.open && target?.closest?.('a')) disclosure.open = false;
  };
  const onPointerDown = (event: Event) => {
    if (disclosure.open && !disclosure.contains(event.target as Node | null)) disclosure.open = false;
  };

  disclosure.addEventListener('keydown', onKeyDown);
  disclosure.addEventListener('focusout', onFocusOut);
  disclosure.addEventListener('click', onClick);
  doc.addEventListener('pointerdown', onPointerDown);
  return () => {
    disclosure.removeEventListener('keydown', onKeyDown);
    disclosure.removeEventListener('focusout', onFocusOut);
    disclosure.removeEventListener('click', onClick);
    doc.removeEventListener('pointerdown', onPointerDown);
  };
}
