export const ShortcutGuard = (target: EventTarget | null) => {
  const active = document.activeElement;

  const inInertTree = (element: EventTarget | null) =>
    element instanceof Element && element.closest(`[inert]`) !== null;

  return (
    document.querySelector(`dialog[open], [role="dialog"][aria-modal="true"]`) !== null ||
    inInertTree(target) ||
    inInertTree(active)
  );
};
