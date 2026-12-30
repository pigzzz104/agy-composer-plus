export function buildPredictPrompt(contextSlice) {
  return [
    '你是 Antigravity 对话输入框的下一步意图预测器。严禁调用任何工具。',
    '根据下方最近对话，预测用户下一句最可能发出的 1 条简短中文指令。',
    '硬性要求：',
    '1. 只输出预测指令本身，不超过 60 字，不要加引号、序号、前缀或解释。',
    '2. 指令必须具体可执行，贴合上文下一步自然动作，如验证测试、继续修改、生成文档或确认边界。',
    '3. 若上文任务已彻底收尾且无合理下一步，只输出 NONE。',
    '',
    '最近对话：',
    String(contextSlice || '').trim(),
  ].join('\n');
}

export function buildPolishPrompt(draftText, recentContext = '') {
  const lines = [
    '你是工程与写作提示词润色器。严禁调用任何工具。',
    '将用户的口语化草稿润色为更清晰、具体、可直接发给 AI 助手执行的中文指令。',
    '硬性要求：',
    '1. 忠实保留用户原意、专有名词、文件路径和全部约束，不编造不存在的需求。',
    '2. 语言简洁平实，直接输出润色后的指令正文，禁止任何前缀、说明、客套或 Markdown 代码块包裹。',
  ];
  if (recentContext && recentContext.trim()) {
    lines.push('', '当前会话背景参考：', recentContext.trim());
  }
  lines.push('', '待润色草稿：', String(draftText || '').trim());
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
    '3. 整体控制在 600 字以内，不要输出寒暄、解释或代码块包裹全文。',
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
