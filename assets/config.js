/* Brophy Aviators - the three addresses the site depends on, in one place.
 *
 * DATA_URL: the kiosk's live numbers. 'data.json' reads the file next to
 * index.html (what GitHub Pages serves once this site is deployed into the
 * brophy-aviators repo, where the kiosk rewrites it every 15 minutes).
 * To run this site somewhere else against the live numbers, set it to
 * 'https://elmagoct.github.io/brophy-aviators/data.json'.
 */
window.BA_CONFIG = {
  DATA_URL: 'data.json',
  JOIN_URL: 'https://forms.gle/XQv9fGLGWvsgWXJi9',
  POSTERS_URL: 'posters/',
  /* the private server behind "Sign in" (repo brophy-aviators-api); '' = no sign-in */
  API_URL: 'https://sunny-torte-edd86d.netlify.app',
  REFRESH_MS: 5 * 60 * 1000
};
