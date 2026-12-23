const NAV_HEIGHT = 60;

/** Con `auto` decide el CSS, que anima solo si no se pidió reducir movimiento. */
export function scrollToSection(id: string, behavior: ScrollBehavior = 'auto'): void {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT;
  window.scrollTo({ top, behavior });
}
