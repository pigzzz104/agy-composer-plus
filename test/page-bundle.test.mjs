import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { BUNDLE_VERSION, buildDisposeExpression, buildInjectionExpression } from '../src/page-bundle.mjs';

function createMockDomEnv({
  conversationId = '11111111-2222-3333-4444-555555555555',
  predictionText = '继续检查样稿的尾注和脚注排版。',
  withLexicalPlaceholder = true,
} = {}) {
  const listeners = new Map();
  const winListeners = new Map();
  const activeObservers = [];
  let pendingRafs = [];
  let rafSeq = 1;
  let nextPrediction = predictionText ? { text: predictionText, turnEpoch: 1 } : null;
  let currentConvId = conversationId;
  let heartbeatCount = 0;
  const prewarmReasons = [];

  function notifyObservers(mutation) {
    for (const obs of activeObservers) {
      if (!obs.active) continue;
      for (const entry of obs.targets) {
        const { target, options } = entry;
        let match = false;
        if (mutation.type === 'childList' && options.childList) {
          match = mutation.target === target || (options.subtree && target.contains(mutation.target));
        } else if (mutation.type === 'characterData' && options.characterData) {
          match = mutation.target === target || (options.subtree && target.contains(mutation.target));
        } else if (mutation.type === 'attributes' && options.attributes) {
          match = mutation.target === target || (options.subtree && target.contains(mutation.target));
        }
        if (match) {
          obs.queue.push(mutation);
          if (!obs.scheduled) {
            obs.scheduled = true;
            queueMicrotask(() => {
              obs.scheduled = false;
              if (!obs.active || obs.queue.length === 0) return;
              const batch = obs.queue.splice(0);
              obs.callback(batch, obs);
            });
          }
          break;
        }
      }
    }
  }

  class MockNode {
    constructor(nodeType) {
      this.nodeType = nodeType;
      this.parentElement = null;
      this.childNodes = [];
    }

    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === doc.documentElement || cur === doc.body || cur === doc.head) return true;
        cur = cur.parentElement;
      }
      return false;
    }

    contains(other) {
      let cur = other;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentElement;
      }
      return false;
    }
  }

  class MockText extends MockNode {
    constructor(data = '') {
      super(3);
      this._data = String(data);
    }

    get data() {
      return this._data;
    }

    set data(val) {
      this._data = String(val);
      notifyObservers({ type: 'characterData', target: this, addedNodes: [], removedNodes: [] });
    }

    get textContent() {
      return this._data;
    }

    set textContent(val) {
      this.data = val;
    }
  }

  class MockElement extends MockNode {
    constructor(tagName) {
      super(1);
      this.tagName = String(tagName || 'DIV').toUpperCase();
      this.attributes = new Map();
      this.style = {};
      this.dataset = {};
      this.className = '';
      this._listeners = new Map();
      this.disabled = false;
      this.checked = false;
      this.type = '';
      this.title = '';
      this.id = '';
    }

    get children() {
      return this.childNodes.filter((n) => n.nodeType === 1);
    }

    get firstChild() {
      return this.childNodes[0] || null;
    }

    get textContent() {
      return this.childNodes.map((n) => n.textContent || '').join('');
    }

    set textContent(val) {
      const removed = this.childNodes.splice(0);
      for (const n of removed) n.parentElement = null;
      const added = [];
      const str = String(val ?? '');
      if (str.length > 0) {
        const tn = new MockText(str);
        tn.parentElement = this;
        this.childNodes.push(tn);
        added.push(tn);
      }
      if (removed.length > 0 || added.length > 0) {
        notifyObservers({ type: 'childList', target: this, addedNodes: added, removedNodes: removed });
      }
    }

    get innerText() {
      return this.textContent;
    }

    set innerHTML(val) {
      this._innerHTML = String(val || '');
    }

    get innerHTML() {
      return this._innerHTML || '';
    }

    setAttribute(name, value) {
      const k = String(name);
      const v = String(value);
      this.attributes.set(k, v);
      if (k === 'class') this.className = v;
      if (k === 'id') this.id = v;
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = v;
      }
      notifyObservers({ type: 'attributes', target: this, attributeName: k, addedNodes: [], removedNodes: [] });
    }

    getAttribute(name) {
      if (name === 'class') return this.className || this.attributes.get('class') || null;
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    }

    hasAttribute(name) {
      return this.attributes.has(name);
    }

    removeAttribute(name) {
      const k = String(name);
      this.attributes.delete(k);
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        delete this.dataset[camel];
      }
      notifyObservers({ type: 'attributes', target: this, attributeName: k, addedNodes: [], removedNodes: [] });
    }

    appendChild(node) {
      if (node.parentElement) {
        const idx = node.parentElement.childNodes.indexOf(node);
        if (idx >= 0) node.parentElement.childNodes.splice(idx, 1);
      }
      node.parentElement = this;
      this.childNodes.push(node);
      notifyObservers({ type: 'childList', target: this, addedNodes: [node], removedNodes: [] });
      return node;
    }

    insertBefore(node, ref) {
      if (node.parentElement) {
        const oldIdx = node.parentElement.childNodes.indexOf(node);
        if (oldIdx >= 0) node.parentElement.childNodes.splice(oldIdx, 1);
      }
      node.parentElement = this;
      const idx = ref ? this.childNodes.indexOf(ref) : -1;
      if (idx >= 0) this.childNodes.splice(idx, 0, node);
      else this.childNodes.push(node);
      notifyObservers({ type: 'childList', target: this, addedNodes: [node], removedNodes: [] });
      return node;
    }

    insertAdjacentElement(pos, el) {
      if (!this.parentElement) return el;
      const idx = this.parentElement.childNodes.indexOf(this);
      if (pos === 'afterend' && idx >= 0) {
        el.parentElement = this.parentElement;
        this.parentElement.childNodes.splice(idx + 1, 0, el);
        notifyObservers({ type: 'childList', target: this.parentElement, addedNodes: [el], removedNodes: [] });
      }
      return el;
    }

    remove() {
      if (!this.parentElement) return;
      const parent = this.parentElement;
      const idx = parent.childNodes.indexOf(this);
      if (idx >= 0) {
        parent.childNodes.splice(idx, 1);
        this.parentElement = null;
        notifyObservers({ type: 'childList', target: parent, addedNodes: [], removedNodes: [this] });
      }
    }

    focus() {
      doc.activeElement = this;
    }

    getBoundingClientRect() {
      return { left: 20, top: 20, width: 400, height: 40, right: 420, bottom: 60 };
    }

    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, new Set());
      this._listeners.get(type).add(fn);
    }

    removeEventListener(type, fn) {
      this._listeners.get(type)?.delete(fn);
    }

    dispatchEvent(ev) {
      ev.target = ev.target || this;
      const path = [];
      let cur = ev.target;
      while (cur) {
        path.push(cur);
        cur = cur.parentElement;
      }
      path.push(doc, win);
      ev.composedPath = () => path;

      const docCap = listeners.get(`${ev.type}:capture`) || new Set();
      for (const fn of Array.from(docCap)) fn(ev);
      const local = this._listeners.get(ev.type) || new Set();
      for (const fn of Array.from(local)) fn(ev);
      const docBubble = listeners.get(`${ev.type}:bubble`) || new Set();
      for (const fn of Array.from(docBubble)) fn(ev);
      return !ev.defaultPrevented;
    }

    matches(selector) {
      const parts = String(selector || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (let raw of parts) {
        if (raw.startsWith(':scope > ')) raw = raw.slice(9).trim();
        if (matchSimpleSelector(this, raw)) return true;
      }
      return false;
    }

    closest(selector) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (cur.matches(selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }

    querySelectorAll(selector) {
      const parts = String(selector || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const out = [];
      const seen = new Set();
      for (const part of parts) {
        if (part.startsWith(':scope > ')) {
          const sub = part.slice(9).trim();
          for (const ch of this.children) {
            if (matchSimpleSelector(ch, sub) && !seen.has(ch)) {
              seen.add(ch);
              out.push(ch);
            }
          }
          continue;
        }
        if (part.includes(' > ')) {
          const [pSel, cSel] = part.split(' > ').map((s) => s.trim());
          const walk = (node) => {
            for (const ch of node.children) {
              if (matchSimpleSelector(ch, cSel) && node.nodeType === 1 && matchSimpleSelector(node, pSel) && !seen.has(ch)) {
                seen.add(ch);
                out.push(ch);
              }
              walk(ch);
            }
          };
          walk(this);
          continue;
        }
        const walk = (node) => {
          for (const ch of node.children) {
            if (matchSimpleSelector(ch, part) && !seen.has(ch)) {
              seen.add(ch);
              out.push(ch);
            }
            walk(ch);
          }
        };
        walk(this);
      }
      return out;
    }

    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
  }

  function matchSimpleSelector(el, sel) {
    if (!el || el.nodeType !== 1 || !sel) return false;
    let rest = sel.trim();
    const tagMatch = rest.match(/^[a-zA-Z0-9_-]+/);
    if (tagMatch) {
      if (el.tagName !== tagMatch[0].toUpperCase()) return false;
      rest = rest.slice(tagMatch[0].length);
    }
    const tokenRe = /(\.[a-zA-Z0-9_-]+)|(\[([^\]=*]+)(\*)?(?:="([^"]*)")?\])/g;
    let m;
    let matchedLen = 0;
    while ((m = tokenRe.exec(rest)) !== null) {
      matchedLen += m[0].length;
      if (m[1]) {
        const cls = m[1].slice(1);
        const classes = String(el.className || '').split(/\s+/).filter(Boolean);
        if (!classes.includes(cls)) return false;
      } else if (m[2]) {
        const attrName = m[3];
        const isContains = m[4] === '*';
        const expected = m[5];
        if (!el.hasAttribute(attrName)) return false;
        const actual = String(el.getAttribute(attrName) || '');
        if (expected !== undefined) {
          if (isContains) {
            if (!actual.includes(expected)) return false;
          } else if (actual !== expected) {
            return false;
          }
        }
      }
    }
    return matchedLen === rest.length;
  }

  class MockMutationObserver {
    constructor(callback) {
      this.callback = callback;
      this.targets = [];
      this.queue = [];
      this.active = false;
      this.scheduled = false;
      activeObservers.push(this);
    }

    observe(target, options = {}) {
      this.active = true;
      this.targets.push({ target, options });
    }

    disconnect() {
      this.active = false;
      this.targets = [];
      this.queue = [];
    }
  }

  const doc = {
    hidden: false,
    title: '测试会话 - Antigravity',
    activeElement: null,
    documentElement: new MockElement('html'),
    head: new MockElement('head'),
    body: new MockElement('body'),
    createElement(tag) {
      return new MockElement(tag);
    },
    createTextNode(text) {
      return new MockText(text);
    },
    createRange() {
      return { selectNodeContents() {}, collapse() {} };
    },
    execCommand() {
      return false;
    },
    querySelector(sel) {
      return this.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      return this.documentElement.querySelectorAll(sel);
    },
    addEventListener(type, fn, capture = false) {
      const key = `${type}:${capture ? 'capture' : 'bubble'}`;
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key).add(fn);
    },
    removeEventListener(type, fn, capture = false) {
      const key = `${type}:${capture ? 'capture' : 'bubble'}`;
      listeners.get(key)?.delete(fn);
    },
  };
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);

  const convView = new MockElement('div');
  convView.setAttribute('data-testid', 'conversation-view');
  const viewport = new MockElement('div');
  viewport.setAttribute('data-testid', 'autoscroll-viewport');
  convView.appendChild(viewport);

  const inputBox = new MockElement('div');
  inputBox.setAttribute('data-testid', 'agent-input-box');
  const composerOuter = new MockElement('div');
  composerOuter.setAttribute('class', 'surface-composer');
  const composerCard = new MockElement('div');
  composerCard.setAttribute('class', 'surface-composer-card');

  const editorHost = new MockElement('div');
  editorHost.setAttribute('class', 'relative w-full');

  const editor = new MockElement('div');
  editor.setAttribute('data-lexical-editor', 'true');
  editor.setAttribute('contenteditable', 'true');
  editor.setAttribute('role', 'combobox');
  editorHost.appendChild(editor);

  let nativePlaceholder = null;
  if (withLexicalPlaceholder) {
    nativePlaceholder = new MockElement('p');
    nativePlaceholder.setAttribute('data-lexical-placeholder', 'true');
    nativePlaceholder.setAttribute('class', 'pointer-events-none');
    nativePlaceholder.textContent = '随时提问，@ 可提及，/ 可执行操作';
    editorHost.appendChild(nativePlaceholder);
  }

  const toolbarRow = new MockElement('div');
  const modelBtn = new MockElement('button');
  modelBtn.setAttribute('aria-label', '选择模型');
  modelBtn.textContent = 'Gemini Neon';
  toolbarRow.appendChild(modelBtn);

  composerCard.appendChild(editorHost);
  composerCard.appendChild(toolbarRow);
  composerOuter.appendChild(composerCard);
  inputBox.appendChild(composerOuter);
  convView.appendChild(inputBox);
  doc.body.appendChild(convView);

  const locationObj = {
    pathname: `/c/${currentConvId}`,
    search: '',
  };

  const win = {
    document: doc,
    location: locationObj,
    innerWidth: 1200,
    innerHeight: 800,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
    dispatchEvent(ev) {
      for (const fn of Array.from(winListeners.get(ev.type) || [])) fn(ev);
    },
    getSelection() {
      return { removeAllRanges() {}, addRange() {} };
    },
    matchMedia() {
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
  };

  class MockDataTransfer {
    constructor() {
      this._data = new Map();
      this.files = [];
      this.items = [];
    }
    get types() {
      return Array.from(this._data.keys());
    }
    setData(type, val) {
      this._data.set(type, String(val));
    }
    getData(type) {
      return this._data.get(type) || '';
    }
  }

  class MockEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.bubbles = Boolean(init.bubbles);
      this.cancelable = Boolean(init.cancelable);
      this.isTrusted = init.isTrusted ?? false;
      this.defaultPrevented = false;
      this.clipboardData = init.clipboardData || null;
      this.dataTransfer = init.dataTransfer || null;
      this.inputType = init.inputType || '';
      this.data = init.data ?? null;
      this.key = init.key || '';
      this.code = init.code || '';
      this.shiftKey = Boolean(init.shiftKey);
      this.ctrlKey = Boolean(init.ctrlKey);
      this.metaKey = Boolean(init.metaKey);
      this.altKey = Boolean(init.altKey);
    }
    preventDefault() {
      this.defaultPrevented = true;
    }
    stopPropagation() {}
  }

  const context = {
    window: win,
    document: doc,
    location: locationObj,
    navigator: { clipboard: { writeText: async () => {} } },
    Node: { DOCUMENT_POSITION_FOLLOWING: 4 },
    MutationObserver: MockMutationObserver,
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    DataTransfer: MockDataTransfer,
    ClipboardEvent: MockEvent,
    Event: MockEvent,
    AbortController,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    requestAnimationFrame(cb) {
      const id = rafSeq++;
      pendingRafs.push({ id, cb });
      return id;
    },
    cancelAnimationFrame(id) {
      pendingRafs = pendingRafs.filter((item) => item.id !== id);
    },
    getComputedStyle(el) {
      if (el === toolbarRow) {
        return { display: 'flex', flexDirection: 'row' };
      }
      return {
        display: 'block',
        flexDirection: 'column',
        position: 'static',
        zIndex: 'auto',
        colorScheme: 'light',
        backgroundColor: 'rgb(255, 255, 255)',
        fontFamily: 'sans-serif',
        fontSize: '14px',
        lineHeight: '24px',
        paddingTop: '8px',
        paddingRight: '8px',
        paddingBottom: '8px',
        paddingLeft: '8px',
        letterSpacing: 'normal',
      };
    },
    async fetch(url, opts = {}) {
      if (String(url).endsWith('/api/prewarm')) {
        const body = JSON.parse(opts.body || '{}');
        prewarmReasons.push(String(body.reason || ''));
        return { ok: true, status: 200, async json() { return { ok: true, warmed: true, reason: 'spawned' }; } };
      }
      if (String(url).endsWith('/api/heartbeat')) {
        heartbeatCount += 1;
        const body = JSON.parse(opts.body || '{}');
        return {
          ok: true,
          status: 200,
          async json() {
            return {
              ok: true,
              config: {
                features: { progressBar: true, ghostPredict: true, draftPolish: true, exportHandoff: true },
                staleWarnSec: 15,
              },
              state: {
                conversationId: body.conversationId,
                phase: 'idle',
                turnEpoch: 1,
                prediction: body.conversationId === currentConvId ? nextPrediction : null,
              },
              hasLastHandoff: false,
            };
          },
        };
      }
      return { ok: true, status: 200, async json() { return { ok: true }; } };
    },
  };

  function flushRafs() {
    const batch = pendingRafs.splice(0);
    for (const item of batch) item.cb(Date.now());
  }

  async function flushMicrotasksAndRafs(rounds = 3) {
    for (let i = 0; i < rounds; i++) {
      await new Promise((r) => setImmediate(r));
      flushRafs();
    }
  }

  function mountBundle() {
    const expr = buildInjectionExpression({
      bridgePort: 65500,
      bridgeToken: 'test-token',
      daemonInstanceId: 'inst-test',
      targetId: 'target-test',
      config: { features: { progressBar: true, ghostPredict: true, draftPolish: true, exportHandoff: true }, staleWarnSec: 15 },
    });
    vm.runInNewContext(expr, context);
  }

  function disposeBundle() {
    vm.runInNewContext(buildDisposeExpression('inst-test'), context);
  }

  function getGhostEl() {
    return editorHost.querySelector('.agy-cp-ghost');
  }

  function setLexicalContent(text) {
    editor.textContent = '';
    if (text) {
      const p = doc.createElement('p');
      const sp = doc.createElement('span');
      sp.textContent = text;
      p.appendChild(sp);
      editor.appendChild(p);
      if (nativePlaceholder && nativePlaceholder.parentElement) {
        nativePlaceholder.remove();
      }
    } else if (withLexicalPlaceholder && nativePlaceholder && !nativePlaceholder.parentElement) {
      editorHost.appendChild(nativePlaceholder);
    }
  }

  return {
    win,
    doc,
    editor,
    editorHost,
    locationObj,
    MockDataTransfer,
    MockEvent,
    mountBundle,
    disposeBundle,
    flushRafs,
    flushMicrotasksAndRafs,
    getGhostEl,
    setLexicalContent,
    setNativePlaceholder(present) {
      if (!nativePlaceholder) return;
      if (present && !nativePlaceholder.parentElement) editorHost.appendChild(nativePlaceholder);
      if (!present && nativePlaceholder.parentElement) nativePlaceholder.remove();
    },
    setRoute(cid) {
      currentConvId = cid;
      locationObj.pathname = cid ? `/c/${cid}` : '/';
    },
    setPrediction(pred) {
      nextPrediction = pred;
    },
    getHeartbeatCount: () => heartbeatCount,
    getPrewarmReasons: () => [...prewarmReasons],
    getListeners: () => listeners,
    getWinListeners: () => winListeners,
  };
}

test('Lexical 拦截 paste 且不触发 input 时，粘贴文本瞬间零延迟隐藏补全建议', async () => {
  const env = createMockDomEnv();
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();

    const ghost = env.getGhostEl();
    assert.ok(ghost);
    assert.equal(ghost.getAttribute('data-visible'), '1');
    assert.equal(env.editorHost.getAttribute('data-agy-cp-ghost-host'), '1');
    assert.equal(env.editorHost.getAttribute('data-agy-cp-has-lexical-placeholder'), '1');

    env.editor.focus();
    // 模拟 Lexical 监听 paste 并 preventDefault 后延迟写入 DOM，且完全不派发 input 事件
    env.editor.addEventListener('paste', (ev) => {
      ev.preventDefault();
      queueMicrotask(() => {
        env.setLexicalContent(ev.clipboardData.getData('text/plain'));
      });
    });

    const dt = new env.MockDataTransfer();
    dt.setData('text/plain', 'modern-web-guidance plugin');
    env.editor.dispatchEvent(new env.MockEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));

    // 同步阶段（Lexical 尚未写入 DOM）已立即隐藏，彻底杜绝哪怕一帧的重叠
    assert.equal(ghost.getAttribute('data-visible'), '0');
    assert.equal(env.editorHost.hasAttribute('data-agy-cp-ghost-host'), false);

    // 即使在 Lexical 提交完成前触发视图刷新，也不会闪回补全文本
    env.flushRafs();
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 微任务提交完成后保持隐藏
    await env.flushMicrotasksAndRafs();
    assert.equal(env.editor.textContent, 'modern-web-guidance plugin');
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 清空内容（不触发 input，仅通过 DOM 变更模拟 Cmd+Z / Cmd+X）后自动恢复补全建议
    env.setLexicalContent('');
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');
  } finally {
    env.disposeBundle();
  }
});

test('无 paste 事件直接通过 DOM 变更写入文本或空格与换行时，MutationObserver 在微任务内隐藏补全', async () => {
  const env = createMockDomEnv({ withLexicalPlaceholder: false });
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();
    const ghost = env.getGhostEl();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 仅粘贴空格（trim 后为空字符串）也应视为非空，避免光标和补全重叠
    env.setLexicalContent('   ');
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 清空恢复
    env.setLexicalContent('');
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // Shift+Enter 插入多行空段落
    const p1 = env.doc.createElement('p');
    p1.appendChild(env.doc.createElement('br'));
    const p2 = env.doc.createElement('p');
    p2.appendChild(env.doc.createElement('br'));
    env.editor.appendChild(p1);
    env.editor.appendChild(p2);
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 恢复单空段落
    p2.remove();
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');
  } finally {
    env.disposeBundle();
  }
});

test('仅粘贴图片附件时补全建议保持可见且不闪烁', async () => {
  const env = createMockDomEnv();
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();
    const ghost = env.getGhostEl();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    env.editor.focus();
    const dt = new env.MockDataTransfer();
    dt.files = [{ name: 'screenshot.png', type: 'image/png' }];
    dt.items = [{ kind: 'file', type: 'image/png' }];
    // macOS Finder 复制图片时常见 text/plain 带文件名但只附加图片
    dt.setData('text/plain', 'screenshot.png');

    env.editor.dispatchEvent(new env.MockEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    assert.equal(ghost.getAttribute('data-visible'), '1');

    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');
  } finally {
    env.disposeBundle();
  }
});

test('beforeinput、drop 与 Tab 采纳在提交完成前即隐藏补全，且卸载后完整清理监听器与属性', async () => {
  const env = createMockDomEnv();
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();
    const ghost = env.getGhostEl();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // beforeinput 拦截插入
    env.editor.focus();
    env.editor.dispatchEvent(new env.MockEvent('beforeinput', { inputType: 'insertFromPaste', bubbles: true }));
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 若操作被取消导致编辑器仍空，抑制窗口结束后自动恢复
    await new Promise((r) => setTimeout(r, 260));
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 拖拽文本到编辑器
    const dropDt = new env.MockDataTransfer();
    dropDt.setData('text/plain', 'dragged text');
    env.editor.dispatchEvent(new env.MockEvent('drop', { dataTransfer: dropDt, bubbles: true }));
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 切换路由时立刻隐藏旧会话补全
    env.setLexicalContent('');
    await new Promise((r) => setTimeout(r, 300));
    await env.flushMicrotasksAndRafs();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    env.setRoute('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
    env.win.dispatchEvent(new env.MockEvent('popstate'));
    assert.equal(ghost.getAttribute('data-visible'), '0');
  } finally {
    env.disposeBundle();
  }

  // 验证 dispose 彻底清理了属性与事件监听
  assert.equal(env.editorHost.hasAttribute('data-agy-cp-ghost-host'), false);
  assert.equal(env.editorHost.hasAttribute('data-agy-cp-has-lexical-placeholder'), false);
  for (const set of env.getListeners().values()) {
    assert.equal(set.size, 0);
  }
  for (const set of env.getWinListeners().values()) {
    assert.equal(set.size, 0);
  }
});

test('Tab 采纳补全在异步写入提交完成前即隐藏补全，且外部输入框输入法合成不干扰主编辑器补全', async () => {
  const env = createMockDomEnv();
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();
    const ghost = env.getGhostEl();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 其他输入框触发 compositionstart 不应误隐藏主编辑器补全
    const otherInput = env.doc.createElement('input');
    env.doc.body.appendChild(otherInput);
    otherInput.dispatchEvent(new env.MockEvent('compositionstart', { bubbles: true }));
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 主编辑器内触发 compositionstart 立即隐藏，compositionend 空串恢复
    env.editor.focus();
    env.editor.dispatchEvent(new env.MockEvent('compositionstart', { bubbles: true }));
    assert.equal(ghost.getAttribute('data-visible'), '0');
    env.editor.dispatchEvent(new env.MockEvent('compositionend', { data: '', bubbles: true }));
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 模拟 Lexical 接收 Tab 触发的合成 paste
    env.editor.addEventListener('paste', (ev) => {
      ev.preventDefault();
      env.setLexicalContent(ev.clipboardData.getData('text/plain'));
    });

    env.editor.dispatchEvent(new env.MockEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    // 在 replaceEditorTextSafely 等待提交前已立即隐藏，杜绝 Tab 采纳期间文字重叠
    assert.equal(ghost.getAttribute('data-visible'), '0');

    // 推进等待写入完成
    for (let i = 0; i < 6; i++) {
      env.flushRafs();
      await new Promise((r) => setTimeout(r, 25));
    }
    assert.equal(env.editor.textContent, '继续检查样稿的尾注和脚注排版。');
    assert.equal(ghost.getAttribute('data-visible'), '0');
  } finally {
    env.disposeBundle();
  }
});

test('输入草稿与展开菜单按意图触发 /api/prewarm 预热，且版本号递增为 1.5.6', async () => {
  const env = createMockDomEnv();
  try {
    env.mountBundle();
    await env.flushMicrotasksAndRafs();

    // 输入达到 4 字符触发草稿预热
    env.setLexicalContent('帮我润色一下这段需求');
    await env.flushMicrotasksAndRafs();
    await new Promise((r) => setTimeout(r, 380));
    await env.flushMicrotasksAndRafs();
    assert.deepEqual(env.getPrewarmReasons(), ['draft']);

    const styleEl = env.doc.head.querySelector('style[data-agy-cp="style"]');
    assert.ok(styleEl);
    assert.equal(BUNDLE_VERSION, '1.5.6');
    assert.match(styleEl.textContent, /\[data-agy-cp="bar-stack"\]\s*\{[^}]*z-index:\s*5;/);
    assert.match(
      styleEl.textContent,
      /\[data-agy-cp="bar-stack"\]:has\(~ \* \[role="listbox"\]:not\(\[hidden\]\):not\(\[aria-hidden="true"\]\)\)/
    );
    assert.match(
      styleEl.textContent,
      /\[data-agy-cp-ghost-host="1"\]\[data-agy-cp-has-lexical-placeholder="1"\]:not\(:has\(\[data-lexical-placeholder="true"\]\)\)\s+\.agy-cp-ghost/
    );
  } finally {
    env.disposeBundle();
  }
});

test('execCommand insertText 同步触发 isTrusted=true 的 beforeinput/input 时，fallback 写入仍判定成功', async () => {
  const env = createMockDomEnv();
  try {
    env.doc.execCommand = (cmd, _ui, value) => {
      if (cmd !== 'insertText') return false;
      env.editor.dispatchEvent(new env.MockEvent('beforeinput', { inputType: 'insertText', isTrusted: true, bubbles: true }));
      env.setLexicalContent(String(value || ''));
      env.editor.dispatchEvent(new env.MockEvent('input', { inputType: 'insertText', isTrusted: true, bubbles: true }));
      return true;
    };

    env.mountBundle();
    await env.flushMicrotasksAndRafs();
    const ghost = env.getGhostEl();
    assert.equal(ghost.getAttribute('data-visible'), '1');

    // 不注册 paste 处理器，迫使 Tab 采纳走 execCommand('insertText') fallback
    env.editor.focus();
    env.editor.dispatchEvent(new env.MockEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));

    for (let i = 0; i < 12; i++) {
      env.flushRafs();
      await new Promise((r) => setTimeout(r, 15));
    }

    assert.equal(env.editor.textContent, '继续检查样稿的尾注和脚注排版。');
    assert.equal(ghost.getAttribute('data-visible'), '0');
  } finally {
    env.disposeBundle();
  }
});
