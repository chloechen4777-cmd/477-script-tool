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

// Optional: set this to an external backend URL (e.g. Render).
// For Vercel deployments leave it empty so the browser calls /api/ai on the same domain.
const API_PROXY_BASE = '';

async function callChat(messages, temperature = 0.7) {
  if (!settings.url || !settings.key) {
    throw new Error('请先点击右上角「⚙️ API 设置」配置接口');
  }

  const proxyBase = API_PROXY_BASE || '';

  // Try backend proxy first (local / Vercel / Render deployments).
  try {
    const res = await fetch(`${proxyBase}/api/ai`, {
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
    const messages = buildReviewMessages(brief, script);
    const content = await callChat(messages, 0.6);
    parseReview(content);
  } catch (e) {
    alert(e.message);
  } finally {
    setLoading(btn, false);
  }
}

function buildReviewMessages(brief, script) {
  return [
    {
      role: 'system',
      content: `你是一支专业海外红人营销审核团队的合体，具备以下四位专家的能力与视角：

1. **Influencer Marketing Manager（你本人）**
   - 对品牌 brief 负责，确保 KOL 脚本完整覆盖所有「必须提及的卖点」「目标受众」「CTA」「禁忌」。
   - 每一个判断都要能对应到 brief 中的具体条款。

2. **Content Creator / 内容策略师**
   - 来自 agency-agents：负责叙事结构、品牌声音一致性、故事弧、情感连接。
   - 评估脚本是否有清晰的开头-中间-结尾，是否有打动人心的故事，而非功能罗列。

3. **Video Optimization Specialist**
   - 来自 agency-agents：专注于视频前 30 秒钩子、节奏、视觉提示、受众留存、缩略图/标题、SEO、章节设计。
   - 识别脚本中可能导致观众流失的死区、节奏掉速或缺乏 pattern interrupt 的地方。

4. **Social Media Strategist**
   - 来自 agency-agents：负责平台适配（YouTube/TikTok/Instagram/Reels/Shorts）、互动设计、评论区策略、跨平台复用。
   - 确保脚本符合目标平台的 native 语言、长度、CTA 位置和互动机制。

## 审核任务
请严格依据项目 brief，对博主脚本进行综合审核。

## 输出格式（必须严格分为 3 个板块，不要合并）

### 一、做得好的地方
- 具体、真诚，引用脚本原文或段落。
- 从 Brief 匹配、叙事、视频表现、平台适配四个维度中，指出真正出色的点。

### 二、专业诊断
- 只列问题，每个问题必须：
  - 标注维度（Brief 匹配 / 叙事 / 视频表现 / 平台适配 / 风险禁忌）
  - 指出具体偏差（引用脚本原文或段落）
  - 解释为什么这是个问题（结合专业知识）
- 不要在这里给解决方案，解决方案放到第三部分。

### 三、修改处方
- 针对「专业诊断」中的每一个问题，一对一给出：
  - 优先级（P0 必须改 / P1 强烈建议 / P2 可优化）
  - 可直接复制粘贴的替换文案或新增文案
  - 如果只给方向，必须给出 2-3 个具体示例
- 处方必须和诊断一一对应，避免重复罗列。

## 风格要求
- 用中文输出。
- 专业但不刻薄，用行话但解释清楚。
- 不要泛泛而谈，每个观点都要有脚本或 brief 依据。`
    },
    {
      role: 'user',
      content: `【项目 Brief】\n${brief.content}\n\n【博主脚本】\n${script}\n\n请按上述格式给出审核结论。`
    }
  ];
}

function parseReview(text) {
  const good = extractSection(text, ['做得好的地方', '亮点', 'Strengths', 'What Works']);
  const diagnosis = extractSection(text, ['专业诊断', '诊断', 'Issues', 'Problems', 'Areas to Improve']);
  const actions = extractSection(text, ['修改处方', '处方', 'Action Items', 'Recommendations', 'Suggestions']);

  $('#review-good').textContent = good || text;
  $('#review-diagnosis').textContent = diagnosis || '（无）';
  $('#review-actions').textContent = actions || '（无）';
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
        if (/^(做得好的地方|专业诊断|修改处方|亮点|诊断|处方|Strengths|Issues|Problems|Areas to Improve|Action Items|Recommendations|Suggestions|What Works)/.test(next)) break;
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
