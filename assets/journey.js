// The Journey So Far: each milestone opens on its own and closes the one before it.
const toggles = [...document.querySelectorAll('.journey__toggle')];

for (const toggle of toggles) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    for (const other of toggles) other.setAttribute('aria-expanded', String(open && other === toggle));
  });
}
