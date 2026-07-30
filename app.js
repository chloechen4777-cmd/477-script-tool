const LS_BRIEFS = 'ibd_briefs';
const LS_SETTINGS = 'ibd_settings';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

let briefs = loadBriefs();
let settings = loadSettings();

function loadBriefs() {
  try { return JSON.parse(localStorage.getItem(LS_BRIEFS) || '[]'); }
  catch { return []; }
}

function saveBriefs() {
  localStorage.setItem(LS_BRIEFS, JSON.stringify(briefs));
}

function loadSettings() {
  try { return JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}'); }
  catch { return {}; }
}

function saveSettings() {
  localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
}

function renderBriefs() {
  const list = $('#brief-list');
  const select = $('#brief-select');
  list.innerHTML = '';
  select.innerHTML = '<option value="">选择项目 Brief…</option>';

  if (!briefs.length) {
    list.innerHTML = '<div class="empty-state">还没有项目 Brief<br>点击右上角「新建」添加</div>';
    return;
  }

  briefs.forEach((b) => {
    const isSelected = select.value === b.id;
    const item = document.createElement('div');
    item.className = `brief-item ${isSelected ? 'active' : ''}`;
    item.dataset.id = b.id;
    item.innerHTML = `
      <div class="brief-title">${escapeHtml(b.title)}</div>
      <div class="brief-meta">${new Date(b.updatedAt).toLocaleString('zh-CN')}</div>
      <div class="brief-actions">
        <button class="btn btn-sm btn-ghost edit-brief">编辑</button>
        <button class="btn btn-sm btn-ghost delete-brief" style="color:var(--danger)">删除</button>
      </div>
    `;
    item.querySelector('.brief-title').addEventListener('click', () => selectBrief(b.id));
    item.querySelector('.edit-brief').addEventListener('click', (e) => { e.stopPropagation(); openBriefModal(b.id); });
    item.querySelector('.delete-brief').addEventListener('click', (e) => { e.stopPropagation(); deleteBrief(b.id); });
    list.appendChild(item);

    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = b.title;
    select.appendChild(opt);
  });

  if (select.value) selectBrief(select.value);
}

function selectBrief(id) {
  $('#brief-select').value = id;
  $$('.brief-item').forEach((el) => el.classList.toggle('active', el.dataset.id === id));
}

function deleteBrief(id) {
  if (!confirm('确定删除这个项目 Brief 吗？')) return;
  briefs = briefs.filter((b) => b.id !== id);
  saveBriefs();
  renderBriefs();
}

function openBriefModal(id = null) {
  const modal = $('#brief-modal');
  const title = $('#brief-modal-title');
  const idInput = $('#brief-id');
  const titleInput = $('#brief-title');
  const contentInput = $('#brief-content');

  if (id) {
    const b = briefs.find((x) => x.id === id);
    title.textContent = '编辑项目 Brief';
    idInput.value = b.id;
    titleInput.value = b.title;
    contentInput.value = b.content;
  } else {
    title.textContent = '新建项目 Brief';
    idInput.value = '';
    titleInput.value = '';
    contentInput.value = '';
  }
  modal.classList.remove('hidden');

  // Bind file upload inside modal each time it opens so the target textarea exists.
  bindFileUpload('#upload-brief', '#brief-file', '#brief-content', (file, text) => {
    if (!titleInput.value.trim()) {
      // Use filename without extension as default title
      titleInput.value = file.name.replace(/\.[^/.]+$/, '');
    }
  });
}

function closeBriefModal() {
  $('#brief-modal').classList.add('hidden');
}

function saveBriefFromModal() {
  const id = $('#brief-id').value || crypto.randomUUID();
  const title = $('#brief-title').value.trim();
  const content = $('#brief-content').value.trim();
  if (!title || !content) {
    alert('请填写项目名称和 Brief 内容');
    return;
  }
  const now = Date.now();
  const existing = briefs.find((b) => b.id === id);
  if (existing) {
    existing.title = title;
    existing.content = content;
    existing.updatedAt = now;
  } else {
    briefs.push({ id, title, content, createdAt: now, updatedAt: now });
  }
  saveBriefs();
  closeBriefModal();
  renderBriefs();
  selectBrief(id);
}

function openSettings() {
  $('#settings-modal').classList.remove('hidden');
  $('#api-url').value = settings.url || '';
  $('#api-key').value = settings.key || '';
  $('#api-model').value = settings.model || '';
}

function closeSettingsModal() {
  $('#settings-modal').classList.add('hidden');
}

function saveSettingsFromModal() {
  settings = {
    url: $('#api-url').value.trim(),
    key: $('#api-key').value.trim(),
    model: $('#api-model').value.trim(),
  };
  saveSettings();
  closeSettingsModal();
}

function escapeHtml(str) {
  return (str || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---------------- File upload helpers ----------------

function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });
}

async function readDocxFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

async function readPdfFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item) => item.str).join(' ') + '\n\n';
  }
  return text.trim();
}

async function extractFileText(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md')) {
    return await readTextFile(file);
  }
  if (name.endsWith('.docx')) {
    return await readDocxFile(file);
  }
  if (name.endsWith('.pdf')) {
    return await readPdfFile(file);
  }
  throw new Error('不支持的文件格式，请上传 txt / md / docx / pdf');
}

function bindFileUpload(buttonId, inputId, targetId, onLoad) {
  const btn = $(buttonId);
  const input = $(inputId);
  if (!btn || !input) return;
  btn.addEventListener('click', () => input.click());
  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await extractFileText(file);
      const target = $(targetId);
      target.value = text;
      if (onLoad) onLoad(file, text);
    } catch (err) {
      alert('读取文件失败：' + err.message);
    } finally {
      input.value = '';
    }
  });
}

function setLoading(btn, loading) {
  if (loading) {
    btn.disabled = true;
    btn.dataset.original = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span> 处理中…';
  } else {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.original;
  }
}

async function callDirectApi(messages, temperature) {
  const url = settings.url.replace(/\/$/, '') + '/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.key}`,
    },
    body: JSON.stringify({
      model: settings.model || 'gpt-4o',
      messages,
      temperature,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`API 请求失败 (${res.status}): ${data.error || JSON.stringify(data)}`);
  }
  if (data.error) {
    throw new Error(`API 请求失败: ${data.error}`);
  }
  return data.choices?.[0]?.message?.content || '';
}

// Set this to your Render / self-hosted backend URL to bypass CORS on GitHub Pages.
// Example: 'https://477-script-tool-api.onrender.com'
// Leave empty to use the same origin (local dev / full-stack deployments).
const API_PROXY_BASE = '';

async function callChat(messages, temperature = 0.7) {
  if (!settings.url || !settings.key) {
    throw new Error('请先点击右上角「⚙️ API 设置」配置接口');
  }

  const proxyBase = API_PROXY_BASE || '';

  // Try backend proxy first (local / self-hosted / Render deployments).
  try {
    const res = await fetch(`${proxyBase}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings, messages, temperature }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.error) throw new Error(`API 请求失败: ${data.error}`);
      return data.choices?.[0]?.message?.content || '';
    }
    // If proxy endpoint does not exist (405/404), fall through to direct API.
    if (res.status !== 405 && res.status !== 404) {
      const data = await res.json().catch(() => ({}));
      throw new Error(`API 请求失败 (${res.status}): ${data.error || JSON.stringify(data)}`);
    }
  } catch (err) {
    if (err.name === 'TypeError' || (err.message && err.message.includes('Failed to fetch'))) {
      // Proxy not reachable, fall through to direct API.
    } else if (err.message && !err.message.includes('405') && !err.message.includes('404')) {
      throw err;
    }
  }

  // Fallback: call the configured API directly (requires CORS support).
  return await callDirectApi(messages, temperature);
}

async function analyzeScript() {
  const briefId = $('#brief-select').value;
  const script = $('#script-input').value.trim();
  if (!briefId) { alert('请先选择一个项目 Brief'); return; }
  if (!script) { alert('请先粘贴博主脚本'); return; }

  const brief = briefs.find((b) => b.id === briefId);
  const btn = $('#analyze-btn');
  setLoading(btn, true);

  try {
    const messages = [
      {
        role: 'system',
        content: `你是一位资深的海外红人 BD（Influencer Marketing Manager），擅长根据品牌 brief 审核 KOL 脚本。
请严格依据下面的项目 brief，对博主提交的脚本进行审核，输出三部分：
1. 做得好的地方（具体、真诚，引用脚本中的亮点）
2. 需要优化的地方（与 brief 的偏差或不足）
3. 具体优化建议（给博主可直接执行的修改方案，语气友好）

要求：
- 先肯定再提建议
- 所有建议都要对应 brief 中的某一项要求
- 使用中文输出，条理清晰`
      },
      {
        role: 'user',
        content: `【项目 Brief】\n${brief.content}\n\n【博主脚本】\n${script}\n\n请给出审核结论。`
      }
    ];

    const content = await callChat(messages, 0.6);
    parseReview(content);
  } catch (e) {
    alert(e.message);
  } finally {
    setLoading(btn, false);
  }
}

function parseReview(text) {
  const good = extractSection(text, ['做得好的地方', '亮点', '好的地方', 'Strengths']);
  const improve = extractSection(text, ['需要优化的地方', '待优化', '优化点', 'Weaknesses', 'Areas to Improve']);
  const suggestions = extractSection(text, ['具体优化建议', '修改建议', 'Suggestions', 'Action Items']);

  $('#review-good').textContent = good || text;
  $('#review-improve').textContent = improve || '（无）';
  $('#review-suggestions').textContent = suggestions || '（无）';
  $('#review-output').classList.remove('hidden');
}

function extractSection(text, labels) {
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (labels.some((l) => line.includes(l))) {
      const parts = [];
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j];
        if (/^(做得好的地方|需要优化的地方|具体优化建议|亮点|待优化|修改建议|Strengths|Weaknesses|Suggestions|Areas to Improve|Action Items)/.test(next)) break;
        parts.push(next);
      }
      return parts.join('\n').trim();
    }
  }
  return '';
}

async function generateEmail() {
  const briefId = $('#brief-select').value;
  const script = $('#script-input').value.trim();
  const feedback = $('#final-feedback').value.trim();
  const name = $('#influencer-name').value.trim() || 'there';
  if (!briefId) { alert('请先选择一个项目 Brief'); return; }
  if (!feedback) { alert('请先填写最终审核意见'); return; }

  const brief = briefs.find((b) => b.id === briefId);
  const btn = $('#generate-email');
  setLoading(btn, true);

  try {
    const prompt = buildEmailPrompt(brief, script, feedback, name);
    const content = await callChat(prompt, 0.75);
    const { en, zh } = splitEmail(content);
    $('#email-en').textContent = en;
    $('#email-zh').textContent = zh;
    $('#email-output').classList.remove('hidden');
  } catch (e) {
    alert(e.message);
  } finally {
    setLoading(btn, false);
  }
}

function buildEmailPrompt(brief, script, feedback, name) {
  return [
    {
      role: 'system',
      content: `你是一位专业、共情且热情的 Influencer Marketing Manager，负责给海外博主（creator/influencer）发脚本审核反馈邮件。

必须严格遵循以下沟通心法：
1. 三明治反馈法：先真诚赞美，再提出修改点，最后表达期待。
2. 将品牌要求转化为为博主着想：每个要求都要解释“这对你有什么好处”。
3. 极致友善与情绪价值：大量使用 ✨、🥰、Haha、wonderful、amazing 等软化语气。
4. 指令极其清晰但态度柔软：具体修改点要可以直接复制粘贴，但用 "Would it be possible to..." / "It would be amazing if..." 等商量口吻。

邮件结构：
- 主题：Re: [Project Name] / [Positive vibe] + [Core Purpose] ✨
- 温暖开场：Hi [Name], Hope you are having a wonderful week! ...
- 肯定与赞美：具体指出脚本中做得好的地方
- 提出优化点与具体行动指令：用柔软语气给出必须修改的点，并给出替换方案
- 灵活退路：If this doesn't work, no worries—we can swap it out!
- 期待结尾：Please let me know your thoughts... Warmly, [Your Name]

请同时输出两个版本：
---ENGLISH EMAIL START---
（英文邮件完整内容）
---ENGLISH EMAIL END---
---CHINESE EMAIL START---
（中文邮件完整内容）
---CHINESE EMAIL END---`
    },
    {
      role: 'user',
      content: `博主称呼：${name}
项目 Brief：${brief.title}
Brief 内容：${brief.content}
博主脚本：${script || '（未提供）'}
最终需要反馈给博主的修改点：${feedback}

请生成中英文对照邮件。`
    }
  ];
}

function splitEmail(text) {
  const enMatch = text.match(/---ENGLISH EMAIL START---\s*([\s\S]*?)\s*---ENGLISH EMAIL END---/);
  const zhMatch = text.match(/---CHINESE EMAIL START---\s*([\s\S]*?)\s*---CHINESE EMAIL END---/);
  return {
    en: enMatch ? enMatch[1].trim() : '(英文邮件未生成)',
    zh: zhMatch ? zhMatch[1].trim() : '(中文邮件未生成)'
  };
}

function copyToClipboard(targetId) {
  const text = $('#' + targetId).textContent;
  navigator.clipboard.writeText(text).then(() => {
    alert('已复制到剪贴板');
  });
}

// Event bindings
$('#open-settings').addEventListener('click', openSettings);
$('#close-settings').addEventListener('click', closeSettingsModal);
$('#save-settings').addEventListener('click', saveSettingsFromModal);

$('#add-brief').addEventListener('click', () => openBriefModal());
$('#close-brief').addEventListener('click', closeBriefModal);
$('#save-brief').addEventListener('click', saveBriefFromModal);

$('#analyze-btn').addEventListener('click', analyzeScript);
$('#clear-review').addEventListener('click', () => {
  $('#script-input').value = '';
  $('#review-output').classList.add('hidden');
});
$('#generate-email').addEventListener('click', generateEmail);

$$('.copy-btn').forEach((btn) => {
  btn.addEventListener('click', () => copyToClipboard(btn.dataset.target));
});

$('#brief-select').addEventListener('change', (e) => selectBrief(e.target.value));

// Bind file upload for script input
bindFileUpload('#upload-script', '#script-file', '#script-input');

// Init
renderBriefs();
