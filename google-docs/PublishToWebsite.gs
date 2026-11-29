/**
 * Fresh Brew Run Club: publish a Google Doc as a blog post.
 *
 * Paste this into a Google Doc via Extensions > Apps Script. It adds a "Website" menu:
 *   - Connect to GitHub (one time): stores your GitHub token privately in your Google account
 *   - Publish post: converts the doc to a blog post and publishes it (site updates in ~1 minute)
 *   - Save as draft: same, but hidden from the site until you publish
 *
 * The doc's name becomes the post title. Images in the doc are uploaded with the post,
 * and the first image becomes the thumbnail. Publishing again updates the same post.
 */

const REPO = 'FreshBrewRunClub/FBRCwebsite';
const BRANCH = 'main';
const POSTS_DIR = 'src/content/posts';
const IMAGES_DIR = 'public/images/uploads';
const IMAGES_URL = '/images/uploads';

function onOpen() {
  DocumentApp.getUi()
    .createMenu('Website')
    .addItem('Publish post', 'publishPost')
    .addItem('Save as draft', 'saveDraft')
    .addSeparator()
    .addItem('Connect to GitHub (one time)', 'connectGitHub')
    .addToUi();
}

function connectGitHub() {
  const ui = DocumentApp.getUi();
  const res = ui.prompt('Connect to GitHub',
    'Paste your GitHub fine-grained token (Contents: read and write on FBRCwebsite). It is stored privately in your Google account.',
    ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const token = res.getResponseText().trim();
  if (!token) return;
  PropertiesService.getUserProperties().setProperty('GH_TOKEN', token);
  // Quick check that the token works for this repo.
  const check = gh_('GET', `/repos/${REPO}`, null, true);
  ui.alert(check ? 'Connected. You can now use Website > Publish post.' : 'That token could not reach the repo. Check its permissions and try again.');
}

function publishPost() { publish_(false); }
function saveDraft() { publish_(true); }

function publish_(draft) {
  const ui = DocumentApp.getUi();
  if (!PropertiesService.getUserProperties().getProperty('GH_TOKEN')) {
    ui.alert('Run Website > Connect to GitHub first.');
    return;
  }
  const doc = DocumentApp.getActiveDocument();
  const id = doc.getId();
  const title = doc.getName().trim();
  const props = PropertiesService.getDocumentProperties();

  // Keep the same address and date when republishing.
  let slug = props.getProperty('slug');
  let date = props.getProperty('date');
  if (!slug) slug = slugify_(title);
  if (!date) date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  // Export the doc as Markdown (same as File > Download > Markdown).
  DriveApp.getFileById(id); // makes Apps Script request Drive access, needed for the export
  const resp = UrlFetchApp.fetch(`https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=text/markdown`, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true,
  });
  if (resp.getResponseCode() !== 200) {
    ui.alert('Could not export this doc as Markdown: ' + resp.getContentText().slice(0, 300));
    return;
  }
  let md = resp.getContentText();

  // Images come embedded at the bottom as: [image1]: <data:image/png;base64,....>
  const images = {};
  md = md.replace(/^\[(image\d+)\]:\s*<data:image\/(\w+);base64,([^>]+)>\s*$/gm, (_m, ref, ext, data) => {
    images[ref] = { ext: ext === 'jpeg' ? 'jpg' : ext, data };
    return '';
  });
  let cover = '';
  let n = 0;
  for (const ref of Object.keys(images)) {
    n++;
    const img = images[ref];
    const name = `${slug}-${n}.${img.ext}`;
    putFile_(`${IMAGES_DIR}/${name}`, img.data, `Image for "${title}"`);
    const url = `${IMAGES_URL}/${name}`;
    if (!cover) cover = url;
    md = md.split(`![][${ref}]`).join(`![](${url})`);
  }

  // Drop a leading heading that just repeats the title.
  md = md.replace(/^\s*#\s+(.+)\n/, (m, h) => h.replace(/\\/g, '').trim().toLowerCase() === title.toLowerCase() ? '' : m);
  md = md.trim() + '\n';

  const fm = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `date: ${date}`,
    cover ? `cover: ${JSON.stringify(cover)}` : null,
    'tags: []',
    `draft: ${draft}`,
    '---',
    '',
  ].filter(l => l !== null).join('\n');

  const path = `${POSTS_DIR}/${slug}.md`;
  putFile_(path, Utilities.base64Encode(Utilities.newBlob(fm + '\n' + md).getBytes()),
    `${draft ? 'Draft' : 'Publish'}: ${title}`);

  props.setProperty('slug', slug);
  props.setProperty('date', date);
  ui.alert(draft
    ? 'Saved as a draft. It will not show on the site until you choose Publish post.'
    : `Published! Your post will be live in about a minute at /blog/${slug}/`);
}

// Create or update a file in the repo. content must be base64.
function putFile_(path, content, message) {
  const existing = gh_('GET', `/repos/${REPO}/contents/${encodeURI(path)}?ref=${BRANCH}`, null, true);
  const body = { message, content, branch: BRANCH };
  if (existing && existing.sha) body.sha = existing.sha;
  gh_('PUT', `/repos/${REPO}/contents/${encodeURI(path)}`, body, false);
}

function gh_(method, url, body, allowMissing) {
  const token = PropertiesService.getUserProperties().getProperty('GH_TOKEN');
  const resp = UrlFetchApp.fetch('https://api.github.com' + url, {
    method: method.toLowerCase(),
    contentType: 'application/json',
    payload: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    muteHttpExceptions: true,
  });
  const code = resp.getResponseCode();
  if (code >= 200 && code < 300) return JSON.parse(resp.getContentText() || '{}');
  if (allowMissing) return null;
  throw new Error(`GitHub ${method} ${url} failed (${code}): ${resp.getContentText().slice(0, 300)}`);
}

function slugify_(s) {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';
}
