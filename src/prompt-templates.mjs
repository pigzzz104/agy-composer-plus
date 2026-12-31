export function buildPredictPrompt(contextSlice) {
  return [
    '你是 Antigravity 对话输入框的下一步意图预测器。严禁调用任何工具。',
    '请以「最新一轮助手最终回复」的当前状态为唯一基准，预测用户下一句最可能发出的 1 条简短中文指令。',
    '硬性要求：',
    '1. 只输出预测指令本身，控制在 12 到 50 字之间，不要加引号、序号、前缀或解释。',
    '2. 严禁重复建议最新回复里已经明确完成的动作，例如已提交 Git、已热重载或已跑完的同一批单测。',
    '3. 即便当前修复已完成并提交，也要积极预测最自然的后续一步，例如复测刚修复的具体交互场景、检查边界情况、排查关联模块、核验跨平台兼容或推进下一项待办。',
    '4. 仅在纯寒暄告别且完全没有任何技术或任务延续性时才输出 NONE。',
    '',
    String(contextSlice || '').trim(),
  ].join('\n');
}

export function buildPolishPrompt(draftText, recentContext = '') {
  const lines = [
    '将下方口语草稿改写为清晰、精炼、可直接执行的中文指令。严禁调用任何工具。',
    '保留原意与专有名词，不编造需求，直接输出改写正文，不加前缀、解释或代码块。',
  ];
  if (recentContext && recentContext.trim()) {
    lines.push('', '上文参考：', recentContext.trim());
  }
  lines.push('', '草稿：', String(draftText || '').trim());
  return lines.join('\n');
}

export function buildHandoffSummaryPrompt(handoffSlice) {
  return [
    '你是开发会话交接摘要生成器。严禁调用任何工具。',
    '根据下方对话记录，提炼一份精炼、准确的新会话交接提示，便于新对话中的助手零歧义承接当前工作。',
    '硬性要求：',
    '1. 严格按以下四个小节输出纯 Markdown：',
    '   ## 当前目标',
    '   ## 已确认结论',
    '   ## 涉及文件与改动',
    '   ## 待办与下一步',
    '2. 只陈述对话中明确出现的事实、文件路径、接口名称与未解决项，严禁编造。',
    '3. 整体控制在 450 字以内，条理紧凑，不要输出寒暄、解释或代码块包裹全文。',
    '',
    '对话记录：',
    String(handoffSlice || '').trim(),
  ].join('\n');
}

function stripCodeFence(text) {
  const trimmed = String(text || '').trim();
  const m = trimmed.match(/^```(?:[a-zA-Z0-9_-]+)?\s*\n([\s\S]*?)\n```$/);
  return m ? m[1].trim() : trimmed;
}

export function sanitizePredictionOutput(raw) {
  let text = stripCodeFence(raw);
  text = text.replace(/^(?:下一步(?:建议|指令)?|预测(?:指令)?|建议)[:：]\s*/i, '');
  text = text.replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '');
  text = text.replace(/^\d+[.)、]\s*/, '');
  text = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
  if (!text || /^NONE$/i.test(text) || /^无$/i.test(text) || text.length < 2) {
    return '';
  }
  if (text.length > 90) {
    text = text.slice(0, 90).trim();
  }
  return text;
}

export function sanitizePolishOutput(raw) {
  let text = stripCodeFence(raw);
  text = text.replace(/^(?:润色(?:后|结果)?|改写(?:后|结果)?)[:：]\s*/i, '');
  return text.trim();
}

export function sanitizeHandoffOutput(raw) {
  return stripCodeFence(raw).trim();
}
