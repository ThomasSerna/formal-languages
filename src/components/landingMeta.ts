export const coverMeta = {
  title: 'Autómata · Lenguajes formales',
  icon: './simbolo.svg',
  color: '#f8f8f5',
};

// Restore the original browser chrome when leaving the cover in the same tab.
export function showLabMeta() {
  setMeta({
    title: 'Autómata · Laboratorio de lenguajes formales',
    icon: '/formal-languages/automata.svg',
    color: '#213b34',
  });
}

export function setMeta({ title, icon, color }: typeof coverMeta) {
  document.title = title;
  document.querySelector('link[rel="icon"]')?.setAttribute('href', icon);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}
