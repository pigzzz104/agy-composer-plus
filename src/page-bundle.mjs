export const BUNDLE_VERSION = '1.5.7';

const PAGE_CSS = `
:root,
:root[data-agy-cp-theme="light"] {
  --agy-cp-scheme: light;
  --agy-cp-fg: var(--foreground, #111827);
  --agy-cp-muted: var(--muted-foreground, #64748b);
  --agy-cp-accent: var(--primary, #4f46e5);
  --agy-cp-accent-end: color-mix(in oklab, var(--primary, #6366f1) 66%, #ffffff);
  --agy-cp-accent-soft: color-mix(in oklab, var(--primary, #4f46e5) 12%, transparent);
  --agy-cp-accent-border: color-mix(in oklab, var(--primary, #4f46e5) 24%, transparent);
  --agy-cp-bar-bg: color-mix(in oklab, var(--glass, var(--card, #fcfcfd)) var(--gwt-bubble-opacity-pct, 38%), transparent);
  --agy-cp-banner-bg: color-mix(in oklab, var(--glass, var(--card, #fcfcfd)) clamp(58%, calc(var(--gwt-bubble-opacity-pct, 40%) + 20%), 84%), transparent);
  --agy-cp-menu-bg: color-mix(in oklab, var(--popover, var(--card, #fcfcfd)) 92%, transparent);
  --agy-cp-border: var(--gwt-lg-border, var(--glass-border, color-mix(in oklab, var(--border, rgba(148, 163, 184, 0.28)) 88%, transparent)));
  --agy-cp-sep: color-mix(in oklab, var(--border, rgba(148, 163, 184, 0.28)) 85%, transparent);
  --agy-cp-bar-shadow: var(--gwt-lg-card-shadow, 0 4px 16px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.42));
  --agy-cp-banner-shadow: var(--gwt-lg-popover-shadow, 0 8px 24px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.42));
  --agy-cp-menu-shadow: 0 18px 42px rgba(15, 23, 42, 0.18), 0 2px 8px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.46);
  --agy-cp-track: color-mix(in oklab, var(--foreground, #0f172a) 11%, transparent);
  --agy-cp-hover: color-mix(in oklab, var(--foreground, #0f172a) 7%, transparent);
  --agy-cp-menu-hover: color-mix(in oklab, var(--primary, var(--foreground, #4f46e5)) 11%, transparent);
  --agy-cp-pill-hover: color-mix(in oklab, var(--secondary, rgba(15, 23, 42, 0.09)) 82%, transparent);
  --agy-cp-btn-bg: color-mix(in oklab, var(--card, #ffffff) 56%, transparent);
  --agy-cp-ghost-fg: color-mix(in oklab, var(--muted-foreground, #64748b) 76%, transparent);
  --agy-cp-badge-bg: color-mix(in oklab, var(--card, #ffffff) 54%, transparent);
  --agy-cp-badge-border: color-mix(in oklab, var(--border, rgba(148, 163, 184, 0.38)) 95%, transparent);
  --agy-cp-switch-off: color-mix(in oklab, var(--foreground, #64748b) 22%, transparent);
  --agy-cp-switch-knob: #ffffff;
  --agy-cp-stale-dot: #f59e0b;
  --agy-cp-stale-border: color-mix(in oklab, #f59e0b 52%, var(--agy-cp-border));
  --agy-cp-stale-fg: color-mix(in oklab, #d97706 82%, var(--agy-cp-fg));
}
:root[data-agy-cp-theme="dark"] {
  --agy-cp-scheme: dark;
  --agy-cp-fg: var(--foreground, #f1f5f9);
  --agy-cp-muted: var(--muted-foreground, #94a3b8);
  --agy-cp-accent: var(--primary, #818cf8);
  --agy-cp-accent-end: color-mix(in oklab, var(--primary, #818cf8) 72%, #c7d2fe);
  --agy-cp-accent-soft: color-mix(in oklab, var(--primary, #818cf8) 20%, transparent);
  --agy-cp-accent-border: color-mix(in oklab, var(--primary, #818cf8) 36%, transparent);
  --agy-cp-bar-bg: color-mix(in oklab, var(--glass, var(--card, #1c202c)) var(--gwt-bubble-opacity-pct, 46%), transparent);
  --agy-cp-banner-bg: color-mix(in oklab, var(--glass, var(--card, #1c202c)) clamp(68%, calc(var(--gwt-bubble-opacity-pct, 46%) + 24%), 90%), transparent);
  --agy-cp-menu-bg: color-mix(in oklab, var(--popover, var(--card, #1b1f2b)) 92%, transparent);
  --agy-cp-border: var(--gwt-lg-border, var(--glass-border, color-mix(in oklab, var(--border, rgba(255, 255, 255, 0.14)) 95%, rgba(255, 255, 255, 0.08))));
  --agy-cp-sep: color-mix(in oklab, var(--border, rgba(255, 255, 255, 0.12)) 95%, transparent);
  --agy-cp-bar-shadow: var(--gwt-lg-card-shadow, 0 8px 24px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.1));
  --agy-cp-banner-shadow: var(--gwt-lg-popover-shadow, 0 12px 30px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.11));
  --agy-cp-menu-shadow: 0 20px 48px rgba(0, 0, 0, 0.52), 0 4px 12px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  --agy-cp-track: color-mix(in oklab, var(--foreground, #f8fafc) 14%, transparent);
  --agy-cp-hover: color-mix(in oklab, var(--foreground, #f8fafc) 10%, transparent);
  --agy-cp-menu-hover: color-mix(in oklab, var(--primary, var(--foreground, #818cf8)) 18%, transparent);
  --agy-cp-pill-hover: color-mix(in oklab, var(--secondary, rgba(255, 255, 255, 0.1)) 90%, transparent);
  --agy-cp-btn-bg: color-mix(in oklab, var(--card, #272c3a) 68%, transparent);
  --agy-cp-ghost-fg: color-mix(in oklab, var(--muted-foreground, #94a3b8) 74%, transparent);
  --agy-cp-badge-bg: color-mix(in oklab, var(--card, #272c3a) 72%, transparent);
  --agy-cp-badge-border: color-mix(in oklab, var(--border, rgba(255, 255, 255, 0.18)) 100%, transparent);
  --agy-cp-switch-off: color-mix(in oklab, var(--foreground, #cbd5e1) 24%, transparent);
  --agy-cp-switch-knob: #f8fafc;
  --agy-cp-stale-dot: #fbbf24;
  --agy-cp-stale-border: color-mix(in oklab, #fbbf24 48%, var(--agy-cp-border));
  --agy-cp-stale-fg: color-mix(in oklab, #fcd34d 86%, var(--agy-cp-fg));
}
[data-agy-cp="bar-stack"] {
  display: none;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
  position: relative;
  z-index: 5;
  flex: 0 0 auto;
}
[data-agy-cp="bar-stack"][data-has-visible="1"] {
  display: flex;
}
[data-agy-cp="bar-stack"]:has(~ * [role="listbox"]:not([hidden]):not([aria-hidden="true"])),
[data-agy-cp="bar-stack"]:has(~ * [role="menu"]:not([hidden]):not([aria-hidden="true"])),
[data-agy-cp="bar-stack"]:has(~ * [contenteditable="true"][aria-expanded="true"]) {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
[data-agy-cp="progress-bar"] {
  position: relative;
  width: 100%;
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 14px;
  border-radius: 16px;
  font-size: 12px;
  line-height: 1.38;
  color-scheme: var(--agy-cp-scheme);
  color: var(--agy-cp-fg);
  background-color: var(--agy-cp-bar-bg);
  background-image: var(--gwt-lg-sheen-soft, var(--gwt-lg-sheen, none));
  border: 1px solid var(--agy-cp-border);
  backdrop-filter: var(--gwt-lg-sticky-backdrop, blur(14px) saturate(1.18));
  -webkit-backdrop-filter: var(--gwt-lg-sticky-backdrop, blur(14px) saturate(1.18));
  box-shadow: var(--agy-cp-bar-shadow);
  box-sizing: border-box;
  pointer-events: auto;
  transition: border-color 180ms ease, color 180ms ease, background-color 180ms ease;
}
[data-agy-cp="action-banner"] {
  position: relative;
  width: 100%;
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 14px;
  border-radius: 16px;
  font-size: 12px;
  line-height: 1.4;
  color-scheme: var(--agy-cp-scheme);
  color: var(--agy-cp-fg);
  background-color: var(--agy-cp-banner-bg);
  background-image: var(--gwt-lg-sheen-soft, var(--gwt-lg-sheen, none));
  border: 1px solid var(--agy-cp-border);
  backdrop-filter: var(--gwt-lg-panel-backdrop, blur(18px) saturate(1.25));
  -webkit-backdrop-filter: var(--gwt-lg-panel-backdrop, blur(18px) saturate(1.25));
  box-shadow: var(--agy-cp-banner-shadow);
  box-sizing: border-box;
  pointer-events: auto;
  transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease;
}
[data-agy-cp="progress-bar"][data-visible="1"],
[data-agy-cp="action-banner"][data-visible="1"] {
  display: flex;
}
[data-main-content-body="true"][data-gwt-resizing="1"] [data-agy-cp="progress-bar"],
[data-main-content-body="true"][data-gwt-resizing="1"] [data-agy-cp="action-banner"] {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
[data-agy-cp="progress-bar"][data-stale="1"] {
  border-color: var(--agy-cp-stale-border);
}
[data-agy-cp="progress-bar"][data-stale="1"] .agy-cp-stage {
  color: var(--agy-cp-stale-fg);
}
.agy-cp-prog-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.agy-cp-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--agy-cp-accent);
  box-shadow: 0 0 0 2.5px color-mix(in oklab, var(--agy-cp-accent) 20%, transparent);
  flex: 0 0 auto;
  animation: agy-cp-pulse 1.5s ease-in-out infinite;
}
[data-agy-cp="progress-bar"][data-stale="1"] .agy-cp-dot {
  background: var(--agy-cp-stale-dot);
  box-shadow: 0 0 0 2.5px color-mix(in oklab, var(--agy-cp-stale-dot) 24%, transparent);
  animation: none;
}
.agy-cp-track {
  width: 64px;
  height: 4px;
  border-radius: 999px;
  background: var(--agy-cp-track);
  overflow: hidden;
  flex: 0 0 auto;
  position: relative;
}
.agy-cp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--agy-cp-accent), var(--agy-cp-accent-end));
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cp-fill.indeterminate {
  width: 40%;
  position: absolute;
  left: -40%;
  animation: agy-cp-slide 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
[data-agy-cp="progress-bar"][data-stale="1"] .agy-cp-fill {
  background: linear-gradient(90deg, var(--agy-cp-stale-dot), #fcd34d);
  animation: none;
  opacity: 0.78;
}
[data-agy-cp="progress-bar"][data-stale="1"] .agy-cp-fill.indeterminate {
  left: 0;
  width: 28%;
}
.agy-cp-pct-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--agy-cp-accent);
  background: var(--agy-cp-accent-soft);
  border: 1px solid var(--agy-cp-accent-border);
  flex: 0 0 auto;
  white-space: nowrap;
}
.agy-cp-stage {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--agy-cp-fg);
}
.agy-cp-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.agy-cp-rate-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--agy-cp-accent);
  background: var(--agy-cp-accent-soft);
}
.agy-cp-rate-pill[data-kind="waiting"] {
  color: var(--agy-cp-muted);
  background: var(--agy-cp-track);
  font-weight: 500;
}
.agy-cp-elapsed {
  font-size: 11.5px;
  color: var(--agy-cp-muted);
  opacity: 0.88;
}
.agy-cp-ghost {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
  overflow: hidden;
  color: var(--agy-cp-ghost-fg);
  z-index: 2;
  display: none;
  align-items: flex-start;
  box-sizing: border-box;
  max-width: 100%;
}
.agy-cp-ghost[data-visible="1"] {
  display: flex;
}
.agy-cp-ghost-line {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
}
.agy-cp-ghost-text {
  min-width: 0;
  flex: 0 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cp-ghost-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  margin-left: 8px;
  padding: 0 6px;
  height: 18px;
  border-radius: 5px;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1;
  border: 1px solid var(--agy-cp-badge-border);
  background: var(--agy-cp-badge-bg);
  color: var(--agy-cp-muted);
  box-sizing: border-box;
}
[data-agy-cp-ghost-host="1"] [data-placeholder],
[data-agy-cp-ghost-host="1"] [data-lexical-placeholder="true"],
[data-agy-cp-ghost-host="1"] .pointer-events-none:not(.agy-cp-ghost) {
  opacity: 0 !important;
}
[data-agy-cp-ghost-host="1"][data-agy-cp-has-lexical-placeholder="1"]:not(:has([data-lexical-placeholder="true"])) .agy-cp-ghost {
  display: none !important;
}
[data-agy-cp="toolbar"] {
  display: inline-flex;
  align-items: center;
  position: relative;
  flex: 0 0 auto;
  height: 28px;
}
.agy-cp-split {
  display: inline-flex;
  align-items: center;
  height: 28px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.agy-cp-split:hover,
.agy-cp-split[data-menu-open="1"] {
  background: var(--agy-cp-pill-hover);
  border-color: var(--agy-cp-sep);
}
.agy-cp-split-main,
.agy-cp-split-drop {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  border: none;
  background: transparent;
  color: var(--secondary-foreground, var(--agy-cp-fg));
  cursor: pointer;
  padding: 0;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
}
.agy-cp-split-main {
  padding: 0 6px 0 8px;
  border-radius: 999px 0 0 999px;
}
.agy-cp-split-drop {
  padding: 0 7px 0 5px;
  border-radius: 0 999px 999px 0;
}
.agy-cp-split[data-polish-hidden="1"] .agy-cp-split-drop {
  padding: 0 8px;
  border-radius: 999px;
}
.agy-cp-split-main:hover,
.agy-cp-split-drop:hover {
  background: var(--agy-cp-hover);
}
.agy-cp-split-main:disabled {
  opacity: 0.55;
  cursor: wait;
}
.agy-cp-split-div {
  width: 1px;
  height: 12px;
  background: color-mix(in oklab, var(--agy-cp-fg) 18%, transparent);
  flex: 0 0 auto;
  pointer-events: none;
}
.agy-cp-chevron {
  transition: transform 160ms ease;
}
.agy-cp-split[data-menu-open="1"] .agy-cp-chevron {
  transform: rotate(180deg);
}
.agy-cp-spin {
  animation: agy-cp-spin 0.9s linear infinite;
}
.agy-cp-menu {
  position: fixed;
  min-width: 244px;
  padding: 8px;
  border-radius: 16px;
  color-scheme: var(--agy-cp-scheme);
  background-color: var(--agy-cp-menu-bg);
  background-image: var(--gwt-lg-sheen-soft, var(--gwt-lg-sheen, none));
  color: var(--popover-foreground, var(--agy-cp-fg));
  border: 1px solid var(--agy-cp-border);
  backdrop-filter: blur(26px) saturate(1.45);
  -webkit-backdrop-filter: blur(26px) saturate(1.45);
  box-shadow: var(--agy-cp-menu-shadow);
  z-index: 35;
  display: none;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  transform-origin: bottom left;
}
.agy-cp-menu[data-placement="down"] {
  transform-origin: top left;
}
.agy-cp-menu[data-open="1"] {
  display: flex;
  animation: agy-cp-pop 140ms cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cp-menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  flex: 0 0 auto;
  transition: background-color 120ms ease;
}
.agy-cp-menu-item:hover:not(:disabled) {
  background: var(--agy-cp-menu-hover);
}
.agy-cp-menu-item:disabled {
  opacity: 0.48;
  cursor: wait;
}
.agy-cp-menu-item svg {
  flex: 0 0 auto;
  opacity: 0.84;
}
.agy-cp-menu-sep {
  height: 1px;
  margin: 5px 8px;
  background: var(--agy-cp-sep);
  flex: 0 0 auto;
}
.agy-cp-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 10px;
  font-size: 12.5px;
  cursor: pointer;
  border-radius: 10px;
  flex: 0 0 auto;
  transition: background-color 120ms ease;
}
.agy-cp-toggle-row:hover {
  background: var(--agy-cp-hover);
}
.agy-cp-switch {
  position: relative;
  display: inline-block;
  width: 34px;
  height: 19px;
  flex-shrink: 0;
}
.agy-cp-switch input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}
.agy-cp-switch span {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--agy-cp-switch-off);
  transition: background-color 150ms ease;
}
.agy-cp-switch span::after {
  content: "";
  position: absolute;
  left: 2px;
  top: 2px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--agy-cp-switch-knob);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
  transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cp-switch input:checked + span {
  background: var(--agy-cp-accent);
}
.agy-cp-switch input:checked + span::after {
  transform: translateX(15px);
}
.agy-cp-worker-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px 4px;
  font-size: 11.5px;
  color: var(--agy-cp-muted);
}
.agy-cp-worker-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.agy-cp-worker-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--agy-cp-muted) 60%, transparent);
  flex: 0 0 auto;
}
.agy-cp-worker-dot[data-active="1"] {
  background: #10b981;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.24);
}
.agy-cp-mini-link {
  border: 1px solid var(--agy-cp-sep);
  background: var(--agy-cp-btn-bg);
  color: var(--agy-cp-fg);
  border-radius: 8px;
  padding: 3px 9px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.agy-cp-mini-link:hover {
  border-color: var(--agy-cp-accent-border);
  background: var(--agy-cp-accent-soft);
}
.agy-cp-banner-text {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.agy-cp-banner-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
@keyframes agy-cp-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.84); }
}
@keyframes agy-cp-slide {
  0% { left: -42%; }
  100% { left: 100%; }
}
@keyframes agy-cp-spin {
  to { transform: rotate(360deg); }
}
@keyframes agy-cp-pop {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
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

    const ICONS = {
      sparkle: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>',
      spinner: '<svg class="agy-cp-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
      chevron: '<svg class="agy-cp-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
      handoff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
      copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
      save: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
      paste: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    };

    let disposed = false;
    let config = BOOT.initialConfig || {
      features: { progressBar: true, ghostPredict: true, draftPolish: true, exportHandoff: true },
      staleWarnSec: 15,
    };
    let latestState = null;
    let hasLastHandoff = false;
    let consecutiveFailures = 0;
    let isComposing = false;
    let dismissedPredictionKey = '';
    let lastContentCharCount = -1;
    let lastObservedConversationId = '';
    let lastObservedPathname = location.pathname || '';
    let routeChangedAtMs = 0;
    let lastTabAcceptAt = 0;
    let isWritingEditor = false;
    let isSyntheticCommandDispatch = false;
    let userEditVersion = 0;
    let pendingEditSuppressUntil = 0;
    let pendingEditRecheckTimer = null;
    let pendingEditRaf = 0;
    let prewarmDebounceTimer = null;
    let lastPrewarmSentAtMs = 0;
    let handoffWatch = null;
    let polishBusy = false;
    let handoffBusy = false;
    let exportBusy = false;
    let undoSnapshot = null;
    let pendingBannerTimer = null;
    let claimingHandoffId = '';
    let activeEditor = null;
    let activeEditorHost = null;
    let activeToolbar = null;
    let activeSplit = null;
    let activeMenu = null;
    let activeBarStack = null;
    let activeBarHost = null;
    let activeProgressBar = null;
    let activeActionBanner = null;
    let activeGhostEl = null;
    let editorObserver = null;
    let observedEditorEl = null;
    let observedEditorHostEl = null;
    let menuResizeObserver = null;
    let cachedMainViewport = null;
    let domDirty = true;
    let lastDomScanResult = null;
    let viewUpdateRaf = 0;
    let lastProgressKey = '';
    let lastGhostKey = '';
    let mountScheduled = false;

    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-agy-cp', 'style');
    styleEl.textContent = BOOT.css;
    document.head.appendChild(styleEl);

    function detectHostThemeMode() {
      const html = document.documentElement;
      const body = document.body;
      const gwtMode = String(html?.dataset?.agyGwtMode || '').toLowerCase();
      if (gwtMode === 'dark' || gwtMode === 'light') return gwtMode;

      const bodyCls = String(body?.className || '').toLowerCase();
      const htmlCls = String(html?.className || '').toLowerCase();
      const dataTheme = String(body?.dataset?.theme || html?.dataset?.theme || body?.dataset?.agyTheme || '').toLowerCase();
      if (/\\b(?:theme-dark|dark)\\b/.test(bodyCls) || /\\b(?:theme-dark|dark)\\b/.test(htmlCls) || dataTheme.includes('dark')) {
        return 'dark';
      }
      if (/\\b(?:theme-light|light)\\b/.test(bodyCls) || /\\b(?:theme-light|light)\\b/.test(htmlCls) || dataTheme.includes('light')) {
        return 'light';
      }

      const csScheme = String(getComputedStyle(html).colorScheme || getComputedStyle(body || html).colorScheme || '').toLowerCase();
      if (csScheme === 'dark' || csScheme === 'light') return csScheme;

      const bgStr = String(getComputedStyle(body || html).backgroundColor || '');
      const rgb = bgStr.match(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/i);
      if (rgb) {
        const lum = (0.299 * Number(rgb[1]) + 0.587 * Number(rgb[2]) + 0.114 * Number(rgb[3])) / 255;
        return lum < 0.5 ? 'dark' : 'light';
      }
      return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    }

    let lastThemeMode = '';
    function syncThemeMode() {
      const mode = detectHostThemeMode();
      if (mode !== lastThemeMode) {
        lastThemeMode = mode;
        document.documentElement.setAttribute('data-agy-cp-theme', mode);
      }
    }
    syncThemeMode();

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

    function isAuxiliaryOrBranchNode(el) {
      if (!el || typeof el.closest !== 'function') return false;
      return Boolean(
        el.closest(
          '[role="dialog"], [aria-modal="true"], aside, [data-testid*="btw"], [data-testid*="branch"], [data-testid*="subagent"], [data-testid*="side-panel"], [data-testid*="aux-sidebar"]'
        )
      );
    }

    function findMainConversationView() {
      const views = Array.from(document.querySelectorAll('[data-testid="conversation-view"]')).filter(
        (v) => !v.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(v)
      );
      if (views.length === 0) return null;
      const inOverview = views.find((v) => Boolean(v.closest('[data-testid="overview-panel-host"]')));
      return inOverview || views[0];
    }

    function findEditor() {
      const mainView = findMainConversationView();
      const scope = mainView || document;
      const candidates = Array.from(
        scope.querySelectorAll('div[data-lexical-editor="true"][contenteditable="true"], [contenteditable="true"][role="combobox"]')
      ).filter((el) => !el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el));
      if (candidates.length > 0) return candidates[0];
      return (
        document.querySelector('div[data-lexical-editor="true"][contenteditable="true"]') ||
        document.querySelector('[contenteditable="true"][role="combobox"]')
      );
    }

    function findMainViewport(editor) {
      if (cachedMainViewport && cachedMainViewport.isConnected && !isAuxiliaryOrBranchNode(cachedMainViewport)) {
        return cachedMainViewport;
      }
      const convView =
        editor?.closest?.('[data-testid="conversation-view"]') ||
        findMainConversationView();
      if (!convView) return null;
      const vps = Array.from(convView.querySelectorAll('[data-testid="autoscroll-viewport"]')).filter(
        (vp) => !vp.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(vp)
      );
      if (vps.length === 0) {
        cachedMainViewport = convView;
        return convView;
      }
      if (vps.length === 1) {
        cachedMainViewport = vps[0];
        return vps[0];
      }
      const composer = findComposerOuter(findComposerCard(editor));
      const compRect = composer?.getBoundingClientRect?.();
      if (compRect && compRect.width > 0) {
        const matched = vps.find((vp) => {
          const r = vp.getBoundingClientRect();
          return r.width > 0 && Math.abs(r.left - compRect.left) < 160;
        });
        if (matched) {
          cachedMainViewport = matched;
          return matched;
        }
      }
      cachedMainViewport = vps[0];
      return vps[0];
    }

    function findComposerCard(editor) {
      if (!editor) return null;
      return editor.closest('.surface-composer-card') || editor.closest('[data-chat-mention-drop-target]') || editor.parentElement?.parentElement;
    }

    function findComposerOuter(card) {
      if (!card) return null;
      return card.closest('.surface-composer') || card.parentElement;
    }

    function findBarStackHost(outer) {
      if (!outer) return null;
      const inputBox = outer.closest('[data-testid="agent-input-box"]');
      if (inputBox) {
        let p = inputBox.parentElement;
        while (p && getComputedStyle(p).display === 'contents') {
          p = p.parentElement;
        }
        if (p && p.parentElement) {
          const gp = p.parentElement;
          const gcs = getComputedStyle(gp);
          if (gcs.display === 'flex' && gcs.flexDirection === 'column') {
            return gp;
          }
        }
        if (p) {
          const pcs = getComputedStyle(p);
          if (pcs.display === 'flex' && pcs.flexDirection === 'column') {
            return p;
          }
        }
        return inputBox;
      }
      return outer.parentElement;
    }

    function findModelButton(card) {
      if (!card) return null;
      const btns = Array.from(card.querySelectorAll('button'));
      for (const b of btns) {
        if (b.closest('[data-agy-cp]')) continue;
        const aria = String(b.getAttribute('aria-label') || '');
        if (/选择模型|select model|model/i.test(aria)) return b;
      }
      for (const b of btns) {
        if (b.closest('[data-agy-cp]')) continue;
        const txt = String(b.innerText || '').trim();
        if (/gemini|claude|gpt|orchestrator|neon|carbon|helium|hydrogen/i.test(txt)) return b;
      }
      return null;
    }

    function findModelRowAnchor(modelBtn, card) {
      if (!modelBtn) return null;
      let child = modelBtn;
      let parent = modelBtn.parentElement;
      for (let depth = 0; depth < 6 && parent && parent !== card; depth++) {
        const cs = getComputedStyle(parent);
        if ((cs.display === 'flex' || cs.display === 'inline-flex') && cs.flexDirection === 'row') {
          return { rowContainer: parent, anchorChild: child };
        }
        child = parent;
        parent = parent.parentElement;
      }
      return modelBtn.parentElement ? { rowContainer: modelBtn.parentElement, anchorChild: modelBtn } : null;
    }

    function getEditorPlainText(editor) {
      if (!editor) return '';
      return String(editor.innerText || '').replace(/\\u200B/g, '').trim();
    }

    function hasInlineEditorNodes(editor) {
      if (!editor) return false;
      const nonPlain = editor.querySelector('[contenteditable="false"], [data-lexical-mention], [data-mention], [data-lexical-decorator="true"], img, svg, button, a[href]');
      return Boolean(nonPlain);
    }

    function syncLexicalPlaceholderMarker(host) {
      if (!host || typeof host.querySelector !== 'function') return false;
      const hasNative = Boolean(host.querySelector('[data-lexical-placeholder="true"]'));
      if (hasNative && host.getAttribute('data-agy-cp-has-lexical-placeholder') !== '1') {
        host.setAttribute('data-agy-cp-has-lexical-placeholder', '1');
      }
      return hasNative;
    }

    function isEditorVisuallyEmpty(editor) {
      if (!editor) return false;
      if (hasInlineEditorNodes(editor)) return false;
      const host = editor.parentElement;
      const hasNativePlaceholder = syncLexicalPlaceholderMarker(host);
      if (host && host.getAttribute('data-agy-cp-has-lexical-placeholder') === '1' && !hasNativePlaceholder) {
        return false;
      }
      const rawText = String(editor.textContent || '').replace(/[\\u200B\\uFEFF]/g, '');
      if (rawText.length > 0) return false;
      const blockCount = editor.children ? editor.children.length : 0;
      if (blockCount > 1) return false;
      if (blockCount === 1) {
        const firstTag = String(editor.children[0].tagName || '').toUpperCase();
        if (firstTag && firstTag !== 'P' && firstTag !== 'DIV' && firstTag !== 'BR') {
          return false;
        }
      }
      if (typeof editor.querySelectorAll === 'function' && editor.querySelectorAll('br').length > 1) {
        return false;
      }
      return true;
    }

    function isNodeInContainer(node, container) {
      if (!container || !node) return false;
      return node === container || (typeof container.contains === 'function' && container.contains(node));
    }

    function isEventInEditor(ev, { allowDocumentFallback = false, includeHost = false } = {}) {
      if (!activeEditor) return false;
      const target = ev?.target;
      if (isNodeInContainer(target, activeEditor)) return true;
      if (includeHost && isNodeInContainer(target, activeEditor.parentElement)) return true;
      if (typeof ev?.composedPath === 'function') {
        const path = ev.composedPath();
        if (Array.isArray(path)) {
          if (path.includes(activeEditor)) return true;
          if (includeHost && activeEditor.parentElement && path.includes(activeEditor.parentElement)) return true;
        }
      }
      if (allowDocumentFallback && (target === document || target === document.body || target === window)) {
        return document.activeElement === activeEditor || isNodeInContainer(document.activeElement, activeEditor);
      }
      return false;
    }

    function isImageOnlyTransfer(dataTransfer) {
      if (!dataTransfer) return false;
      const files = Array.from(dataTransfer.files || []);
      const items = Array.from(dataTransfer.items || []);
      const imageFiles = files.filter((f) => /^image\\//i.test(String(f?.type || '')));
      const hasImageItem =
        imageFiles.length > 0 ||
        items.some((item) => item?.kind === 'file' && /^image\\//i.test(String(item?.type || '')));
      if (!hasImageItem) return false;
      const plain = String(dataTransfer.getData?.('text/plain') || '');
      if (!plain) return true;
      const trimmedPlain = plain.trim();
      if (imageFiles.length > 0) {
        const names = imageFiles.map((f) => String(f?.name || '').trim()).filter(Boolean);
        if (names.length > 0 && (names.includes(trimmedPlain) || trimmedPlain === names.join('\\n'))) {
          return true;
        }
      }
      return false;
    }

    function hasTextualTransfer(dataTransfer) {
      if (!dataTransfer) return false;
      if (isImageOnlyTransfer(dataTransfer)) return false;
      const plain = String(dataTransfer.getData?.('text/plain') || '');
      if (plain.length > 0) return true;
      const html = String(dataTransfer.getData?.('text/html') || '');
      if (html.length > 0 && !/^\\s*(?:<!--[\\s\\S]*?-->\\s*)*<img\\b[^>]*>\\s*$/i.test(html)) {
        return true;
      }
      const uri = String(dataTransfer.getData?.('text/uri-list') || '');
      if (uri.length > 0) return true;
      const types = Array.from(dataTransfer.types || []);
      return types.some((t) => /^text\\//i.test(String(t || '')));
    }

    function hasStructuredDraftNodes(editor) {
      return hasInlineEditorNodes(editor);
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

    function normalizeCompareText(str) {
      return String(str || '')
        .replace(/\\u200B/g, '')
        .replace(/\\r\\n/g, '\\n')
        .replace(/\\n{2,}/g, '\\n')
        .trim();
    }

    function waitEditorCommit(ms = 45) {
      return new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setTimeout(resolve, ms);
          });
        });
      });
    }

    async function selectAllForLexical(editor) {
      editor.focus();
      try {
        document.execCommand('selectAll', false, null);
      } catch {
        selectAllInEditor(editor);
      }
      await waitEditorCommit(35);
    }

    function waitUntilEditorMatches(editor, targetCmp, maxWaitMs = 60, abortCheck = null) {
      return new Promise((resolve) => {
        const deadline = Date.now() + Math.max(20, Number(maxWaitMs) || 60);
        const check = () => {
          if (disposed || !editor || !editor.isConnected) {
            resolve(false);
            return;
          }
          if (typeof abortCheck === 'function' && abortCheck()) {
            resolve(false);
            return;
          }
          if (normalizeCompareText(getEditorPlainText(editor)) === targetCmp) {
            resolve(true);
            return;
          }
          if (Date.now() >= deadline) {
            resolve(false);
            return;
          }
          requestAnimationFrame(() => {
            if (disposed || !editor || !editor.isConnected) {
              resolve(false);
              return;
            }
            if (typeof abortCheck === 'function' && abortCheck()) {
              resolve(false);
              return;
            }
            if (normalizeCompareText(getEditorPlainText(editor)) === targetCmp) {
              resolve(true);
              return;
            }
            const remaining = deadline - Date.now();
            if (remaining <= 0) {
              resolve(false);
              return;
            }
            setTimeout(check, Math.min(14, remaining));
          });
        };
        requestAnimationFrame(check);
      });
    }

    async function replaceEditorTextSafely(editor, targetText) {
      if (!editor || isWritingEditor) return { ok: false, restored: false };
      const normalizedTarget = String(targetText || '').replace(/\\r\\n/g, '\\n').trim();
      const targetCmp = normalizeCompareText(normalizedTarget);
      const beforeText = getEditorPlainText(editor);
      const beforeCmp = normalizeCompareText(beforeText);
      const startEditVersion = userEditVersion;
      const hasUserIntervened = () =>
        disposed ||
        userEditVersion !== startEditVersion ||
        activeEditor !== editor ||
        !editor.isConnected;
      isWritingEditor = true;
      hideGhostImmediate();

      try {
        const tryPasteSingle = async (text) => {
          if (hasUserIntervened()) return false;
          const expectedCmp = normalizeCompareText(text);
          if (getEditorPlainText(editor) !== '') {
            await selectAllForLexical(editor);
          } else {
            editor.focus();
            await new Promise((r) => requestAnimationFrame(() => r()));
          }
          if (hasUserIntervened()) return false;
          try {
            const dt = new DataTransfer();
            dt.setData('text/plain', text);
            const pasteEv = new ClipboardEvent('paste', {
              clipboardData: dt,
              bubbles: true,
              cancelable: true,
            });
            isSyntheticCommandDispatch = true;
            try {
              editor.dispatchEvent(pasteEv);
            } finally {
              isSyntheticCommandDispatch = false;
            }
          } catch {
            return false;
          }
          return await waitUntilEditorMatches(editor, expectedCmp, 60, hasUserIntervened);
        };

        const tryInsertFallback = async (text) => {
          if (hasUserIntervened()) return false;
          const expectedCmp = normalizeCompareText(text);
          if (getEditorPlainText(editor) !== '') {
            await selectAllForLexical(editor);
          } else {
            editor.focus();
            await new Promise((r) => requestAnimationFrame(() => r()));
          }
          if (hasUserIntervened()) return false;
          try {
            isSyntheticCommandDispatch = true;
            try {
              document.execCommand('insertText', false, text);
            } finally {
              isSyntheticCommandDispatch = false;
            }
          } catch {
            return false;
          }
          return await waitUntilEditorMatches(editor, expectedCmp, 50, hasUserIntervened);
        };

        let ok = await tryPasteSingle(normalizedTarget);
        if (!ok && !hasUserIntervened() && normalizeCompareText(getEditorPlainText(editor)) === beforeCmp) {
          ok = await tryInsertFallback(normalizedTarget);
        }

        if (ok) {
          placeCaretAtEnd(editor);
          return { ok: true, restored: false };
        }

        if (hasUserIntervened()) {
          return { ok: false, restored: false };
        }

        const currentAfterCmp = normalizeCompareText(getEditorPlainText(editor));
        let restored = currentAfterCmp === beforeCmp;
        if (!restored && beforeText && !hasUserIntervened()) {
          restored = await tryPasteSingle(beforeText);
        }
        if (!hasUserIntervened()) {
          placeCaretAtEnd(editor);
        }
        return { ok: false, restored };
      } finally {
        isWritingEditor = false;
        updateGhostDisplay();
      }
    }

    function computeActiveTurnCharCount(latestResp) {
      if (!latestResp || !latestResp.isConnected) return 0;
      return String(latestResp.textContent || '').trim().length;
    }

    let lastBlockingOverlayCheckAt = 0;
    let lastBlockingOverlayResult = false;

    function isSidebarResizingActive() {
      const mainBody = document.querySelector('[data-main-content-body="true"]');
      return Boolean(mainBody && mainBody.getAttribute('data-gwt-resizing') === '1');
    }

    function isBlockingOverlayOpen() {
      const now = Date.now();
      if (isSidebarResizingActive()) {
        return lastBlockingOverlayResult;
      }
      if (!domDirty && now - lastBlockingOverlayCheckAt < 600) {
        return lastBlockingOverlayResult;
      }
      lastBlockingOverlayCheckAt = now;
      const modals = document.querySelectorAll(
        '[role="dialog"], [aria-modal="true"], [data-testid*="lightbox"], [data-testid*="image-viewer"], [data-testid*="media-viewer"]'
      );
      for (const el of modals) {
        if (el.closest('[data-agy-cp]')) continue;
        const r = el.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.45 && r.height >= window.innerHeight * 0.45) {
          lastBlockingOverlayResult = true;
          return true;
        }
      }
      const fixedEls = document.querySelectorAll('body > div, body > section');
      for (const el of fixedEls) {
        if (el.hasAttribute('data-agy-cp') || el.id?.includes('usage-monitor') || el.id?.includes('gwt')) continue;
        const inlinePos = el.style?.position || '';
        const cls = typeof el.className === 'string' ? el.className : '';
        if (inlinePos !== 'fixed' && !/\\bfixed\\b/.test(cls)) continue;
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed') continue;
        const z = Number(cs.zIndex);
        if (!Number.isFinite(z) || z < 30) continue;
        const r = el.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.7 && r.height >= window.innerHeight * 0.7) {
          lastBlockingOverlayResult = true;
          return true;
        }
      }
      lastBlockingOverlayResult = false;
      return false;
    }

    function isAfterAnchor(el, anchor) {
      if (!anchor) return true;
      return Boolean(anchor.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    }

    function extractResponseBodyLength(respEl) {
      if (!respEl) return 0;
      const explicitNodes = Array.from(respEl.querySelectorAll('[data-testid="planner-response-text"]')).filter(
        (el) => !el.closest('[data-agy-cp]') && !el.closest('[data-testid*="thinking"]') && !isAuxiliaryOrBranchNode(el)
      );
      if (explicitNodes.length > 0) {
        let len = 0;
        for (const el of explicitNodes) len += String(el.textContent || '').trim().length;
        return len;
      }

      const isWorkBlock = (el) => {
        if (!el || el.nodeType !== 1) return true;
        const tag = el.tagName;
        if (tag === 'H6' || tag === 'BUTTON') return true;
        const tid = String(el.getAttribute('data-testid') || '');
        if (tid === 'turn-cards-container' || tid.includes('thinking') || tid.includes('tool-group') || tid.includes('worked-for')) {
          return true;
        }
        if (
          el.querySelector(
            'button[data-testid="worked-for-collapsible"], button[data-testid="tool-group-collapsible"], button[data-testid="thinking-collapsible-trigger"], [data-testid="tool-group-elapsed"], li[data-testid="step-plan-item"]'
          )
        ) {
          return true;
        }
        const runningSpan = Array.from(el.querySelectorAll('span')).some((s) =>
          /^(?:Running|正在运行|Ran|Analyzed|Edited|Created)$/i.test(String(s.textContent || '').trim())
        );
        return runningSpan;
      };

      let total = 0;
      for (const child of Array.from(respEl.children || [])) {
        if (child.tagName === 'H6') continue;
        if (child.getAttribute('data-testid') === 'turn-cards-container') continue;
        if (isAuxiliaryOrBranchNode(child)) continue;

        const subChildren = Array.from(child.children || []);
        if (subChildren.length > 0 && subChildren.some((sc) => isWorkBlock(sc))) {
          for (const sc of subChildren) {
            if (!isWorkBlock(sc) && !isAuxiliaryOrBranchNode(sc)) {
              total += String(sc.textContent || '').trim().length;
            }
          }
        } else if (!isWorkBlock(child)) {
          total += String(child.textContent || '').trim().length;
        }
      }
      return total;
    }

    function readDomStepsAndStage(composerCard, { stopButtonPresent = false } = {}) {
      const emptyResult = {
        stepsDone: 0,
        stepsTotal: 0,
        activeStepTitle: '',
        agentWorkingDom: false,
        domFocusLabel: '',
        domStageHint: '',
        runningToolCount: 0,
        thinkingActive: false,
        thinkingExpanded: false,
        thinkingCharCount: 0,
        responseCharCount: 0,
        waitingForUser: false,
        waitingLabel: '',
        activeCharCount: 0,
      };

      if (!domDirty && !stopButtonPresent && latestState?.phase !== 'running' && lastDomScanResult) {
        return lastDomScanResult;
      }

      const mainRoot = findMainViewport(activeEditor);
      if (!mainRoot) {
        lastDomScanResult = emptyResult;
        domDirty = false;
        return emptyResult;
      }

      const userMsgs = mainRoot.querySelectorAll('[data-testid="user-message"], button[aria-label="撤销到此处"], button[aria-label="Undo to here"]');
      let lastUserAnchor = null;
      for (let i = userMsgs.length - 1; i >= 0; i--) {
        const el = userMsgs[i];
        if (!el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el)) {
          lastUserAnchor = el;
          break;
        }
      }

      const resps = mainRoot.querySelectorAll('[data-testid="agent-response"]');
      let latestResp = null;
      for (let i = resps.length - 1; i >= 0; i--) {
        const el = resps[i];
        if (!el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el) && isAfterAnchor(el, lastUserAnchor)) {
          latestResp = el;
          break;
        }
      }

      const respHeading = String(latestResp?.querySelector('h6')?.textContent || '').trim();
      const permBtn = composerCard?.querySelector?.('button[data-testid="permissions-selector-trigger"]') || null;
      const permAria = String(permBtn?.getAttribute('aria-label') || '').trim();
      const hasElapsedTimer = Boolean(latestResp?.querySelector('[data-testid="tool-group-elapsed"]'));
      const agentWorkingDom =
        /智能体正在工作|agent is working/i.test(respHeading) ||
        /智能体正在运行|agent is running|while running/i.test(permAria) ||
        hasElapsedTimer;

      const isWorkingNow = stopButtonPresent || agentWorkingDom || latestState?.phase === 'running';
      const activeCharCount = computeActiveTurnCharCount(latestResp);
      if (!isWorkingNow) {
        const idleSnap = {
          ...emptyResult,
          agentWorkingDom: false,
          responseCharCount: extractResponseBodyLength(latestResp),
          activeCharCount,
        };
        lastDomScanResult = idleSnap;
        domDirty = false;
        return idleSnap;
      }

      if (config?.features?.progressBar === false) {
        const minimalSnap = {
          ...emptyResult,
          agentWorkingDom,
          responseCharCount: extractResponseBodyLength(latestResp),
          activeCharCount,
        };
        lastDomScanResult = minimalSnap;
        domDirty = false;
        return minimalSnap;
      }

      let stepsDone = 0;
      let stepsTotal = 0;
      let activeStepTitle = '';
      const planItemsAll = Array.from(mainRoot.querySelectorAll('li[data-testid="step-plan-item"]')).filter(
        (el) => !el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el) && isAfterAnchor(el, lastUserAnchor)
      );
      if (planItemsAll.length > 0) {
        const lastItem = planItemsAll[planItemsAll.length - 1];
        const latestList = lastItem.closest('ol, ul') || lastItem.parentElement;
        const items = latestList
          ? Array.from(latestList.querySelectorAll('li[data-testid="step-plan-item"]'))
          : planItemsAll;
        for (const item of items) {
          stepsTotal += 1;
          const st = String(item.getAttribute('data-status') || '').toLowerCase();
          if (st === 'done' || st === 'completed' || st === 'skipped') {
            stepsDone += 1;
          } else if (st === 'in_progress' && !activeStepTitle) {
            const titleEl = item.querySelector('[title]') || item.querySelector('span.truncate');
            activeStepTitle = String(titleEl?.getAttribute('title') || titleEl?.textContent || '').trim().slice(0, 60);
          }
        }
      }

      let domFocusLabel = '';
      if (latestResp) {
        const focusBtns = Array.from(latestResp.querySelectorAll('button[data-testid="tool-group-collapsible"]')).filter(
          (b) => !isAuxiliaryOrBranchNode(b)
        );
        const activeFocusBtn =
          focusBtns.find((b) => Boolean(b.querySelector('[data-testid="tool-group-elapsed"]'))) ||
          focusBtns[focusBtns.length - 1] ||
          null;
        if (activeFocusBtn) {
          domFocusLabel = String(
            activeFocusBtn.getAttribute('aria-label') ||
              activeFocusBtn.querySelector('.shimmer-text-content')?.textContent ||
              activeFocusBtn.textContent ||
              ''
          )
            .split(/\\r?\\n/)[0]
            .trim()
            .slice(0, 60);
        }
      }

      const runningLabels = [];
      const runningRoot = latestResp || mainRoot;
      const runningSpans = runningRoot.querySelectorAll('span');
      for (const sp of runningSpans) {
        const txt = String(sp.textContent || '').trim();
        if (!/^(?:Running|正在运行)$/i.test(txt)) continue;
        if (sp.closest('[data-agy-cp]') || isAuxiliaryOrBranchNode(sp)) continue;
        if (!latestResp && !isAfterAnchor(sp, lastUserAnchor)) continue;
        const siblingText = String(sp.nextElementSibling?.textContent || '').replace(/\\s+/g, ' ').trim();
        const parentText = String(sp.parentElement?.textContent || '')
          .replace(/\\s+/g, ' ')
          .replace(/^(?:Running|正在运行)\\s*/i, '')
          .trim();
        const picked = (siblingText || parentText).slice(0, 60);
        if (picked) runningLabels.push(picked);
      }

      if (runningLabels.length === 0) {
        const runningToolBtns = runningRoot.querySelectorAll('button[data-testid="tool-group-collapsible"], button');
        for (const btn of runningToolBtns) {
          const label = String(btn.getAttribute('aria-label') || btn.textContent || '').trim();
          if (!/^Running\\s+/i.test(label)) continue;
          if (btn.closest('[data-agy-cp]') || isAuxiliaryOrBranchNode(btn)) continue;
          if (!latestResp && !isAfterAnchor(btn, lastUserAnchor)) continue;
          const rawLabel = label.split(/\\r?\\n/)[0];
          const clean = rawLabel.replace(/^Running\\s+/i, '').trim().slice(0, 60);
          if (clean) runningLabels.push(clean);
        }
      }

      const runningToolCount = runningLabels.length;
      const domStageHint = runningLabels.length > 0 ? runningLabels[runningLabels.length - 1] : '';

      const thinkScope = latestResp || mainRoot;
      const thinkTriggers = Array.from(thinkScope.querySelectorAll('button[data-testid="thinking-collapsible-trigger"]')).filter(
        (el) => !el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el) && (latestResp || isAfterAnchor(el, lastUserAnchor))
      );
      let thinkingActive = false;
      let thinkingExpanded = false;
      let thinkingCharCount = 0;
      for (const trig of thinkTriggers) {
        const label = String(trig.textContent || '').trim();
        const isFinished = /思考了|thought for/i.test(label);
        const isActive = !isFinished && /正在思考|思考中|thinking/i.test(label);
        if (isActive) {
          thinkingActive = true;
          if (trig.getAttribute('aria-expanded') === 'true') {
            thinkingExpanded = true;
          }
        }
        const container = trig.parentElement?.parentElement || trig.parentElement;
        if (container && trig.getAttribute('aria-expanded') === 'true') {
          const fullLen = String(container.textContent || '').length;
          thinkingCharCount += Math.max(0, fullLen - label.length);
        }
      }

      const responseCharCount = extractResponseBodyLength(latestResp);

      let waitingForUser = false;
      let waitingLabel = '';
      const turnCards = Array.from((latestResp || mainRoot).querySelectorAll('[data-testid="turn-cards-container"]')).filter(
        (el) => !el.closest('[data-agy-cp]') && !isAuxiliaryOrBranchNode(el) && (latestResp || isAfterAnchor(el, lastUserAnchor))
      );
      for (const tc of turnCards) {
        const approvalBtn = Array.from(tc.querySelectorAll('button')).find((b) =>
          /^(?:允许|批准|继续|确认|allow|approve|proceed|accept|submit)$/i.test(String(b.textContent || '').trim())
        );
        if (approvalBtn && approvalBtn.getBoundingClientRect().width > 0) {
          waitingForUser = true;
          waitingLabel = '等待你确认操作';
          break;
        }
      }

      const result = {
        stepsDone,
        stepsTotal,
        activeStepTitle,
        agentWorkingDom,
        domFocusLabel,
        domStageHint,
        runningToolCount,
        thinkingActive,
        thinkingExpanded,
        thinkingCharCount,
        responseCharCount,
        waitingForUser,
        waitingLabel,
        activeCharCount,
      };
      lastDomScanResult = result;
      domDirty = false;
      return result;
    }

    function syncBarStackVisibility() {
      if (!activeBarStack) return;
      const hasVisible =
        activeProgressBar?.getAttribute('data-visible') === '1' ||
        activeActionBanner?.getAttribute('data-visible') === '1';
      const next = hasVisible ? '1' : '0';
      if (activeBarStack.getAttribute('data-has-visible') !== next) {
        activeBarStack.setAttribute('data-has-visible', next);
      }
    }

    function positionFloatingBars() {
      syncBarStackVisibility();
    }

    function showBanner(text, actions = [], autoHideMs = 0) {
      if (!activeActionBanner) return;
      if (pendingBannerTimer) {
        clearTimeout(pendingBannerTimer);
        pendingBannerTimer = null;
      }
      activeActionBanner.textContent = '';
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
      positionFloatingBars();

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
        activeActionBanner.textContent = '';
      }
      positionFloatingBars();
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

    function hideGhostImmediate(ghostEl = activeGhostEl, hostEl = activeEditor?.parentElement || activeGhostEl?.parentElement || activeEditorHost) {
      if (ghostEl) {
        if (lastGhostKey !== '' || ghostEl.getAttribute('data-visible') === '1' || ghostEl.textContent !== '') {
          lastGhostKey = '';
          ghostEl.setAttribute('data-visible', '0');
          ghostEl.textContent = '';
        }
      } else {
        lastGhostKey = '';
      }
      if (hostEl && hostEl.hasAttribute('data-agy-cp-ghost-host')) {
        hostEl.removeAttribute('data-agy-cp-ghost-host');
      }
    }

    function clearPendingEditSuppression() {
      pendingEditSuppressUntil = 0;
      if (pendingEditRecheckTimer) {
        clearTimeout(pendingEditRecheckTimer);
        pendingEditRecheckTimer = null;
      }
    }

    function scheduleGhostRecheck() {
      if (disposed || pendingEditRaf) return;
      pendingEditRaf = requestAnimationFrame(() => {
        pendingEditRaf = 0;
        if (!disposed) updateGhostDisplay();
      });
    }

    function suppressGhostForPendingEdit(durationMs = 240) {
      if (disposed) return;
      const delay = Math.max(80, Number(durationMs) || 240);
      const nextUntil = Date.now() + delay;
      if (nextUntil > pendingEditSuppressUntil) {
        pendingEditSuppressUntil = nextUntil;
      }
      hideGhostImmediate();
      if (pendingEditRecheckTimer) {
        clearTimeout(pendingEditRecheckTimer);
      }
      pendingEditRecheckTimer = setTimeout(() => {
        pendingEditRecheckTimer = null;
        if (disposed) return;
        if (Date.now() >= pendingEditSuppressUntil) {
          pendingEditSuppressUntil = 0;
        }
        updateGhostDisplay();
      }, delay + 16);
    }

    function updateGhostDisplay() {
      if (!activeEditor || !activeGhostEl) return;
      const host = activeEditor.parentElement;
      const route = parseRoute();
      const pred = latestState?.prediction;
      const sameConv = Boolean(route.conversationId && latestState?.conversationId === route.conversationId);
      const predKey = pred ? route.conversationId + ':' + pred.turnEpoch + ':' + pred.text : '';
      const editorEmpty = isEditorVisuallyEmpty(activeEditor);
      if (!editorEmpty && pendingEditSuppressUntil > 0) {
        clearPendingEditSuppression();
      }
      const pendingEditSuppressed = pendingEditSuppressUntil > 0 && Date.now() < pendingEditSuppressUntil;
      const shouldShow =
        Boolean(config?.features?.ghostPredict) &&
        sameConv &&
        latestState?.phase === 'idle' &&
        Boolean(pred?.text) &&
        predKey !== dismissedPredictionKey &&
        editorEmpty &&
        !isComposing &&
        !isWritingEditor &&
        !pendingEditSuppressed &&
        consecutiveFailures < 3;

      if (!shouldShow) {
        hideGhostImmediate(activeGhostEl, host);
        return;
      }

      if (lastGhostKey === predKey && activeGhostEl.getAttribute('data-visible') === '1') {
        if (host && host.getAttribute('data-agy-cp-ghost-host') !== '1') {
          host.setAttribute('data-agy-cp-ghost-host', '1');
        }
        return;
      }
      lastGhostKey = predKey;
      syncGhostPosition(activeEditor);
      activeGhostEl.textContent = '';
      const line = document.createElement('span');
      line.className = 'agy-cp-ghost-line';
      const textSpan = document.createElement('span');
      textSpan.className = 'agy-cp-ghost-text';
      textSpan.textContent = pred.text;
      const badge = document.createElement('span');
      badge.className = 'agy-cp-ghost-badge';
      badge.textContent = 'Tab';
      line.appendChild(textSpan);
      line.appendChild(badge);
      activeGhostEl.appendChild(line);
      activeGhostEl.setAttribute('data-visible', '1');
      if (host) host.setAttribute('data-agy-cp-ghost-host', '1');
    }

    function updateProgressBarDisplay() {
      if (!activeProgressBar) return;
      const wantBar = Boolean(config?.features?.progressBar) && latestState?.phase === 'running';
      const visible = wantBar && !isBlockingOverlayOpen();

      if (!visible) {
        if (lastProgressKey !== 'hidden') {
          lastProgressKey = 'hidden';
          activeProgressBar.setAttribute('data-visible', '0');
          activeProgressBar.removeAttribute('data-stale');
          syncBarStackVisibility();
        }
        return;
      }

      const disconnected = consecutiveFailures >= 3;
      const hasSteps = Number(latestState.stepsTotal) > 0 && Number.isFinite(latestState.percent);
      const pctBadgeText = hasSteps
        ? ('步骤 ' + latestState.stepsDone + '/' + latestState.stepsTotal + ' ' + latestState.percent + '%')
        : '';
      const stageText = disconnected
        ? '状态同步重连中...'
        : (latestState.isStale
            ? ('已静默 ' + latestState.silentSec + 's，可能卡住或等待远端响应')
            : (latestState.stageLabel || latestState.activeStepTitle || '思考中'));
      let rateText = '';
      let rateKind = '';
      if (!disconnected && !latestState.isStale && latestState.subStage !== 'waiting_user') {
        if (latestState.liveRateText) {
          rateText = latestState.liveRateText;
          rateKind = 'live';
        } else if (latestState.streamActive) {
          rateText = '接收中';
          rateKind = 'live';
        } else {
          rateText = '等待云端响应';
          rateKind = 'waiting';
        }
      }
      const elapsedText = (latestState.isStale ? '总耗时 ' : '耗时 ') + latestState.elapsedSec + 's';
      const fillWidth = hasSteps ? (Math.max(5, Math.min(100, latestState.percent)) + '%') : '';

      const key = [
        disconnected ? '1' : '0',
        latestState.isStale ? '1' : '0',
        hasSteps ? '1' : '0',
        fillWidth,
        pctBadgeText,
        stageText,
        rateKind,
        rateText,
        elapsedText,
      ].join('|');
      if (lastProgressKey === key && activeProgressBar.getAttribute('data-visible') === '1') {
        syncBarStackVisibility();
        return;
      }
      lastProgressKey = key;

      activeProgressBar.setAttribute('data-visible', '1');
      if (latestState.isStale || disconnected) {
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
        const pct = document.createElement('span');
        pct.className = 'agy-cp-pct-pill';
        const stage = document.createElement('span');
        stage.className = 'agy-cp-stage';
        left.appendChild(dot);
        left.appendChild(track);
        left.appendChild(pct);
        left.appendChild(stage);

        const meta = document.createElement('div');
        meta.className = 'agy-cp-meta';
        const rate = document.createElement('span');
        rate.className = 'agy-cp-rate-pill';
        const elapsed = document.createElement('span');
        elapsed.className = 'agy-cp-elapsed';
        meta.appendChild(rate);
        meta.appendChild(elapsed);

        activeProgressBar.appendChild(left);
        activeProgressBar.appendChild(meta);
      }

      const fillEl = activeProgressBar.querySelector('.agy-cp-fill');
      if (fillEl) {
        fillEl.className = hasSteps ? 'agy-cp-fill' : 'agy-cp-fill indeterminate';
        fillEl.style.width = fillWidth;
      }
      const pctEl = activeProgressBar.querySelector('.agy-cp-pct-pill');
      if (pctEl) {
        pctEl.style.display = pctBadgeText ? 'inline-flex' : 'none';
        if (pctEl.textContent !== pctBadgeText) pctEl.textContent = pctBadgeText;
      }
      const stageEl = activeProgressBar.querySelector('.agy-cp-stage');
      if (stageEl && stageEl.textContent !== stageText) stageEl.textContent = stageText;

      const rateEl = activeProgressBar.querySelector('.agy-cp-rate-pill');
      if (rateEl) {
        rateEl.style.display = rateText ? 'inline-flex' : 'none';
        if (rateEl.getAttribute('data-kind') !== rateKind) rateEl.setAttribute('data-kind', rateKind);
        if (rateEl.textContent !== rateText) rateEl.textContent = rateText;
      }
      const elapsedEl = activeProgressBar.querySelector('.agy-cp-elapsed');
      if (elapsedEl && elapsedEl.textContent !== elapsedText) elapsedEl.textContent = elapsedText;
      syncBarStackVisibility();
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
              onClick: async () => {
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
                const wr = await replaceEditorTextSafely(activeEditor, polished);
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

        const writeRes = await replaceEditorTextSafely(activeEditor, polished);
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
          onClick: async () => {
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
            const res = await replaceEditorTextSafely(activeEditor, undoSnapshot.originalText);
            undoSnapshot = null;
            showBanner(res.ok ? '已还原原草稿' : '还原失败', [], 2200);
          },
        },
        {
          label: '重试',
          onClick: async () => {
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
            await replaceEditorTextSafely(activeEditor, undoSnapshot.originalText);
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
      const mainRoot = findMainViewport(activeEditor) || findMainConversationView();
      if (!mainRoot) return true;
      const hasMessages = Boolean(
        mainRoot.querySelector('[data-testid="user-message"], [data-testid="agent-response"]')
      );
      return !hasMessages;
    }

    function requestPrewarm(reason) {
      if (disposed || consecutiveFailures >= 3) return;
      if (reason === 'draft' && config?.features?.draftPolish === false) return;
      if (reason === 'menu' && config?.features?.exportHandoff === false) return;
      const now = Date.now();
      if (now - lastPrewarmSentAtMs < 8000) return;
      lastPrewarmSentAtMs = now;
      void apiFetch('/api/prewarm', {
        method: 'POST',
        body: { reason },
        timeoutMs: 2500,
      }).catch(() => {});
    }

    function scheduleDraftPrewarm() {
      if (disposed || config?.features?.draftPolish === false || polishBusy) return;
      if (!activeEditor) return;
      const text = getEditorPlainText(activeEditor);
      if (text.length < 4) return;
      if (Date.now() - lastPrewarmSentAtMs < 8000) return;
      if (prewarmDebounceTimer) return;
      prewarmDebounceTimer = setTimeout(() => {
        prewarmDebounceTimer = null;
        if (disposed || !activeEditor) return;
        if (getEditorPlainText(activeEditor).length >= 4) {
          requestPrewarm('draft');
        }
      }, 320);
    }

    function nudgeHeartbeat(delayMs = 180) {
      if (disposed || document.hidden) return;
      if (heartbeatTimer) {
        clearTimeout(heartbeatTimer);
        heartbeatTimer = null;
      }
      heartbeatTimer = setTimeout(() => {
        heartbeatTimer = null;
        void sendHeartbeat();
      }, Math.max(40, delayMs));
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
        const sourceEditor = activeEditor;
        const clicked = clickNewConversationControl(route.project);
        if (clicked) {
          await apiFetch('/api/handoff/activate', {
            method: 'POST',
            body: { handoffId: res.handoffId, targetId: BOOT.targetId },
            timeoutMs: 4000,
          }).catch(() => {});
          handoffWatch = {
            handoffId: res.handoffId,
            sourceConversationId: route.conversationId,
            targetProject: route.project,
            sourceEditor,
            untilMs: Date.now() + 10_000,
            leftSourceAtMs: 0,
          };
          nudgeHeartbeat(200);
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
              onClick: async () => {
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
                const wr = await replaceEditorTextSafely(activeEditor, text);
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
        const wr = await replaceEditorTextSafely(activeEditor, text);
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
      if (!activeEditor || !activeEditor.isConnected || !isEditorVisuallyEmpty(activeEditor) || hasStructuredDraftNodes(activeEditor)) return;
      const route = parseRoute();
      if (pending.sourceConversationId && route.conversationId === pending.sourceConversationId) return;
      if (pending.targetProject && route.project !== pending.targetProject) return;
      const matchedWatch = handoffWatch && handoffWatch.handoffId === pending.handoffId ? handoffWatch : null;
      if (matchedWatch) {
        if (matchedWatch.targetProject && route.project !== matchedWatch.targetProject) return;
        const leftSource =
          matchedWatch.leftSourceAtMs > 0 ||
          (Boolean(route.conversationId) && route.conversationId !== matchedWatch.sourceConversationId) ||
          (!route.conversationId && activeEditor !== matchedWatch.sourceEditor);
        if (!leftSource) return;
      }
      if (!isEmptyNewConversationPage()) return;

      const editorBefore = activeEditor;
      const routeKeyBefore = route.conversationId + '|' + route.project;
      claimingHandoffId = pending.handoffId;
      try {
        const settleElapsed = Date.now() - routeChangedAtMs;
        if (settleElapsed < 140) {
          await new Promise((r) => setTimeout(r, Math.max(40, 140 - settleElapsed)));
        }
        const routeReady = parseRoute();
        const readySafe =
          !disposed &&
          activeEditor === editorBefore &&
          activeEditor.isConnected &&
          routeReady.conversationId + '|' + routeReady.project === routeKeyBefore &&
          isEditorVisuallyEmpty(activeEditor) &&
          !hasStructuredDraftNodes(activeEditor) &&
          isEmptyNewConversationPage();
        if (!readySafe) return;

        const claimRes = await apiFetch('/api/handoff/claim', {
          method: 'POST',
          body: {
            handoffId: pending.handoffId,
            targetId: BOOT.targetId,
            conversationId: routeReady.conversationId,
            project: routeReady.project,
          },
          timeoutMs: 5000,
        });
        if (!claimRes.ok || !claimRes.text) return;
        const routeAfter = parseRoute();
        const stillEmptyAndSafe =
          !disposed &&
          activeEditor === editorBefore &&
          activeEditor.isConnected &&
          routeAfter.conversationId + '|' + routeAfter.project === routeKeyBefore &&
          isEditorVisuallyEmpty(activeEditor) &&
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
        const wr = await replaceEditorTextSafely(activeEditor, claimRes.text);
        await apiFetch('/api/handoff/consume', {
          method: 'POST',
          body: { handoffId: pending.handoffId, targetId: BOOT.targetId, ok: wr.ok },
          timeoutMs: 5000,
        }).catch(() => {});
        if (handoffWatch && handoffWatch.handoffId === pending.handoffId) {
          handoffWatch = null;
        }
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

    function positionPortalMenu() {
      if (!activeMenu || !activeSplit) return;
      const splitRect = activeSplit.getBoundingClientRect();
      const menuW = Math.max(244, Math.round(activeMenu.offsetWidth || 248));
      const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, splitRect.left));
      const availAbove = Math.floor(splitRect.top - 16);
      const availBelow = Math.floor(window.innerHeight - splitRect.bottom - 16);
      const openDown = availAbove < 160 && availBelow > availAbove;

      activeMenu.style.left = Math.round(left) + 'px';
      activeMenu.style.overflowY = 'auto';
      if (openDown) {
        activeMenu.setAttribute('data-placement', 'down');
        activeMenu.style.top = Math.round(splitRect.bottom + 8) + 'px';
        activeMenu.style.bottom = 'auto';
        activeMenu.style.maxHeight = Math.max(88, Math.min(availBelow, window.innerHeight - 24)) + 'px';
      } else {
        activeMenu.setAttribute('data-placement', 'up');
        activeMenu.style.top = 'auto';
        activeMenu.style.bottom = Math.max(12, Math.round(window.innerHeight - splitRect.top + 8)) + 'px';
        activeMenu.style.maxHeight = Math.max(88, Math.min(availAbove, window.innerHeight - 24)) + 'px';
      }
    }

    function stopMenuResizeSync() {
      if (menuResizeObserver) {
        try { menuResizeObserver.disconnect(); } catch {}
        menuResizeObserver = null;
      }
    }

    function startMenuResizeSync() {
      stopMenuResizeSync();
      if (typeof ResizeObserver !== 'function') return;
      const target = findMainConversationView() || activeSplit?.parentElement;
      if (!target) return;
      menuResizeObserver = new ResizeObserver(() => {
        if (activeMenu?.getAttribute('data-open') === '1') {
          positionPortalMenu();
        }
      });
      menuResizeObserver.observe(target);
    }

    function closeMenu() {
      stopMenuResizeSync();
      if (activeMenu) activeMenu.setAttribute('data-open', '0');
      if (activeSplit) activeSplit.setAttribute('data-menu-open', '0');
    }

    function renderMenuContent() {
      if (!activeMenu) return;
      activeMenu.textContent = '';

      const addItem = (iconSvg, label, onClick, disabled = false) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-cp-menu-item';
        btn.disabled = disabled;
        btn.innerHTML = iconSvg;
        const txt = document.createElement('span');
        txt.textContent = label;
        btn.appendChild(txt);
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onClick();
        });
        activeMenu.appendChild(btn);
      };

      if (config?.features?.exportHandoff !== false) {
        addItem(ICONS.handoff, '交接到新对话窗口', () => void handleHandoffToNewChat(), handoffBusy);
        addItem(ICONS.copy, '复制干净 Markdown', () => void handleExportMarkdown('copy'), exportBusy);
        addItem(ICONS.save, '另存干净 Markdown', () => void handleExportMarkdown('save'), exportBusy);
        if (hasLastHandoff) {
          addItem(ICONS.paste, '粘贴上次交接稿', () => void handlePasteLastHandoff());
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
        const sw = document.createElement('span');
        sw.className = 'agy-cp-switch';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = config?.features?.[key] !== false;
        const slider = document.createElement('span');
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
        sw.appendChild(cb);
        sw.appendChild(slider);
        row.appendChild(span);
        row.appendChild(sw);
        activeMenu.appendChild(row);
      }
    }

    function updateToolbarState() {
      if (!activeToolbar || !activeSplit) return;
      const polishBtn = activeSplit.querySelector('[data-agy-cp-action="polish"]');
      const divider = activeSplit.querySelector('.agy-cp-split-div');
      const polishEnabled = config?.features?.draftPolish !== false;
      activeSplit.setAttribute('data-polish-hidden', polishEnabled ? '0' : '1');
      if (polishBtn) {
        polishBtn.style.display = polishEnabled ? 'inline-flex' : 'none';
        polishBtn.disabled = polishBusy;
        const targetIcon = polishBusy ? ICONS.spinner : ICONS.sparkle;
        if (polishBtn.getAttribute('data-icon-state') !== (polishBusy ? 'busy' : 'idle')) {
          polishBtn.setAttribute('data-icon-state', polishBusy ? 'busy' : 'idle');
          polishBtn.innerHTML = targetIcon;
        }
      }
      if (divider) {
        divider.style.display = polishEnabled ? 'block' : 'none';
      }
      activeToolbar.style.display = consecutiveFailures >= 3 ? 'none' : 'inline-flex';
    }

    function updateAllViews() {
      syncThemeMode();
      updateProgressBarDisplay();
      updateGhostDisplay();
      updateToolbarState();
      if (activeMenu && activeMenu.getAttribute('data-open') === '1') {
        renderMenuContent();
        positionPortalMenu();
      }
    }

    function scheduleViewUpdate() {
      if (disposed || viewUpdateRaf) return;
      viewUpdateRaf = requestAnimationFrame(() => {
        viewUpdateRaf = 0;
        if (!disposed) updateAllViews();
      });
    }

    function isMountedHealthy() {
      return Boolean(
        activeEditor?.isConnected &&
          activeToolbar?.isConnected &&
          activeSplit?.isConnected &&
          activeBarStack?.isConnected &&
          activeBarHost?.isConnected &&
          activeProgressBar?.isConnected &&
          activeActionBanner?.isConnected &&
          activeGhostEl?.isConnected &&
          activeGhostEl.parentElement === activeEditor.parentElement &&
          observedEditorEl === activeEditor &&
          observedEditorHostEl === (activeEditor.parentElement || null) &&
          activeMenu?.isConnected
      );
    }

    function disconnectEditorObserver() {
      if (editorObserver) {
        try { editorObserver.disconnect(); } catch {}
        editorObserver = null;
      }
      observedEditorEl = null;
      observedEditorHostEl = null;
    }

    function isOwnGhostMutation(mutation) {
      if (!mutation) return false;
      const target = mutation.target;
      if (target && target.nodeType === 1 && target.closest && target.closest('[data-agy-cp]')) {
        return true;
      }
      if (mutation.type === 'childList' && target === observedEditorHostEl) {
        const changed = [...Array.from(mutation.addedNodes || []), ...Array.from(mutation.removedNodes || [])];
        if (changed.length > 0 && changed.every((n) => n && n.nodeType === 1 && n.hasAttribute && n.hasAttribute('data-agy-cp'))) {
          return true;
        }
      }
      return false;
    }

    function bindEditorObserver(editor, editorHost) {
      if (observedEditorEl === editor && observedEditorHostEl === editorHost && editorObserver) {
        return;
      }
      disconnectEditorObserver();
      if (!editor || typeof MutationObserver !== 'function') return;
      editorObserver = new MutationObserver((mutations) => {
        if (disposed) return;
        let relevant = false;
        for (const m of mutations) {
          if (!isOwnGhostMutation(m)) {
            relevant = true;
            break;
          }
        }
        if (!relevant) return;
        if (!isWritingEditor) {
          userEditVersion += 1;
        }
        if (activeEditor && !isEditorVisuallyEmpty(activeEditor)) {
          clearPendingEditSuppression();
          hideGhostImmediate();
          if (!isWritingEditor) {
            scheduleDraftPrewarm();
          }
        } else {
          updateGhostDisplay();
        }
        if (undoSnapshot && activeEditor && getEditorPlainText(activeEditor) === '') {
          undoSnapshot = null;
        }
      });
      editorObserver.observe(editor, { childList: true, subtree: true, characterData: true });
      if (editorHost && editorHost !== editor) {
        editorObserver.observe(editorHost, { childList: true });
      }
      observedEditorEl = editor;
      observedEditorHostEl = editorHost || null;
    }

    function checkRouteChange() {
      const pathname = location.pathname || '';
      lastObservedPathname = pathname;
      const route = parseRoute();
      if (route.conversationId === lastObservedConversationId) return false;
      lastObservedConversationId = route.conversationId;
      routeChangedAtMs = Date.now();
      lastContentCharCount = -1;
      cachedMainViewport = null;
      lastDomScanResult = null;
      domDirty = true;
      latestState = null;
      dismissedPredictionKey = '';
      undoSnapshot = null;
      isComposing = false;
      clearPendingEditSuppression();
      hideBanner();
      hideGhostImmediate();
      if (handoffWatch) {
        if (Date.now() > handoffWatch.untilMs) {
          handoffWatch = null;
        } else if (route.conversationId !== handoffWatch.sourceConversationId) {
          handoffWatch.leftSourceAtMs = handoffWatch.leftSourceAtMs || Date.now();
          nudgeHeartbeat(160);
        }
      }
      scheduleViewUpdate();
      return true;
    }

    function ensureMounted(forceCheck = false) {
      if (!forceCheck && isMountedHealthy()) return;
      const editor = findEditor();
      if (!editor) return;
      const card = findComposerCard(editor);
      const outer = findComposerOuter(card);
      if (!card || !outer) return;

      const editorHost = editor.parentElement || null;
      if (activeEditor !== editor) {
        hideGhostImmediate(activeGhostEl, activeEditorHost);
        if (activeEditorHost && activeEditorHost !== editorHost) {
          activeEditorHost.removeAttribute('data-agy-cp-ghost-host');
          activeEditorHost.removeAttribute('data-agy-cp-has-lexical-placeholder');
        }
        disconnectEditorObserver();
        activeEditor = editor;
        activeEditorHost = editorHost;
        isComposing = false;
        clearPendingEditSuppression();
        cachedMainViewport = null;
        lastGhostKey = '';
      } else {
        activeEditorHost = editorHost;
      }

      if (editorHost) {
        syncLexicalPlaceholderMarker(editorHost);
        let ghost = editorHost.querySelector(':scope > .agy-cp-ghost') || editorHost.querySelector('.agy-cp-ghost');
        if (!ghost) {
          ghost = document.createElement('div');
          ghost.className = 'agy-cp-ghost';
          ghost.setAttribute('data-agy-cp', 'ghost');
          ghost.setAttribute('data-visible', '0');
          editorHost.appendChild(ghost);
        }
        if (activeGhostEl !== ghost) {
          activeGhostEl = ghost;
          lastGhostKey = '';
          hideGhostImmediate(ghost, editorHost);
        }
      } else {
        activeGhostEl = null;
      }
      bindEditorObserver(editor, editorHost);

      const barHost = findBarStackHost(outer) || outer.parentElement;
      if (barHost) {
        document.querySelectorAll('body > [data-agy-cp="progress-bar"], body > [data-agy-cp="action-banner"]').forEach((el) => {
          el.remove();
        });
        if (!activeBarStack || !barHost.contains(activeBarStack)) {
          let stack = barHost.querySelector(':scope > [data-agy-cp="bar-stack"]');
          if (!stack) {
            stack = document.createElement('div');
            stack.setAttribute('data-agy-cp', 'bar-stack');
            stack.setAttribute('data-has-visible', '0');
            barHost.insertBefore(stack, barHost.firstChild);
          }
          activeBarStack = stack;
          activeBarHost = barHost;
        }

        if (!activeProgressBar || !activeBarStack.contains(activeProgressBar)) {
          let bar = activeBarStack.querySelector('[data-agy-cp="progress-bar"]');
          if (!bar) {
            bar = document.createElement('div');
            bar.setAttribute('data-agy-cp', 'progress-bar');
            bar.setAttribute('data-visible', '0');
            activeBarStack.appendChild(bar);
          }
          activeProgressBar = bar;
          lastProgressKey = '';
        }

        if (!activeActionBanner || !activeBarStack.contains(activeActionBanner)) {
          let banner = activeBarStack.querySelector('[data-agy-cp="action-banner"]');
          if (!banner) {
            banner = document.createElement('div');
            banner.setAttribute('data-agy-cp', 'action-banner');
            banner.setAttribute('data-visible', '0');
            activeBarStack.appendChild(banner);
          }
          activeActionBanner = banner;
        }
        syncBarStackVisibility();
      }

      const modelBtn = findModelButton(card);
      const anchor = findModelRowAnchor(modelBtn, card);
      if (anchor && anchor.anchorChild) {
        const existing = card.querySelector('[data-agy-cp="toolbar"]');
        if (!existing) {
          const tb = document.createElement('div');
          tb.setAttribute('data-agy-cp', 'toolbar');

          const split = document.createElement('div');
          split.className = 'agy-cp-split';
          split.setAttribute('data-menu-open', '0');

          const polishBtn = document.createElement('button');
          polishBtn.type = 'button';
          polishBtn.className = 'agy-cp-split-main';
          polishBtn.setAttribute('data-agy-cp-action', 'polish');
          polishBtn.setAttribute('aria-label', '润色草稿');
          polishBtn.title = '润色草稿 ' + (config.polishShortcut || 'Alt+Shift+P');
          polishBtn.setAttribute('data-icon-state', 'idle');
          polishBtn.innerHTML = ICONS.sparkle;
          polishBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void handlePolishTrigger();
          });

          const div = document.createElement('span');
          div.className = 'agy-cp-split-div';

          const dropBtn = document.createElement('button');
          dropBtn.type = 'button';
          dropBtn.className = 'agy-cp-split-drop';
          dropBtn.setAttribute('aria-label', 'Composer Plus 选项');
          dropBtn.title = 'Composer Plus';
          dropBtn.innerHTML = ICONS.chevron;
          dropBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const isOpen = activeMenu?.getAttribute('data-open') === '1';
            if (isOpen) {
              closeMenu();
            } else {
              renderMenuContent();
              positionPortalMenu();
              activeMenu?.setAttribute('data-open', '1');
              activeSplit?.setAttribute('data-menu-open', '1');
              startMenuResizeSync();
              requestPrewarm('menu');
            }
          });

          let menu = document.body.querySelector('[data-agy-cp="menu"]');
          if (!menu) {
            menu = document.createElement('div');
            menu.className = 'agy-cp-menu';
            menu.setAttribute('data-agy-cp', 'menu');
            menu.setAttribute('data-open', '0');
            document.body.appendChild(menu);
          }

          split.appendChild(polishBtn);
          split.appendChild(div);
          split.appendChild(dropBtn);
          tb.appendChild(split);
          anchor.anchorChild.insertAdjacentElement('afterend', tb);
          activeToolbar = tb;
          activeSplit = split;
          activeMenu = menu;
        } else {
          if (existing.parentElement !== anchor.rowContainer) {
            anchor.anchorChild.insertAdjacentElement('afterend', existing);
          }
          activeToolbar = existing;
          activeSplit = existing.querySelector('.agy-cp-split');
          activeMenu = document.body.querySelector('[data-agy-cp="menu"]') || activeMenu;
        }
      }
      scheduleViewUpdate();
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
      if (
        !ev.altKey &&
        !ev.ctrlKey &&
        !ev.metaKey &&
        (String(ev.key || '').length === 1 || ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === 'Enter')
      ) {
        userEditVersion += 1;
      }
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
        if (isWritingEditor || Date.now() - lastTabAcceptAt < 250) return;
        if (isComposing || isPopupMenuVisible(activeEditor)) return;
        if (!isEditorVisuallyEmpty(activeEditor)) return;
        const route = parseRoute();
        if (!route.conversationId || latestState?.conversationId !== route.conversationId) return;
        const predText = latestState?.prediction?.text || '';
        const predEpoch = latestState?.prediction?.turnEpoch || 0;
        if (!predText) return;
        lastTabAcceptAt = Date.now();
        ev.preventDefault();
        ev.stopPropagation();
        const targetEditor = activeEditor;
        void replaceEditorTextSafely(targetEditor, predText).then((wr) => {
          if (wr.ok) {
            dismissedPredictionKey = route.conversationId + ':' + predEpoch + ':' + predText;
          }
          updateGhostDisplay();
        });
      }
    };

    const onInputOrSelection = (ev) => {
      if (disposed) return;
      if (ev && !isEventInEditor(ev)) return;
      if (!isSyntheticCommandDispatch && (!isWritingEditor || ev?.isTrusted === true)) {
        userEditVersion += 1;
      }
      updateGhostDisplay();
      if (!isWritingEditor) {
        scheduleDraftPrewarm();
      }
      if (undoSnapshot && activeEditor && getEditorPlainText(activeEditor) === '') {
        undoSnapshot = null;
      }
    };

    const onBeforeInput = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev)) return;
      if (!isSyntheticCommandDispatch && (!isWritingEditor || ev?.isTrusted === true)) {
        userEditVersion += 1;
      }
      const inputType = String(ev?.inputType || '');
      if (/^(?:insert|history|format)/i.test(inputType)) {
        suppressGhostForPendingEdit(220);
      }
      scheduleGhostRecheck();
    };

    const onPaste = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { allowDocumentFallback: true })) return;
      if (isSyntheticCommandDispatch) return;
      if (isWritingEditor) {
        if (ev?.isTrusted === true) {
          userEditVersion += 1;
        }
        return;
      }
      userEditVersion += 1;
      const dt = ev?.clipboardData || null;
      if (hasTextualTransfer(dt)) {
        suppressGhostForPendingEdit(260);
      }
      scheduleGhostRecheck();
    };

    const onDrop = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { includeHost: true })) return;
      userEditVersion += 1;
      const dt = ev?.dataTransfer || null;
      if (hasTextualTransfer(dt)) {
        suppressGhostForPendingEdit(260);
      }
      scheduleGhostRecheck();
    };

    const onCut = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { allowDocumentFallback: true })) return;
      userEditVersion += 1;
      scheduleGhostRecheck();
    };

    const onCompositionStart = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { allowDocumentFallback: true })) return;
      userEditVersion += 1;
      isComposing = true;
      hideGhostImmediate();
    };
    const onCompositionUpdate = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { allowDocumentFallback: true })) return;
      isComposing = true;
      hideGhostImmediate();
    };
    const onCompositionEnd = (ev) => {
      if (disposed) return;
      if (!isEventInEditor(ev, { allowDocumentFallback: true })) return;
      isComposing = false;
      if (String(ev?.data || '').length > 0) {
        suppressGhostForPendingEdit(160);
      } else {
        updateGhostDisplay();
      }
      scheduleGhostRecheck();
    };

    const onFocusOut = (ev) => {
      if (disposed) return;
      if (isComposing && isEventInEditor(ev)) {
        isComposing = false;
        updateGhostDisplay();
      }
    };

    const onPopState = () => {
      if (disposed) return;
      checkRouteChange();
    };

    const onDocClick = (ev) => {
      if (disposed) return;
      if (
        activeMenu &&
        activeMenu.getAttribute('data-open') === '1' &&
        !activeToolbar?.contains(ev.target) &&
        !activeMenu.contains(ev.target)
      ) {
        closeMenu();
      }
    };

    const onWinResize = () => {
      if (disposed) return;
      if (activeMenu && activeMenu.getAttribute('data-open') === '1') {
        positionPortalMenu();
      }
      positionFloatingBars();
    };

    const themeObserver = new MutationObserver(() => {
      if (!disposed) syncThemeMode();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-agy-gwt-mode', 'data-theme', 'style'],
    });
    if (document.body) {
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-agy-theme', 'style'],
      });
    }
    const colorSchemeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const onColorSchemeChange = () => {
      if (!disposed) syncThemeMode();
    };
    colorSchemeMedia?.addEventListener?.('change', onColorSchemeChange);

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('beforeinput', onBeforeInput, true);
    document.addEventListener('input', onInputOrSelection, true);
    document.addEventListener('paste', onPaste, true);
    document.addEventListener('drop', onDrop, true);
    document.addEventListener('cut', onCut, true);
    document.addEventListener('compositionstart', onCompositionStart, true);
    document.addEventListener('compositionupdate', onCompositionUpdate, true);
    document.addEventListener('compositionend', onCompositionEnd, true);
    document.addEventListener('focusout', onFocusOut, true);
    document.addEventListener('click', onDocClick, false);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('resize', onWinResize);

    let mountTimer = null;
    function scheduleEnsureMounted() {
      if (disposed || mountScheduled) return;
      mountScheduled = true;
      mountTimer = setTimeout(() => {
        mountTimer = null;
        mountScheduled = false;
        if (!disposed) ensureMounted();
      }, 250);
    }

    const observer = new MutationObserver((mutations) => {
      if (disposed) return;
      let externalChange = false;
      for (const m of mutations) {
        if (m.target && m.target.nodeType === 1 && m.target.closest && m.target.closest('[data-agy-cp]')) {
          continue;
        }
        externalChange = true;
        break;
      }
      if (!externalChange) return;
      domDirty = true;
      if ((location.pathname || '') !== lastObservedPathname) {
        checkRouteChange();
      }
      if (!isMountedHealthy()) {
        scheduleEnsureMounted();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    let heartbeatTimer = null;
    const onVisibilityChange = () => {
      if (disposed) return;
      if (!document.hidden) {
        domDirty = true;
        if (heartbeatTimer) {
          clearTimeout(heartbeatTimer);
          heartbeatTimer = null;
        }
        void sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    async function sendHeartbeat() {
      if (disposed) return;
      if (document.hidden) {
        try {
          const route = parseRoute();
          const res = await apiFetch('/api/heartbeat', {
            method: 'POST',
            body: {
              targetId: BOOT.targetId,
              conversationId: route.conversationId,
              project: route.project,
              hidden: true,
            },
            timeoutMs: 2500,
          });
          consecutiveFailures = 0;
          const curRoute = parseRoute();
          if (res.config) config = res.config;
          hasLastHandoff = Boolean(res.hasLastHandoff);
          if (res.state && curRoute.conversationId === route.conversationId && res.state.conversationId === curRoute.conversationId) {
            latestState = res.state;
          }
        } catch {
          consecutiveFailures += 1;
        } finally {
          if (!disposed) {
            heartbeatTimer = setTimeout(() => void sendHeartbeat(), 5000);
          }
        }
        return;
      }

      if (isSidebarResizingActive()) {
        if (!disposed) {
          heartbeatTimer = setTimeout(() => void sendHeartbeat(), 260);
        }
        return;
      }

      ensureMounted();
      checkRouteChange();
      const route = parseRoute();
      const composerCard = findComposerCard(activeEditor);
      const stopBtns = composerCard
        ? Array.from(composerCard.querySelectorAll('button[data-testid="input-cancel-button"], button.agy-stop-button'))
        : [];
      const stopButtonPresent = stopBtns.some((btn) => {
        const r = btn.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const {
        stepsDone,
        stepsTotal,
        activeStepTitle,
        agentWorkingDom,
        domFocusLabel,
        domStageHint,
        runningToolCount,
        thinkingActive,
        thinkingExpanded,
        thinkingCharCount,
        responseCharCount,
        waitingForUser,
        waitingLabel,
        activeCharCount,
      } = readDomStepsAndStage(composerCard, { stopButtonPresent });
      const charCount = activeCharCount;
      const contentGrew = lastContentCharCount >= 0 && charCount > lastContentCharCount;
      lastContentCharCount = charCount;

      try {
        const res = await apiFetch('/api/heartbeat', {
          method: 'POST',
          body: {
            targetId: BOOT.targetId,
            conversationId: route.conversationId,
            project: route.project,
            stopButtonPresent,
            agentWorkingDom,
            domFocusLabel,
            stepsDone,
            stepsTotal,
            activeStepTitle,
            runningToolCount,
            thinkingActive,
            thinkingExpanded,
            thinkingCharCount,
            responseCharCount,
            waitingForUser,
            waitingLabel,
            contentCharCount: charCount,
            contentGrew,
            domStageHint,
          },
          timeoutMs: 3000,
        });
        consecutiveFailures = 0;
        const curRoute = parseRoute();
        if (res.config) config = res.config;
        hasLastHandoff = Boolean(res.hasLastHandoff);
        if (res.state && curRoute.conversationId === route.conversationId && res.state.conversationId === curRoute.conversationId) {
          latestState = res.state;
        }
        scheduleViewUpdate();
        if (res.pendingHandoff && curRoute.conversationId === route.conversationId) {
          void tryAutoClaimPendingHandoff(res.pendingHandoff);
        }
      } catch {
        consecutiveFailures += 1;
        if (consecutiveFailures >= 3) {
          scheduleViewUpdate();
        }
      } finally {
        if (!disposed) {
          if (handoffWatch && Date.now() > handoffWatch.untilMs) {
            handoffWatch = null;
          }
          const waitingHandoff = Boolean(handoffWatch && Date.now() <= handoffWatch.untilMs);
          const waitingPrediction =
            latestState?.phase === 'idle' &&
            !latestState?.prediction &&
            Boolean(config?.features?.ghostPredict) &&
            latestState?.lastFinishedAtMs > 0 &&
            Date.now() - latestState.lastFinishedAtMs < 6000;
          const nextMs = consecutiveFailures >= 3
            ? 5000
            : (waitingHandoff ? 250 : (waitingPrediction ? 450 : (latestState?.phase === 'running' ? 700 : 2200)));
          heartbeatTimer = setTimeout(() => void sendHeartbeat(), nextMs);
        }
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (heartbeatTimer) clearTimeout(heartbeatTimer);
      if (pendingBannerTimer) clearTimeout(pendingBannerTimer);
      if (pendingEditRecheckTimer) clearTimeout(pendingEditRecheckTimer);
      if (prewarmDebounceTimer) clearTimeout(prewarmDebounceTimer);
      if (mountTimer) clearTimeout(mountTimer);
      if (viewUpdateRaf) cancelAnimationFrame(viewUpdateRaf);
      if (pendingEditRaf) cancelAnimationFrame(pendingEditRaf);
      handoffWatch = null;
      stopMenuResizeSync();
      disconnectEditorObserver();
      observer.disconnect();
      themeObserver.disconnect();
      colorSchemeMedia?.removeEventListener?.('change', onColorSchemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('beforeinput', onBeforeInput, true);
      document.removeEventListener('input', onInputOrSelection, true);
      document.removeEventListener('paste', onPaste, true);
      document.removeEventListener('drop', onDrop, true);
      document.removeEventListener('cut', onCut, true);
      document.removeEventListener('compositionstart', onCompositionStart, true);
      document.removeEventListener('compositionupdate', onCompositionUpdate, true);
      document.removeEventListener('compositionend', onCompositionEnd, true);
      document.removeEventListener('focusout', onFocusOut, true);
      document.removeEventListener('click', onDocClick, false);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('resize', onWinResize);
      document.documentElement.removeAttribute('data-agy-cp-theme');
      document.querySelectorAll('[data-agy-cp]').forEach((el) => el.remove());
      document.querySelectorAll('[data-agy-cp-ghost-host]').forEach((el) => el.removeAttribute('data-agy-cp-ghost-host'));
      document.querySelectorAll('[data-agy-cp-has-lexical-placeholder]').forEach((el) => el.removeAttribute('data-agy-cp-has-lexical-placeholder'));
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
