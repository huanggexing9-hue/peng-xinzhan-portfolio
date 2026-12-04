const repository = 'https://github.com/huanggexing9-hue/peng-xinzhan-portfolio';
const publicHomepage = 'https://huanggexing9-hue.github.io/peng-xinzhan-portfolio/';
const storageKey = 'pxz-portfolio-pending-upload';
const form = document.querySelector('#upload-form');
const progress = document.querySelector('#publish-progress');
const publishStatus = document.querySelector('#publish-status');
const checkButton = document.querySelector('#check-publish');
const resumeLink = document.querySelector('#resume-publish');
const editLink = document.querySelector('#edit-release');
const viewLink = document.querySelector('#view-published');
const libraryList = document.querySelector('#video-list');
const libraryStatus = document.querySelector('#library-status');
const refreshLibrary = document.querySelector('#refresh-library');
const changeDialog = document.querySelector('#change-dialog');
const uploadTag = /^work-[a-z0-9]+-[a-f0-9]{8}$/;
const changeTag = /^change-[a-z0-9]+-[a-f0-9]{8}$/;
let snapshot;
let librarySignature;
let selectedChange;

const changes = {
  replace: {
    label: '替换视频',
    instructions: '在 GitHub 附上一支新的 MP4 或 MOV，再点 Publish release。新版处理成功后会接替当前视频。',
    done: '替换已上线。原来的作品链接和排序可以继续使用。',
  },
  hide: {
    label: '从网站删除',
    instructions: '在 GitHub 点 Publish release 即可下架，无需附加文件。下架后可以在这里恢复，原始文件仍保留在 GitHub。',
    done: '已从公开作品集下架。你可以在视频列表恢复。',
  },
  restore: {
    label: '恢复上线',
    instructions: '在 GitHub 点 Publish release 即可恢复，无需附加文件。作品会回到原来的位置。',
    done: '已恢复上线。',
  },
};

function readPending() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (typeof saved?.title !== 'string') return;
    if (uploadTag.test(saved.tag)) return { ...saved, action: 'upload' };
    if (changeTag.test(saved.tag) && Object.hasOwn(changes, saved.action) && /^[a-z0-9-]+$/.test(saved.target)) return saved;
  } catch {
    // 发布不依赖浏览器存储。
  }
}

let pending = readPending();

function publicWorkUrl(id) {
  const target = encodeURIComponent(id);
  return `./?show=${target}#${target}`;
}

function releaseUrl(publication) {
  const url = new URL(`${repository}/releases/new`);
  url.searchParams.set('tag', publication.tag);
  url.searchParams.set('target', 'main');
  if (publication.action === 'upload') {
    url.searchParams.set('title', publication.title);
    url.searchParams.set('body', `作品分类：${publication.category}\n\n${publication.description}`);
  } else {
    const change = changes[publication.action];
    url.searchParams.set('title', `${change.label} · ${publication.title}`);
    url.searchParams.set('body', `作品操作：${change.label}\n目标作品：${publication.target}`);
  }
  return url.href;
}

function renderProgress() {
  if (!pending) return;
  const result = snapshot?.[pending.tag];
  const change = changes[pending.action];
  const workId = pending.target || pending.tag;
  progress.hidden = false;
  document.querySelector('#pending-title').textContent = change ? `${change.label} · ${pending.title}` : pending.title;
  resumeLink.href = releaseUrl(pending);
  editLink.href = `${repository}/releases/edit/${encodeURIComponent(pending.tag)}`;
  viewLink.href = publicWorkUrl(workId);
  resumeLink.hidden = Boolean(result);
  editLink.hidden = result?.state !== 'error';
  viewLink.hidden = result?.state !== 'published' || pending.action === 'hide';
  checkButton.textContent = change ? '检查进度' : '检查上线';

  if (result?.state === 'published') {
    publishStatus.textContent = change?.done || '已上线。新作品已添加到作品集顶部。';
  } else if (result?.state === 'hidden') {
    publishStatus.textContent = '这支视频已下架，可在视频列表恢复。';
  } else if (result?.state === 'error') {
    const previousIsLive = pending.action === 'replace' && snapshot.library?.some(work => work.id === pending.target && work.state === 'published');
    publishStatus.textContent = previousIsLive ? `${result.message}当前版本仍可观看。` : result.message;
  } else if (result?.state === 'superseded') {
    publishStatus.textContent = '作品有后续更新，请在视频列表查看当前状态。';
  } else {
    const instructions = change?.instructions || '在 GitHub 添加视频，再点 Publish release。';
    publishStatus.textContent = `${instructions}如果已发布，请等待网站部署完成。`;
  }
}

function changeButton(action, work) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = action === 'hide' ? 'library-action danger-action' : 'library-action';
  button.textContent = changes[action].label;
  button.setAttribute('aria-label', `${changes[action].label} · ${work.title}`);
  button.addEventListener('click', () => {
    selectedChange = { action, work };
    document.querySelector('#change-title').textContent = `${changes[action].label} · ${work.title}`;
    document.querySelector('#change-help').textContent = changes[action].instructions;
    changeDialog.showModal();
  });
  return button;
}

function renderLibrary(entries) {
  const stateNames = { published: '已上线', hidden: '已下架', error: '处理失败' };
  const signature = JSON.stringify(entries);
  if (signature !== librarySignature) {
    librarySignature = signature;
    libraryList.replaceChildren(...entries.map(work => {
      const row = document.createElement('li');
      row.className = 'library-row';
      const details = document.createElement('div');
      details.className = 'library-details';
      const title = document.createElement(work.state === 'published' ? 'a' : 'span');
      title.className = 'library-title';
      title.textContent = work.title;
      if (work.state === 'published') title.href = publicWorkUrl(work.id);
      const meta = document.createElement('p');
      meta.className = 'library-meta';
      const state = document.createElement('span');
      state.className = `work-state state-${work.state}`;
      state.textContent = stateNames[work.state];
      meta.append(state, work.category);
      details.append(title, meta);
      const actions = document.createElement('div');
      actions.className = 'library-actions';
      if (work.state === 'hidden') {
        actions.append(changeButton('restore', work));
      } else {
        if (work.state === 'published') actions.append(changeButton('replace', work));
        if (work.state === 'error' && uploadTag.test(work.id)) {
          const edit = document.createElement('a');
          edit.className = 'library-action';
          edit.href = `${repository}/releases/edit/${encodeURIComponent(work.id)}`;
          edit.target = '_blank';
          edit.rel = 'noopener noreferrer';
          edit.textContent = '修正附件';
          actions.append(edit);
        }
        actions.append(changeButton('hide', work));
      }
      row.append(details, actions);
      return row;
    }));
  }
  const hidden = entries.filter(work => work.state === 'hidden').length;
  libraryStatus.textContent = entries.length ? `${entries.length} 支视频${hidden ? ` · ${hidden} 支已下架` : ''}` : '暂时没有视频。';
}

async function refreshStatus() {
  if (refreshLibrary.disabled) return;
  refreshLibrary.disabled = checkButton.disabled = true;
  try {
    const response = await fetch(`upload-status.json?check=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Status unavailable');
    snapshot = await response.json();
    renderProgress();
    if (Array.isArray(snapshot.library)) renderLibrary(snapshot.library);
    else libraryStatus.textContent = '视频列表暂时不可用，请稍后刷新。';
  } catch {
    libraryStatus.textContent = '暂时无法读取视频列表，请稍后刷新。';
    if (pending) publishStatus.textContent = '暂时无法查询进度，请稍后再试。';
  } finally {
    refreshLibrary.disabled = checkButton.disabled = false;
  }
}

function beginPublication(publication) {
  pending = publication;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(pending));
  } catch {
    // 当前页面仍可查询发布进度。
  }
  renderProgress();
  window.open(resumeLink.href, '_blank', 'noopener,noreferrer');
  progress.scrollIntoView({ block: 'start' });
}

function newTag(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

const categoryInput = form.elements.category;
const categoryPresets = document.querySelector('#category-presets');
const categoryButtons = categoryPresets.querySelectorAll('button');

function updateCategorySelection() {
  const value = categoryInput.value.trim();
  for (const button of categoryButtons) {
    button.setAttribute('aria-pressed', String(button.value === value));
  }
}

for (const button of categoryButtons) {
  button.addEventListener('click', () => {
    categoryInput.value = button.value;
    updateCategorySelection();
  });
}
categoryInput.addEventListener('input', updateCategorySelection);

form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(form);
  const title = fields.get('title').trim();
  const category = fields.get('category').trim() || '剪辑与动效';
  const description = fields.get('description').trim();
  const retry = pending?.action === 'upload' && !snapshot?.[pending.tag] &&
    pending.title === title && pending.category === category && pending.description === description;
  beginPublication(retry ? pending : { action: 'upload', title, category, description, tag: newTag('work') });
});

changeDialog.querySelector('form').addEventListener('submit', event => {
  if (event.submitter?.value !== 'confirm' || !selectedChange) return;
  const { action, work } = selectedChange;
  const retry = pending?.action === action && pending.target === work.id && !snapshot?.[pending.tag];
  beginPublication(retry ? pending : { action, target: work.id, title: work.title, tag: newTag('change') });
});
changeDialog.addEventListener('close', () => { selectedChange = undefined; });

document.querySelector('#next-upload').addEventListener('click', () => {
  if (pending?.action === 'upload' && snapshot?.[pending.tag]?.state === 'published') {
    form.reset();
    updateCategorySelection();
  }
  pending = undefined;
  progress.hidden = true;
  refreshLibrary.focus();
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // 页面仍可继续处理其他作品。
  }
});

document.querySelector('#copy-public-link').addEventListener('click', async () => {
  const address = document.querySelector('#public-link');
  const message = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(publicHomepage);
    address.hidden = true;
    message.textContent = '已复制公开观看链接。';
  } catch {
    address.value = publicHomepage;
    address.hidden = false;
    address.focus();
    address.select();
    message.textContent = '请复制下方公开观看链接。';
  }
});

checkButton.addEventListener('click', refreshStatus);
refreshLibrary.addEventListener('click', refreshStatus);
window.addEventListener('focus', refreshStatus);
if (pending?.action === 'upload') {
  form.elements.title.value = pending.title;
  categoryInput.value = pending.category;
  form.elements.description.value = pending.description;
}
updateCategorySelection();
categoryPresets.hidden = false;
renderProgress();
refreshStatus();
form.querySelector('[type="submit"]').disabled = false;
