export const BUNDLE_VERSION = '1.0.0';

const PAGE_CSS = `
[data-agy-cp="progress-bar"] {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 12px;
  margin-bottom: 6px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.35;
  color: var(--foreground, #e2e8f0);
  background: color-mix(in oklab, var(--card, #1a1d2a) 88%, transparent);
  border: 1px solid color-mix(in oklab, var(--border, #334155) 75%, transparent);
  backdrop-filter: blur(10px);
  box-sizing: border-box;
  width: 100%;
}
[data-agy-cp="progress-bar"][data-visible="1"] {
  display: flex;
}
[data-agy-cp="progress-bar"][data-stale="1"] {
  border-color: color-mix(in oklab, #f59e0b 70%, transparent);
  background: color-mix(in oklab, #f59e0b 14%, var(--card, #1a1d2a));
  color: color-mix(in oklab, #fbbf24 85%, var(--foreground, #fff));
}
.agy-cp-prog-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.agy-cp-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #6366f1;
  flex: 0 0 auto;
  animation: agy-cp-pulse 1.3s ease-in-out infinite;
}
[data-agy-cp="progress-bar"][data-stale="1"] .agy-cp-dot {
  background: #f59e0b;
  animation: none;
}
.agy-cp-track {
  width: 72px;
  height: 5px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--muted-foreground, #64748b) 28%, transparent);
  overflow: hidden;
  flex: 0 0 auto;
  position: relative;
}
.agy-cp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #6366f1, #818cf8);
  transition: width 220ms ease;
}
.agy-cp-fill.indeterminate {
  width: 40%;
  position: absolute;
  left: -40%;
  animation: agy-cp-slide 1.5s linear infinite;
}
.agy-cp-stage {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.agy-cp-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
  white-space: nowrap;
}
.agy-cp-ghost {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: hidden;
  color: color-mix(in oklab, var(--muted-foreground, #94a3b8) 72%, transparent);
  z-index: 2;
  display: none;
}
.agy-cp-ghost[data-visible="1"] {
  display: block;
}
.agy-cp-ghost-badge {
  display: inline-block;
  margin-left: 8px;
  padding: 0 5px;
  border-radius: 4px;
  font-size: 11px;
  line-height: 1.5;
  border: 1px solid color-mix(in oklab, var(--border, #475569) 80%, transparent);
  color: var(--muted-foreground, #94a3b8);
  vertical-align: baseline;
}
[data-agy-cp-ghost-host="1"] [data-placeholder],
[data-agy-cp-ghost-host="1"] .pointer-events-none:not(.agy-cp-ghost) {
  opacity: 0 !important;
}
[data-agy-cp="toolbar"] {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 4px;
  position: relative;
  flex: 0 0 auto;
}
.agy-cp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--secondary-foreground, var(--foreground, #cbd5e1));
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms ease, opacity 140ms ease;
  white-space: nowrap;
}
.agy-cp-btn:hover {
  background: color-mix(in oklab, var(--secondary, #334155) 75%, transparent);
}
.agy-cp-btn:disabled {
  opacity: 0.45;
  cursor: wait;
}
.agy-cp-btn-icon {
  width: 28px;
  padding: 0;
}
.agy-cp-menu {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  min-width: 224px;
  padding: 6px;
  border-radius: 12px;
  background: var(--popover, var(--card, #181b26));
  color: var(--popover-foreground, var(--foreground, #f1f5f9));
  border: 1px solid color-mix(in oklab, var(--border, #334155) 85%, transparent);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
  z-index: 9999;
  display: none;
  flex-direction: column;
  gap: 2px;
}
.agy-cp-menu[data-open="1"] {
  display: flex;
}
.agy-cp-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 7px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}
.agy-cp-menu-item:hover {
  background: color-mix(in oklab, var(--secondary, #334155) 70%, transparent);
}
.agy-cp-menu-sep {
  height: 1px;
  margin: 4px 6px;
  background: color-mix(in oklab, var(--border, #334155) 75%, transparent);
}
.agy-cp-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
  border-radius: 8px;
}
.agy-cp-toggle-row:hover {
  background: color-mix(in oklab, var(--secondary, #334155) 55%, transparent);
}
.agy-cp-worker-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  font-size: 11.5px;
  opacity: 0.85;
}
.agy-cp-mini-link {
  border: none;
  background: color-mix(in oklab, var(--secondary, #334155) 70%, transparent);
  color: inherit;
  border-radius: 6px;
  padding: 2px 7px;
  font-size: 11px;
  cursor: pointer;
}
[data-agy-cp="action-banner"] {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  margin-bottom: 6px;
  border-radius: 10px;
  font-size: 12px;
  color: var(--foreground, #e2e8f0);
  background: color-mix(in oklab, var(--card, #181b26) 92%, transparent);
  border: 1px solid color-mix(in oklab, var(--border, #334155) 85%, transparent);
  box-sizing: border-box;
  width: 100%;
}
[data-agy-cp="action-banner"][data-visible="1"] {
  display: flex;
}
.agy-cp-banner-text {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cp-banner-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
@keyframes agy-cp-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.82); }
}
@keyframes agy-cp-slide {
  0% { left: -40%; }
  100% { left: 100%; }
}
`;

export function buildDisposeExpression(expectedInstanceId = '') {
  return `(() => {
    try {
      const cur = window.__AGY_CP__;
      if (!cur) return true;
      const expected = ${JSON.stringify(String(expectedInstanceId || ''))};
      if (expected && cur.daemonInstanceId && cur.daemonInstanceId !== expected) return false;
      if (typeof cur.dispose === 'function') cur.dispose();
      delete window.__AGY_CP__;
      return true;
    } catch {
      return false;
    }
  })()`;
}

export function buildInjectionExpression({
  bridgePort,
  bridgeToken,
  daemonInstanceId,
  targetId,
  config,
}) {
  const bootstrap = JSON.stringify({
    version: BUNDLE_VERSION,
    bridgeBase: `http://127.0.0.1:${bridgePort}`,
    bridgeToken,
    daemonInstanceId,
    targetId,
    initialConfig: config,
    css: PAGE_CSS,
  });

  return `(() => {
    const BOOT = ${bootstrap};
    if (window.__AGY_CP__ && typeof window.__AGY_CP__.dispose === 'function') {
      try { window.__AGY_CP__.dispose(); } catch {}
    }

    let disposed = false;
    let config = BOOT.initialConfig || {
      features: { progressBar: true, ghostPredict: true, draftPolish: true, exportHandoff: true },
      staleWarnSec: 15,
    };
    let latestState = null;
    let latestWorker = null;
    let hasLastHandoff = false;
    let consecutiveFailures = 0;
    let isComposing = false;
    let dismissedPredictionKey = '';
    let lastContentSignature = '';
    let lastObservedConversationId = '';
    let polishBusy = false;
    let handoffBusy = false;
    let exportBusy = false;
    let undoSnapshot = null;
    let pendingBannerTimer = null;
    let claimingHandoffId = '';
    let activeEditor = null;
    let activeToolbar = null;
    let activeMenu = null;
    let activeProgressBar = null;
    let activeActionBanner = null;
    let activeGhostEl = null;
    let lastProgressKey = '';
    let lastGhostKey = '';
    let mountScheduled = false;

    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-agy-cp', 'style');
    styleEl.textContent = BOOT.css;
    document.head.appendChild(styleEl);

    function parseRoute() {
      const m = location.pathname.match(/\\/c\\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
      const params = new URLSearchParams(location.search || '');
      return {
        conversationId: m ? m[1] : '',
        project: params.get('project') || '',
      };
    }

    function hashString(str) {
      let h = 2166136261;
      const s = String(str || '');
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16);
    }

    async function apiFetch(path, { method = 'GET', body = null, timeoutMs = 45000 } = {}) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(BOOT.bridgeBase + path, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'X-Agy-Cp-Token': BOOT.bridgeToken,
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: ctrl.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || ('HTTP ' + res.status));
        }
        return data;
      } finally {
        clearTimeout(timer);
      }
    }

    function findEditor() {
      return (
        document.querySelector('div[data-lexical-editor="true"][contenteditable="true"]') ||
        document.querySelector('[contenteditable="true"][role="combobox"]')
      );
    }

    function findComposerCard(editor) {
      if (!editor) return null;
      return editor.closest('.surface-composer-card') || editor.closest('[data-chat-mention-drop-target]') || editor.parentElement?.parentElement;
    }

    function findComposerOuter(card) {
      if (!card) return null;
      return card.closest('.surface-composer') || card.parentElement;
    }

    function findModelButton(card) {
      if (!card) return null;
      const btns = Array.from(card.querySelectorAll('button'));
      for (const b of btns) {
        const aria = String(b.getAttribute('aria-label') || '');
        if (/选择模型|select model|model/i.test(aria)) return b;
      }
      for (const b of btns) {
        const txt = String(b.innerText || '').trim();
        if (/gemini|claude|gpt|orchestrator|neon|carbon|helium|hydrogen/i.test(txt)) return b;
      }
      return null;
    }

    function getEditorPlainText(editor) {
      if (!editor) return '';
      return String(editor.innerText || '').replace(/\\u200B/g, '').trim();
    }

    function hasStructuredDraftNodes(editor) {
      if (!editor) return false;
      const nonPlain = editor.querySelector('[contenteditable="false"], [data-lexical-mention], [data-mention], img, svg, button, a[href], span[data-lexical-decorator="true"]');
      if (nonPlain) return true;
      const card = findComposerCard(editor);
      if (card) {
        const attachments = card.querySelectorAll('[data-attachment], [aria-label*="移除"], [aria-label*="Remove"], img');
        if (attachments.length > 0) return true;
      }
      return false;
    }

    function isPopupMenuVisible(editor) {
      if (editor && editor.getAttribute('aria-expanded') === 'true') return true;
      const popups = document.querySelectorAll('[role="listbox"], [role="menu"]');
      for (const p of popups) {
        if (p.closest('[data-agy-cp]')) continue;
        const r = p.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) return true;
      }
      return false;
    }

    function placeCaretAtEnd(editor) {
      try {
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {
        // 忽略选区定位异常
      }
    }

    function selectAllInEditor(editor) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }

    function replaceEditorTextSafely(editor, targetText) {
      if (!editor) return { ok: false, restored: false };
      const normalizedTarget = String(targetText || '').replace(/\\r\\n/g, '\\n').trim();
      const beforeText = getEditorPlainText(editor);

      const attemptWrite = (text) => {
        editor.focus();
        selectAllInEditor(editor);
        let applied = false;
        try {
          const dt = new DataTransfer();
          dt.setData('text/plain', text);
          const pasteEv = new ClipboardEvent('paste', {
            clipboardData: dt,
            bubbles: true,
            cancelable: true,
          });
          editor.dispatchEvent(pasteEv);
          applied = getEditorPlainText(editor) === text;
        } catch {
          applied = false;
        }

        if (!applied) {
          try {
            editor.focus();
            selectAllInEditor(editor);
            document.execCommand('insertText', false, text);
            applied = getEditorPlainText(editor) === text;
          } catch {
            applied = false;
          }
        }
        return applied;
      };

      const ok = attemptWrite(normalizedTarget);
      if (ok) {
        placeCaretAtEnd(editor);
        return { ok: true, restored: false };
      }

      const currentAfter = getEditorPlainText(editor);
      let restored = currentAfter === beforeText;
      if (!restored && beforeText) {
        restored = attemptWrite(beforeText);
      }
      placeCaretAtEnd(editor);
      return { ok: false, restored };
    }

    function computeFilteredConversationLength() {
      const root = document.querySelector('main') || document.body;
      if (!root) return '';
      const composer = document.querySelector('.surface-composer');
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let totalChars = 0;
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent) continue;
        if (parent.closest('[data-agy-cp]')) continue;
        if (composer && composer.contains(parent)) continue;
        const txt = String(node.nodeValue || '').trim();
        if (!txt) continue;
        if (/^(?:思考了|thought for|running|已耗时)\\s*\\d+/i.test(txt)) continue;
        totalChars += txt.length;
      }
      return String(totalChars);
    }

    function readDomStepsAndStage() {
      let stepsDone = 0;
      let stepsTotal = 0;
      const checkboxes = document.querySelectorAll('[data-step-status], [role="listitem"] input[type="checkbox"]');
      if (checkboxes.length > 0) {
        for (const el of checkboxes) {
          if (el.closest('[data-agy-cp]')) continue;
          const st = el.getAttribute('data-step-status');
          if (st) {
            stepsTotal += 1;
            if (st === 'done' || st === 'completed') stepsDone += 1;
          } else if (el.tagName === 'INPUT') {
            stepsTotal += 1;
            if (el.checked) stepsDone += 1;
          }
        }
      }

      let domStageHint = '';
      const runningBtn = Array.from(document.querySelectorAll('button')).find((b) => {
        if (b.closest('[data-agy-cp]')) return false;
        const t = String(b.innerText || '').trim();
        return /^Running\\s+/i.test(t);
      });
      if (runningBtn) {
        domStageHint = String(runningBtn.innerText || '').replace(/^Running\\s+/i, '').trim().slice(0, 60);
      }

      return { stepsDone, stepsTotal, domStageHint };
    }

    function showBanner(text, actions = [], autoHideMs = 0) {
      if (!activeActionBanner) return;
      if (pendingBannerTimer) {
        clearTimeout(pendingBannerTimer);
        pendingBannerTimer = null;
      }
      activeActionBanner.innerHTML = '';
      const textEl = document.createElement('div');
      textEl.className = 'agy-cp-banner-text';
      textEl.textContent = text;
      activeActionBanner.appendChild(textEl);

      const actWrap = document.createElement('div');
      actWrap.className = 'agy-cp-banner-actions';
      for (const act of actions) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'agy-cp-mini-link';
        b.textContent = act.label;
        b.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          act.onClick?.();
        });
        actWrap.appendChild(b);
      }
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'agy-cp-mini-link';
      closeBtn.textContent = '关闭';
      closeBtn.addEventListener('click', () => hideBanner());
      actWrap.appendChild(closeBtn);
      activeActionBanner.appendChild(actWrap);
      activeActionBanner.setAttribute('data-visible', '1');

      if (autoHideMs > 0) {
        pendingBannerTimer = setTimeout(() => hideBanner(), autoHideMs);
      }
    }

    function hideBanner() {
      if (pendingBannerTimer) {
        clearTimeout(pendingBannerTimer);
        pendingBannerTimer = null;
      }
      if (activeActionBanner) {
        activeActionBanner.setAttribute('data-visible', '0');
        activeActionBanner.innerHTML = '';
      }
    }

    function syncGhostPosition(editor) {
      if (!editor || !activeGhostEl) return;
      const cs = getComputedStyle(editor);
      activeGhostEl.style.fontFamily = cs.fontFamily;
      activeGhostEl.style.fontSize = cs.fontSize;
      activeGhostEl.style.lineHeight = cs.lineHeight;
      activeGhostEl.style.paddingTop = cs.paddingTop;
      activeGhostEl.style.paddingRight = cs.paddingRight;
      activeGhostEl.style.paddingBottom = cs.paddingBottom;
      activeGhostEl.style.paddingLeft = cs.paddingLeft;
      activeGhostEl.style.letterSpacing = cs.letterSpacing;
    }

    function updateGhostDisplay() {
      if (!activeEditor || !activeGhostEl) return;
      const host = activeEditor.parentElement;
      const route = parseRoute();
      const pred = latestState?.prediction;
      const sameConv = Boolean(route.conversationId && latestState?.conversationId === route.conversationId);
      const predKey = pred ? route.conversationId + ':' + pred.turnEpoch + ':' + pred.text : '';
      const editorEmpty = getEditorPlainText(activeEditor) === '' && !hasStructuredDraftNodes(activeEditor);
      const shouldShow =
        Boolean(config?.features?.ghostPredict) &&
        sameConv &&
        latestState?.phase === 'idle' &&
        Boolean(pred?.text) &&
        predKey !== dismissedPredictionKey &&
        editorEmpty &&
        !isComposing &&
        consecutiveFailures < 3;

      if (!shouldShow) {
        if (lastGhostKey !== '') {
          lastGhostKey = '';
          activeGhostEl.setAttribute('data-visible', '0');
          activeGhostEl.textContent = '';
          if (host) host.removeAttribute('data-agy-cp-ghost-host');
        }
        return;
      }

      if (lastGhostKey === predKey) return;
      lastGhostKey = predKey;
      syncGhostPosition(activeEditor);
      activeGhostEl.textContent = '';
      activeGhostEl.appendChild(document.createTextNode(pred.text));
      const badge = document.createElement('span');
      badge.className = 'agy-cp-ghost-badge';
      badge.textContent = 'Tab';
      activeGhostEl.appendChild(badge);
      activeGhostEl.setAttribute('data-visible', '1');
      if (host) host.setAttribute('data-agy-cp-ghost-host', '1');
    }

    function updateProgressBarDisplay() {
      if (!activeProgressBar) return;
      const visible =
        Boolean(config?.features?.progressBar) &&
        latestState?.phase === 'running' &&
        consecutiveFailures < 3;

      if (!visible) {
        if (lastProgressKey !== 'hidden') {
          lastProgressKey = 'hidden';
          activeProgressBar.setAttribute('data-visible', '0');
          activeProgressBar.removeAttribute('data-stale');
        }
        return;
      }

      const hasSteps = Number(latestState.stepsTotal) > 0 && Number.isFinite(latestState.percent);
      const stageText = latestState.isStale
        ? ('已静默 ' + latestState.silentSec + 's，可能卡住或等待远端响应')
        : (hasSteps
            ? ('步骤 ' + latestState.stepsDone + '/' + latestState.stepsTotal + '  ' + latestState.percent + '%  ' + latestState.stageLabel)
            : latestState.stageLabel);

      const metaText = latestState.isStale
        ? ('总耗时 ' + latestState.elapsedSec + 's')
        : (latestState.streamActive
            ? ('流式接收活跃  耗时 ' + latestState.elapsedSec + 's')
            : ('耗时 ' + latestState.elapsedSec + 's'));

      const fillWidth = hasSteps ? (Math.max(4, Math.min(100, latestState.percent)) + '%') : '';
      const key = (latestState.isStale ? '1' : '0') + '|' + (hasSteps ? '1' : '0') + '|' + fillWidth + '|' + stageText + '|' + metaText;
      if (lastProgressKey === key) return;
      lastProgressKey = key;

      activeProgressBar.setAttribute('data-visible', '1');
      if (latestState.isStale) {
        activeProgressBar.setAttribute('data-stale', '1');
      } else {
        activeProgressBar.removeAttribute('data-stale');
      }

      if (!activeProgressBar.querySelector('.agy-cp-stage')) {
        const left = document.createElement('div');
        left.className = 'agy-cp-prog-left';
        const dot = document.createElement('span');
        dot.className = 'agy-cp-dot';
        const track = document.createElement('div');
        track.className = 'agy-cp-track';
        const fill = document.createElement('div');
        fill.className = 'agy-cp-fill';
        track.appendChild(fill);
        const stage = document.createElement('span');
        stage.className = 'agy-cp-stage';
        left.appendChild(dot);
        left.appendChild(track);
        left.appendChild(stage);
        const meta = document.createElement('div');
        meta.className = 'agy-cp-meta';
        activeProgressBar.appendChild(left);
        activeProgressBar.appendChild(meta);
      }

      const fillEl = activeProgressBar.querySelector('.agy-cp-fill');
      if (fillEl) {
        fillEl.className = hasSteps ? 'agy-cp-fill' : 'agy-cp-fill indeterminate';
        fillEl.style.width = fillWidth;
      }
      const stageEl = activeProgressBar.querySelector('.agy-cp-stage');
      if (stageEl && stageEl.textContent !== stageText) stageEl.textContent = stageText;
      const metaEl = activeProgressBar.querySelector('.agy-cp-meta');
      if (metaEl && metaEl.textContent !== metaText) metaEl.textContent = metaText;
    }

    async function copyTextVerified(text) {
      try {
        await navigator.clipboard.writeText(String(text || ''));
        return true;
      } catch {
        return false;
      }
    }

    async function handlePolishTrigger() {
      if (polishBusy || !activeEditor) return;
      if (!config?.features?.draftPolish) return;
      const draft = getEditorPlainText(activeEditor);
      if (!draft) {
        showBanner('输入框为空，请先输入草稿再润色', [], 2500);
        return;
      }

      const routeBefore = parseRoute();
      const turnEpochBefore = latestState?.turnEpoch || 0;
      const draftHashBefore = hashString(draft);
      const structuredBefore = hasStructuredDraftNodes(activeEditor);

      polishBusy = true;
      updateToolbarState();
      showBanner('正在使用 Gemini Helium 润色草稿...', []);

      try {
        const res = await apiFetch('/api/polish', {
          method: 'POST',
          body: { conversationId: routeBefore.conversationId, draft },
          timeoutMs: 32000,
        });
        const polished = String(res.polished || '').trim();
        if (!polished) throw new Error('润色结果为空');

        const routeNow = parseRoute();
        const draftNow = getEditorPlainText(activeEditor);
        const turnEpochNow = latestState?.turnEpoch || 0;
        const structuredNow = hasStructuredDraftNodes(activeEditor);

        if (routeNow.conversationId !== routeBefore.conversationId || turnEpochNow !== turnEpochBefore || hashString(draftNow) !== draftHashBefore) {
          showBanner('润色等待期间对话或草稿已变更，已放弃自动覆盖', [
            {
              label: '复制润色稿',
              onClick: async () => {
                const copied = await copyTextVerified(polished);
                showBanner(copied ? '润色稿已复制到剪贴板' : '剪贴板写入被拒绝，请手动重试', [], 2600);
              },
            },
          ], 9000);
          return;
        }

        if (structuredBefore || structuredNow) {
          showBanner('检测到引用或附件节点，已保留原草稿：' + polished.slice(0, 48), [
            {
              label: '复制润色稿',
              onClick: async () => {
                const copied = await copyTextVerified(polished);
                showBanner(copied ? '润色稿已复制到剪贴板' : '剪贴板写入失败', [], 2600);
              },
            },
            {
              label: '仍以纯文本替换',
              onClick: () => {
                const curRoute = parseRoute();
                const curDraft = getEditorPlainText(activeEditor);
                const curStruct = hasStructuredDraftNodes(activeEditor);
                if (
                  curRoute.conversationId !== routeBefore.conversationId ||
                  hashString(curDraft) !== draftHashBefore ||
                  curStruct !== structuredNow
                ) {
                  showBanner('草稿内容或附件已变化，已取消自动替换', [
                    {
                      label: '复制润色稿',
                      onClick: async () => {
                        const copied = await copyTextVerified(polished);
                        showBanner(copied ? '已复制润色稿' : '复制失败', [], 2500);
                      },
                    },
                  ], 7000);
                  return;
                }
                const wr = replaceEditorTextSafely(activeEditor, polished);
                if (wr.ok) {
                  undoSnapshot = {
                    originalText: draft,
                    polishedHash: hashString(getEditorPlainText(activeEditor)),
                    hadStructured: hasStructuredDraftNodes(activeEditor),
                    conversationId: curRoute.conversationId,
                    editor: activeEditor,
                  };
                  showPolishSuccessBanner();
                } else {
                  showBanner('自动回填未生效，原稿已保留', [
                    {
                      label: '复制润色稿',
                      onClick: async () => {
                        const copied = await copyTextVerified(polished);
                        showBanner(copied ? '已复制润色稿' : '复制失败', [], 2500);
                      },
                    },
                  ], 8000);
                }
              },
            },
          ], 12000);
          return;
        }

        const writeRes = replaceEditorTextSafely(activeEditor, polished);
        if (writeRes.ok) {
          undoSnapshot = {
            originalText: draft,
            polishedHash: hashString(getEditorPlainText(activeEditor)),
            hadStructured: hasStructuredDraftNodes(activeEditor),
            conversationId: routeNow.conversationId,
            editor: activeEditor,
          };
          showPolishSuccessBanner();
        } else {
          showBanner(writeRes.restored ? '自动回填未生效，原稿已完整保留' : '自动回填未生效，请手动粘贴', [
            {
              label: '复制润色稿',
              onClick: async () => {
                const copied = await copyTextVerified(polished);
                showBanner(copied ? '润色稿已复制到剪贴板' : '剪贴板写入失败', [], 2600);
              },
            },
          ], 9000);
        }
      } catch (err) {
        showBanner('草稿润色失败：' + (err?.message || '未知错误'), [], 4000);
      } finally {
        polishBusy = false;
        updateToolbarState();
      }
    }

    function showPolishSuccessBanner() {
      showBanner('草稿已润色', [
        {
          label: '撤销还原',
          onClick: () => {
            if (!undoSnapshot || !activeEditor) return;
            const curRoute = parseRoute();
            const curHash = hashString(getEditorPlainText(activeEditor));
            const curStruct = hasStructuredDraftNodes(activeEditor);
            if (
              curRoute.conversationId !== undoSnapshot.conversationId ||
              activeEditor !== undoSnapshot.editor ||
              curHash !== undoSnapshot.polishedHash ||
              curStruct !== Boolean(undoSnapshot.hadStructured)
            ) {
              const orig = undoSnapshot.originalText;
              showBanner('润色后已手动修改草稿或附件，已阻止直接覆盖', [
                {
                  label: '复制原草稿',
                  onClick: async () => {
                    const copied = await copyTextVerified(orig);
                    showBanner(copied ? '原草稿已复制到剪贴板' : '复制失败', [], 2500);
                  },
                },
              ], 7000);
              return;
            }
            const res = replaceEditorTextSafely(activeEditor, undoSnapshot.originalText);
            undoSnapshot = null;
            showBanner(res.ok ? '已还原原草稿' : '还原失败', [], 2200);
          },
        },
        {
          label: '重试',
          onClick: () => {
            if (!undoSnapshot || !activeEditor) return;
            const curRoute = parseRoute();
            const curHash = hashString(getEditorPlainText(activeEditor));
            const curStruct = hasStructuredDraftNodes(activeEditor);
            if (
              curRoute.conversationId !== undoSnapshot.conversationId ||
              activeEditor !== undoSnapshot.editor ||
              curHash !== undoSnapshot.polishedHash ||
              curStruct !== Boolean(undoSnapshot.hadStructured)
            ) {
              showBanner('草稿或附件已手动修改，请直接点击润色按钮重新润色当前内容', [], 3500);
              return;
            }
            replaceEditorTextSafely(activeEditor, undoSnapshot.originalText);
            undoSnapshot = null;
            void handlePolishTrigger();
          },
        },
      ], 12000);
    }

    async function handleExportMarkdown(mode) {
      if (exportBusy) return;
      const route = parseRoute();
      if (!route.conversationId) {
        showBanner('当前页面未绑定会话 ID，无法导出', [], 3000);
        return;
      }
      exportBusy = true;
      closeMenu();
      showBanner(mode === 'copy' ? '正在整理干净 Markdown...' : '正在打开导出保存框...', []);
      try {
        const res = await apiFetch('/api/export/markdown', {
          method: 'POST',
          body: { conversationId: route.conversationId, title: document.title.replace(/\\s*-\\s*Antigravity$/i, ''), mode },
          timeoutMs: 125000,
        });
        if (mode === 'copy') {
          const copied = await copyTextVerified(res.markdown || '');
          const warn = res.skippedLines > 0 ? ('，跳过 ' + res.skippedLines + ' 行损坏记录') : '';
          showBanner(copied ? ('已复制干净 Markdown，共 ' + res.turnsCount + ' 轮' + warn) : '剪贴板写入被拒绝，请改用另存文件', [], 4500);
          return;
        }
        if (res.status === 'cancelled') {
          hideBanner();
          return;
        }
        if (res.status === 'unavailable') {
          showBanner('当前系统无原生保存框，是否保存到默认导出目录？', [
            {
              label: '确认保存到默认目录',
              onClick: () => void handleExportMarkdown('save_default'),
            },
          ], 10000);
          return;
        }
        if (res.status === 'saved') {
          const warn = res.skippedLines > 0 ? ('，跳过 ' + res.skippedLines + ' 行损坏记录') : '';
          showBanner('已保存至 ' + res.path + warn, [], 6000);
        }
      } catch (err) {
        showBanner('导出失败：' + (err?.message || '未知错误'), [], 4500);
      } finally {
        exportBusy = false;
      }
    }

    function clickNewConversationControl(project) {
      const candidates = Array.from(document.querySelectorAll('a, button'));
      if (project && project !== 'outside-of-project') {
        const projectLinks = candidates.filter((el) => {
          const href = String(el.getAttribute('href') || '');
          const aria = String(el.getAttribute('aria-label') || '');
          return href.includes(project) && /新建|new/i.test(aria + ' ' + (el.innerText || ''));
        });
        if (projectLinks[0]) {
          projectLinks[0].click();
          return true;
        }
      }
      const generic = candidates.find((el) => {
        if (el.closest('[data-agy-cp]')) return false;
        const txt = String(el.innerText || '').trim();
        const aria = String(el.getAttribute('aria-label') || '').trim();
        return txt === '新建对话' || txt === 'New Conversation' || aria === '新建对话' || aria === 'New Conversation';
      });
      if (generic) {
        generic.click();
        return true;
      }
      return false;
    }

    function isEmptyNewConversationPage() {
      const route = parseRoute();
      if (!route.conversationId) {
        return true;
      }
      const actionBtns = document.querySelectorAll('button[aria-label]');
      for (const b of actionBtns) {
        if (b.closest('[data-agy-cp]')) continue;
        const a = String(b.getAttribute('aria-label') || '');
        if (/fork|答得好|答得不好|撤销到此处|copy|复制|regenerate|undo|thumb|edit message/i.test(a)) {
          return false;
        }
      }
      const mainLen = Number(computeFilteredConversationLength() || 0);
      return mainLen < 120;
    }

    async function handleHandoffToNewChat() {
      if (handoffBusy) return;
      const route = parseRoute();
      if (!route.conversationId) {
        showBanner('当前页面未绑定会话 ID，无法交接', [], 3000);
        return;
      }
      handoffBusy = true;
      closeMenu();
      showBanner('正在生成结构化交接摘要并归档原始路径...', []);
      try {
        const res = await apiFetch('/api/handoff/create', {
          method: 'POST',
          body: {
            conversationId: route.conversationId,
            title: document.title.replace(/\\s*-\\s*Antigravity$/i, ''),
            targetId: BOOT.targetId,
            project: route.project,
          },
          timeoutMs: 52000,
        });
        const copied = await copyTextVerified(res.text || '');
        const routeNow = parseRoute();
        if (routeNow.conversationId !== route.conversationId) {
          showBanner(
            copied ? '等待期间已切换会话，交接稿已复制到剪贴板，未自动跳转' : '等待期间已切换会话，可在菜单点击「粘贴上次交接稿」',
            [],
            7000
          );
          return;
        }
        const clicked = clickNewConversationControl(route.project);
        if (clicked) {
          await apiFetch('/api/handoff/activate', {
            method: 'POST',
            body: { handoffId: res.handoffId, targetId: BOOT.targetId },
            timeoutMs: 4000,
          }).catch(() => {});
          showBanner(copied ? '交接摘要已生成并复制，正在切入新对话自动填入...' : '交接摘要已生成，正在切入新对话自动填入...', [], 6000);
        } else {
          showBanner(
            copied ? '未找到新建对话入口，交接摘要已复制到剪贴板，请手动新建后粘贴' : '未找到新建对话入口，请在新建对话后点击「粘贴上次交接稿」',
            [],
            7000
          );
        }
      } catch (err) {
        showBanner('生成交接摘要失败：' + (err?.message || '未知错误'), [], 4500);
      } finally {
        handoffBusy = false;
      }
    }

    async function handlePasteLastHandoff() {
      closeMenu();
      if (!activeEditor) return;
      const route = parseRoute();
      try {
        const qs = '?targetId=' + encodeURIComponent(BOOT.targetId) + '&project=' + encodeURIComponent(route.project || '');
        const res = await apiFetch('/api/handoff/last' + qs);
        const text = res?.handoff?.text || '';
        if (!text) {
          showBanner('暂无可粘贴的交接稿', [], 2500);
          return;
        }
        const curText = getEditorPlainText(activeEditor);
        const curStruct = hasStructuredDraftNodes(activeEditor);
        if (curText !== '' || curStruct) {
          const snapEditor = activeEditor;
          const snapCid = route.conversationId;
          const snapHash = hashString(curText);
          showBanner('当前输入框已有内容，确认覆盖还是复制到剪贴板？', [
            {
              label: '确认覆盖',
              onClick: () => {
                const nowRoute = parseRoute();
                const nowText = getEditorPlainText(activeEditor);
                const nowStruct = hasStructuredDraftNodes(activeEditor);
                if (
                  activeEditor !== snapEditor ||
                  nowRoute.conversationId !== snapCid ||
                  hashString(nowText) !== snapHash ||
                  nowStruct !== curStruct
                ) {
                  showBanner('页面或草稿已变化，已取消覆盖', [], 3500);
                  return;
                }
                const wr = replaceEditorTextSafely(activeEditor, text);
                showBanner(wr.ok ? '已覆盖填入上次交接稿' : '自动填入未生效', [], 3500);
              },
            },
            {
              label: '复制交接稿',
              onClick: async () => {
                const copied = await copyTextVerified(text);
                showBanner(copied ? '交接稿已复制到剪贴板' : '剪贴板写入失败', [], 3000);
              },
            },
          ], 10000);
          return;
        }
        const wr = replaceEditorTextSafely(activeEditor, text);
        if (wr.ok) {
          showBanner('已填入上次交接稿，请确认或补充后发送', [], 3500);
        } else {
          const copied = await copyTextVerified(text);
          showBanner(copied ? '自动填入未生效，已复制到剪贴板请手动粘贴' : '自动填入失败', [], 4000);
        }
      } catch (err) {
        showBanner('读取上次交接稿失败：' + (err?.message || '未知错误'), [], 3500);
      }
    }

    async function tryAutoClaimPendingHandoff(pending) {
      if (!pending?.handoffId || claimingHandoffId === pending.handoffId) return;
      if (!activeEditor || getEditorPlainText(activeEditor) !== '' || hasStructuredDraftNodes(activeEditor)) return;
      if (!isEmptyNewConversationPage()) return;
      const route = parseRoute();
      if (pending.sourceConversationId && route.conversationId === pending.sourceConversationId) return;
      const editorBefore = activeEditor;
      claimingHandoffId = pending.handoffId;
      try {
        const claimRes = await apiFetch('/api/handoff/claim', {
          method: 'POST',
          body: {
            handoffId: pending.handoffId,
            targetId: BOOT.targetId,
            conversationId: route.conversationId,
            project: route.project,
          },
          timeoutMs: 5000,
        });
        if (!claimRes.ok || !claimRes.text) return;
        const routeAfter = parseRoute();
        const stillEmptyAndSafe =
          activeEditor === editorBefore &&
          routeAfter.conversationId === route.conversationId &&
          getEditorPlainText(activeEditor) === '' &&
          !hasStructuredDraftNodes(activeEditor) &&
          isEmptyNewConversationPage();
        if (!stillEmptyAndSafe) {
          await apiFetch('/api/handoff/consume', {
            method: 'POST',
            body: { handoffId: pending.handoffId, targetId: BOOT.targetId, ok: false },
            timeoutMs: 5000,
          }).catch(() => {});
          showBanner('检测到页面或输入已变化，已取消自动填入，可在菜单手动粘贴交接稿', [], 5000);
          return;
        }
        const wr = replaceEditorTextSafely(activeEditor, claimRes.text);
        await apiFetch('/api/handoff/consume', {
          method: 'POST',
          body: { handoffId: pending.handoffId, targetId: BOOT.targetId, ok: wr.ok },
          timeoutMs: 5000,
        }).catch(() => {});
        if (wr.ok) {
          showBanner('交接摘要已自动填入新对话，请确认后发送', [], 4500);
        } else {
          showBanner('自动填入未生效，可在菜单点击「粘贴上次交接稿」', [], 5000);
        }
      } catch {
        // 忽略竞态失败
      } finally {
        claimingHandoffId = '';
      }
    }

    function closeMenu() {
      if (activeMenu) activeMenu.setAttribute('data-open', '0');
    }

    function renderMenuContent() {
      if (!activeMenu) return;
      activeMenu.innerHTML = '';

      const addItem = (label, onClick, disabled = false) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-cp-menu-item';
        btn.textContent = label;
        btn.disabled = disabled;
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onClick();
        });
        activeMenu.appendChild(btn);
      };

      if (config?.features?.exportHandoff !== false) {
        addItem('交接到新对话窗口', () => void handleHandoffToNewChat(), handoffBusy);
        addItem('复制干净 Markdown', () => void handleExportMarkdown('copy'), exportBusy);
        addItem('另存干净 Markdown', () => void handleExportMarkdown('save'), exportBusy);
        if (hasLastHandoff) {
          addItem('粘贴上次交接稿', () => void handlePasteLastHandoff());
        }
        const sep = document.createElement('div');
        sep.className = 'agy-cp-menu-sep';
        activeMenu.appendChild(sep);
      }

      const toggles = [
        ['progressBar', '任务阶段进度条'],
        ['ghostPredict', '空输入框意图补全'],
        ['draftPolish', '草稿一键润色'],
        ['exportHandoff', '导出与新对话交接'],
      ];
      for (const [key, title] of toggles) {
        const row = document.createElement('label');
        row.className = 'agy-cp-toggle-row';
        const span = document.createElement('span');
        span.textContent = title;
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = config?.features?.[key] !== false;
        cb.addEventListener('change', async () => {
          try {
            const res = await apiFetch('/api/config', {
              method: 'POST',
              body: { features: { [key]: cb.checked } },
              timeoutMs: 5000,
            });
            if (res.config) config = res.config;
            updateAllViews();
          } catch {
            cb.checked = !cb.checked;
          }
        });
        row.appendChild(span);
        row.appendChild(cb);
        activeMenu.appendChild(row);
      }

      const sep2 = document.createElement('div');
      sep2.className = 'agy-cp-menu-sep';
      activeMenu.appendChild(sep2);

      const workerRow = document.createElement('div');
      workerRow.className = 'agy-cp-worker-row';
      const wText = document.createElement('span');
      const active = Boolean(latestWorker?.predictWorkerActive);
      wText.textContent = active
        ? ('Helium 热进程 ' + (latestWorker.predictTurnsUsed || 0) + '/' + (latestWorker.maxTurnsPerWorker || 20))
        : 'Helium 预测进程空闲';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'agy-cp-mini-link';
      resetBtn.textContent = '重置';
      resetBtn.addEventListener('click', async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
          const res = await apiFetch('/api/worker/reset', { method: 'POST', timeoutMs: 8000 });
          if (res.worker) latestWorker = res.worker;
          renderMenuContent();
          showBanner('预测进程已重置', [], 2000);
        } catch {
          showBanner('重置失败', [], 2200);
        }
      });
      workerRow.appendChild(wText);
      workerRow.appendChild(resetBtn);
      activeMenu.appendChild(workerRow);
    }

    function updateToolbarState() {
      if (!activeToolbar) return;
      const polishBtn = activeToolbar.querySelector('[data-agy-cp-action="polish"]');
      if (polishBtn) {
        polishBtn.style.display = config?.features?.draftPolish === false ? 'none' : 'inline-flex';
        polishBtn.disabled = polishBusy;
        polishBtn.textContent = polishBusy ? '润色中...' : '润色';
      }
      activeToolbar.style.display = consecutiveFailures >= 3 ? 'none' : 'inline-flex';
    }

    function updateAllViews() {
      updateProgressBarDisplay();
      updateGhostDisplay();
      updateToolbarState();
      if (activeMenu && activeMenu.getAttribute('data-open') === '1') {
        renderMenuContent();
      }
    }

    function ensureMounted() {
      const editor = findEditor();
      if (!editor) return;
      const card = findComposerCard(editor);
      const outer = findComposerOuter(card);
      if (!card || !outer) return;

      if (activeEditor !== editor) {
        activeEditor = editor;
        const editorHost = editor.parentElement;
        if (editorHost && !editorHost.querySelector('.agy-cp-ghost')) {
          const ghost = document.createElement('div');
          ghost.className = 'agy-cp-ghost';
          ghost.setAttribute('data-agy-cp', 'ghost');
          editorHost.appendChild(ghost);
          activeGhostEl = ghost;
        } else {
          activeGhostEl = editorHost?.querySelector('.agy-cp-ghost') || null;
        }
      }

      if (outer.parentElement && !outer.parentElement.querySelector('[data-agy-cp="progress-bar"]')) {
        const bar = document.createElement('div');
        bar.setAttribute('data-agy-cp', 'progress-bar');
        outer.parentElement.insertBefore(bar, outer);
        activeProgressBar = bar;
      } else {
        activeProgressBar = outer.parentElement?.querySelector('[data-agy-cp="progress-bar"]') || activeProgressBar;
      }

      if (outer.parentElement && !outer.parentElement.querySelector('[data-agy-cp="action-banner"]')) {
        const banner = document.createElement('div');
        banner.setAttribute('data-agy-cp', 'action-banner');
        outer.parentElement.insertBefore(banner, outer);
        activeActionBanner = banner;
      } else {
        activeActionBanner = outer.parentElement?.querySelector('[data-agy-cp="action-banner"]') || activeActionBanner;
      }

      const modelBtn = findModelButton(card);
      if (modelBtn && modelBtn.parentElement) {
        const anchor = modelBtn.parentElement;
        if (!card.querySelector('[data-agy-cp="toolbar"]')) {
          const tb = document.createElement('div');
          tb.setAttribute('data-agy-cp', 'toolbar');

          const polishBtn = document.createElement('button');
          polishBtn.type = 'button';
          polishBtn.className = 'agy-cp-btn';
          polishBtn.setAttribute('data-agy-cp-action', 'polish');
          polishBtn.title = '草稿润色 ' + (config.polishShortcut || 'Alt+Shift+P');
          polishBtn.textContent = '润色';
          polishBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void handlePolishTrigger();
          });

          const menuBtn = document.createElement('button');
          menuBtn.type = 'button';
          menuBtn.className = 'agy-cp-btn agy-cp-btn-icon';
          menuBtn.title = 'Composer Plus 菜单';
          menuBtn.textContent = '⋯';
          menuBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const isOpen = activeMenu?.getAttribute('data-open') === '1';
            if (isOpen) {
              closeMenu();
            } else {
              renderMenuContent();
              activeMenu?.setAttribute('data-open', '1');
            }
          });

          const menu = document.createElement('div');
          menu.className = 'agy-cp-menu';
          menu.setAttribute('data-agy-cp', 'menu');
          menu.setAttribute('data-open', '0');

          tb.appendChild(polishBtn);
          tb.appendChild(menuBtn);
          tb.appendChild(menu);
          anchor.insertAdjacentElement('afterend', tb);
          activeToolbar = tb;
          activeMenu = menu;
        } else {
          activeToolbar = card.querySelector('[data-agy-cp="toolbar"]');
          activeMenu = card.querySelector('[data-agy-cp="menu"]');
        }
      }
      updateAllViews();
    }

    const onKeyDown = (ev) => {
      if (disposed) return;
      if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyP' || String(ev.key || '').toLowerCase() === 'p')) {
        if (config?.features?.draftPolish !== false) {
          ev.preventDefault();
          ev.stopPropagation();
          void handlePolishTrigger();
        }
        return;
      }

      if (!activeEditor || document.activeElement !== activeEditor) return;
      const ghostVisible = activeGhostEl?.getAttribute('data-visible') === '1';
      if (!ghostVisible) return;

      if (ev.key === 'Escape') {
        const route = parseRoute();
        const pred = latestState?.prediction;
        if (pred) {
          dismissedPredictionKey = route.conversationId + ':' + pred.turnEpoch + ':' + pred.text;
        }
        updateGhostDisplay();
        return;
      }

      if (ev.key === 'Tab' && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (isComposing || isPopupMenuVisible(activeEditor)) return;
        if (getEditorPlainText(activeEditor) !== '' || hasStructuredDraftNodes(activeEditor)) return;
        const route = parseRoute();
        if (!route.conversationId || latestState?.conversationId !== route.conversationId) return;
        const predText = latestState?.prediction?.text || '';
        if (!predText) return;
        ev.preventDefault();
        ev.stopPropagation();
        dismissedPredictionKey = route.conversationId + ':' + (latestState?.prediction?.turnEpoch || 0) + ':' + predText;
        replaceEditorTextSafely(activeEditor, predText);
        updateGhostDisplay();
      }
    };

    const onInputOrSelection = () => {
      if (disposed) return;
      updateGhostDisplay();
      if (undoSnapshot && activeEditor && getEditorPlainText(activeEditor) === '') {
        undoSnapshot = null;
      }
    };

    const onCompositionStart = () => {
      isComposing = true;
      updateGhostDisplay();
    };
    const onCompositionEnd = () => {
      isComposing = false;
      updateGhostDisplay();
    };

    const onDocClick = (ev) => {
      if (disposed) return;
      if (activeMenu && activeMenu.getAttribute('data-open') === '1' && !activeToolbar?.contains(ev.target)) {
        closeMenu();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('input', onInputOrSelection, true);
    document.addEventListener('compositionstart', onCompositionStart, true);
    document.addEventListener('compositionend', onCompositionEnd, true);
    document.addEventListener('click', onDocClick, false);

    let mountTimer = null;
    function scheduleEnsureMounted() {
      if (disposed || mountScheduled) return;
      mountScheduled = true;
      mountTimer = setTimeout(() => {
        mountTimer = null;
        mountScheduled = false;
        if (!disposed) ensureMounted();
      }, 180);
    }

    const observer = new MutationObserver((mutations) => {
      if (disposed) return;
      let relevant = false;
      for (const m of mutations) {
        if (m.target && m.target.nodeType === 1 && m.target.closest && m.target.closest('[data-agy-cp]')) {
          continue;
        }
        relevant = true;
        break;
      }
      if (relevant) scheduleEnsureMounted();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    let heartbeatTimer = null;
    async function sendHeartbeat() {
      if (disposed) return;
      ensureMounted();
      const route = parseRoute();
      if (route.conversationId !== lastObservedConversationId) {
        lastObservedConversationId = route.conversationId;
        lastContentSignature = '';
        latestState = null;
        dismissedPredictionKey = '';
        undoSnapshot = null;
        hideBanner();
        updateAllViews();
      }
      const stopBtn = document.querySelector('button.agy-stop-button');
      const stopButtonPresent = Boolean(stopBtn && stopBtn.getBoundingClientRect().width > 0);
      const { stepsDone, stepsTotal, domStageHint } = readDomStepsAndStage();
      const sig = computeFilteredConversationLength();
      const contentGrew = Boolean(lastContentSignature && sig !== lastContentSignature);
      lastContentSignature = sig;

      try {
        const res = await apiFetch('/api/heartbeat', {
          method: 'POST',
          body: {
            targetId: BOOT.targetId,
            conversationId: route.conversationId,
            project: route.project,
            stopButtonPresent,
            stepsDone,
            stepsTotal,
            contentGrew,
            domStageHint,
          },
          timeoutMs: 3000,
        });
        consecutiveFailures = 0;
        const curRoute = parseRoute();
        if (res.config) config = res.config;
        if (res.worker) latestWorker = res.worker;
        hasLastHandoff = Boolean(res.hasLastHandoff);
        if (res.state && curRoute.conversationId === route.conversationId && res.state.conversationId === curRoute.conversationId) {
          latestState = res.state;
        }
        updateAllViews();
        if (res.pendingHandoff && curRoute.conversationId === route.conversationId) {
          void tryAutoClaimPendingHandoff(res.pendingHandoff);
        }
      } catch {
        consecutiveFailures += 1;
        if (consecutiveFailures >= 3) {
          updateAllViews();
        }
      } finally {
        if (!disposed) {
          const nextMs = consecutiveFailures >= 3 ? 5000 : 1000;
          heartbeatTimer = setTimeout(() => void sendHeartbeat(), nextMs);
        }
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (heartbeatTimer) clearTimeout(heartbeatTimer);
      if (pendingBannerTimer) clearTimeout(pendingBannerTimer);
      if (mountTimer) clearTimeout(mountTimer);
      observer.disconnect();
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('input', onInputOrSelection, true);
      document.removeEventListener('compositionstart', onCompositionStart, true);
      document.removeEventListener('compositionend', onCompositionEnd, true);
      document.removeEventListener('click', onDocClick, false);
      document.querySelectorAll('[data-agy-cp]').forEach((el) => el.remove());
      document.querySelectorAll('[data-agy-cp-ghost-host]').forEach((el) => el.removeAttribute('data-agy-cp-ghost-host'));
    }

    window.__AGY_CP__ = {
      version: BOOT.version,
      daemonInstanceId: BOOT.daemonInstanceId,
      targetId: BOOT.targetId,
      dispose,
    };

    ensureMounted();
    void sendHeartbeat();
    return true;
  })()`;
}
