/**
 * Tells the visitor to reload when a script of the site does not load. Without it they see a blank map and dead buttons.
 * This can happen for a few seconds after a release, or on a poor connection.
 *
 * It runs as a plain inline script, because nothing that depends on the failed files can show the message.
 */
export const LOAD_FAILURE_ID = 'load-failure';

export const LOAD_FAILURE_TEXT = {
  en: { message: 'The atlas did not load fully. Reload the page to try again.', button: 'Reload' },
  ru: { message: 'Атлас загрузился не полностью. Обновите страницу, чтобы попробовать ещё раз.', button: 'Обновить' },
  kk: { message: 'Атлас толық жүктелмеді. Қайталап көру үшін бетті жаңартыңыз.', button: 'Жаңарту' },
};

/** How long after the page has loaded the app may take to start before the message is shown. */
const START_LIMIT_MS = 8000;

export const LOAD_FAILURE_SCRIPT = `(function () {
  var texts = ${JSON.stringify(LOAD_FAILURE_TEXT)};
  var ours = function (url) { return /\\/_next\\/static\\/.+\\.js/.test(url || ''); };
  var show = function () {
    if (document.getElementById('${LOAD_FAILURE_ID}')) return;
    if (!document.body) { document.addEventListener('DOMContentLoaded', show); return; }
    var lang = 'en';
    try { lang = localStorage.getItem('kz-landslide-language') || 'en'; } catch (e) {}
    var text = texts[lang] || texts.en;
    var box = document.createElement('div');
    box.id = '${LOAD_FAILURE_ID}';
    box.setAttribute('role', 'alert');
    var message = document.createElement('p');
    message.textContent = text.message;
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = text.button;
    box.appendChild(message);
    box.appendChild(button);
    document.body.appendChild(box);
    // Listen on the window, before React: while it waits for the missing file it stops clicks from reaching the button.
    window.addEventListener('click', function (event) { if (event.target === button) location.reload(); }, true);
  };
  window.addEventListener('error', function (event) {
    var el = event.target;
    if (el && el.tagName === 'SCRIPT' && ours(el.src)) show();
  }, true);
  // A script can fail before this one runs, so also check that the app has started.
  window.addEventListener('load', function () {
    setTimeout(function () { if (!window.__atlasStarted) show(); }, ${START_LIMIT_MS});
  });
})();`;

/** Called once the app runs. A message shown only because the start was slow is taken away. */
export function markAtlasStarted(): void {
  (window as unknown as { __atlasStarted?: boolean }).__atlasStarted = true;
  document.getElementById(LOAD_FAILURE_ID)?.remove();
}
