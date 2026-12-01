const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');

menuToggle?.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  nav?.classList.toggle('is-open', open);
});

nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Open navigation');
}));

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

document.querySelector('.trailer-trigger')?.addEventListener('click', (event) => {
  const button = event.currentTarget;
  const note = document.getElementById('media-note');
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  if (note) note.hidden = expanded;
  if (!expanded) {
    const video = note?.querySelector('video');
    const source = video?.querySelector('source');
    if (video && source && !source.src) {
      source.src = source.dataset.src;
      video.poster = 'assets/images/mismatch-sniper/gameplay-boss-round.jpg';
      video.load();
    }
  }
});

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const accessApi = document.querySelector('meta[name="demo-access-api"]')?.content.trim().replace(/\/$/, '') || '';
const accessDestinations = {
  'mismatch-sniper': '/mismatch-sniper',
  'peculiar-turtle-rooms': '/peculiar-turtle-room',
};

document.querySelectorAll('.demo-access-form').forEach((form) => {
  const fallback = form.parentElement?.querySelector('.demo-request-fallback');
  const button = form.querySelector('button[type="submit"]');
  const codeInput = form.querySelector('input[name="code"]');
  const feedback = form.querySelector('.access-feedback');

  if (!accessApi) return;
  form.hidden = false;
  if (fallback) fallback.hidden = true;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const game = form.dataset.demoGame;
    if (!accessDestinations[game] || !codeInput || !button || !feedback) return;

    button.disabled = true;
    feedback.textContent = 'Checking your invite…';
    feedback.dataset.state = 'pending';

    try {
      const response = await fetch(`${accessApi}/access/${game}`, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeInput.value }),
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && typeof result.redirect === 'string') {
        const destination = new URL(result.redirect);
        if (destination.origin !== 'https://playeyesr.itch.io' || destination.pathname !== accessDestinations[game]) {
          throw new Error('The demo destination could not be verified. Please contact the studio.');
        }
        feedback.textContent = 'Invite verified. Opening itch.io…';
        feedback.dataset.state = 'success';
        window.location.assign(destination.href);
        return;
      }

      feedback.textContent = response.status === 429
        ? 'Too many attempts. Wait a minute, then try again.'
        : result.error || 'We could not verify that invite. Please try again.';
      feedback.dataset.state = 'error';
      codeInput.value = '';
    } catch (error) {
      feedback.textContent = error instanceof TypeError
        ? 'Demo access is temporarily unavailable. Please try again later.'
        : error.message;
      feedback.dataset.state = 'error';
    } finally {
      button.disabled = false;
    }
  });
});
