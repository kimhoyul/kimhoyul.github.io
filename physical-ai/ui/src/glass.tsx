import React, { useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { GlassLayer } from '../vendor/liquid-glass/glass-layer';
import { GlassCard } from '../vendor/liquid-glass/glass-card';
import { GlassButton } from '../vendor/liquid-glass/glass-button';

// Keep the lecture's existing DOM, focus, form behavior and event handlers intact.
// Official GlassLayer is explicitly designed to wrap your own DOM. No shader is altered.
const key = 'lecture-studio-glass-quality-v1';
const media = matchMedia('(prefers-reduced-motion: reduce)');
let preference = 'auto';
try { preference = localStorage.getItem(key) || 'auto'; } catch {}
const hardware = navigator as Navigator & { deviceMemory?: number };
function webglAvailable() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}
const capable = webglAvailable();
const lowPower = (hardware.deviceMemory !== undefined && hardware.deviceMemory <= 4) ||
  (hardware.hardwareConcurrency !== undefined && hardware.hardwareConcurrency <= 4);
function enhanced() { return capable && preference !== 'lite' && (preference === 'full' || !lowPower && !media.matches); }
let update: (() => void) | undefined;
function applyQuality(value: string) {
  preference = value;
  try { localStorage.setItem(key, value); } catch {}
  document.documentElement.dataset.glassQuality = enhanced() ? 'full' : 'lite';
  window.dispatchEvent(new CustomEvent('lecture-glass-quality', { detail: { preference, enhanced: enhanced(), capable } }));
  update?.();
}
applyQuality(preference);
media.addEventListener('change', () => applyQuality(preference));
// A GPU context loss restores readable CSS surfaces immediately, without reloading a lesson.
addEventListener('webglcontextlost', () => applyQuality('lite'), true);

function Layer({ host }: { host: HTMLElement }) {
  useLayoutEffect(() => {
    const canvas = Array.from(host.children).find(el => el.tagName === 'CANVAS');
    if (canvas) host.prepend(canvas);
    host.setAttribute('data-glass-host', '');
    return () => host.removeAttribute('data-glass-host');
  }, [host]);
  return createPortal(<GlassLayer material={host.classList.contains('primary') ? 'tinted' : 'clear'}
    tint={0.65} pull={false} swell={!media.matches} disabled={!enhanced()} />, host);
}
function Quality() {
  const [value, setValue] = useState(preference);
  return <label className="quality-control"><span>화면 효과</span><select aria-label="화면 효과" value={value}
    onChange={event => { setValue(event.target.value); applyQuality(event.target.value); }}>
    <option value="auto">자동</option><option value="full" disabled={!capable}>Liquid Glass</option><option value="lite">가볍게</option>
  </select></label>;
}
function Summary() {
  return <GlassCard className="studio-glass-summary rounded-[28px]" tint={0.76} blur={4}>
    <span className="summary-orbit" aria-hidden="true">◌</span><span className="ey">YOUR TEACHING SPACE</span>
    <strong>작은 변화가,<br />큰 배움이 되는 곳.</strong><p>강의 자료부터 실시간 시연까지.<br />한 공간에서 자연스럽게 이어집니다.</p>
    <div className="summary-rule" /><div className="summary-stats"><span><b>06</b>강의 차시</span><span><b>86</b>수업 장면</span><span><b>LAN</b>함께하는 수업</span></div>
  </GlassCard>;
}
function App() {
  const [, redraw] = useState(0);
  update = () => redraw(n => n + 1);
  const controls = document.getElementById('glassQuality');
  const summary = document.getElementById('glassSummary');
  const help = document.getElementById('glassHelp');
  // Bound the number of DOM snapshots. Long text, course lists and lecture canvases
  // use opaque reading surfaces rather than additional WebGL views.
  const hosts = enhanced() ? Array.from(document.querySelectorAll<HTMLElement>(
    'header button:not(#openStudent), #start, #prev, #next, .live-entry button[type="submit"], #fs'
  )).filter(el => el.isConnected && !el.hidden && !el.closest('[hidden]')).slice(0, 14) : [];
  return <>
    {hosts.map(host => <Layer key={getID(host)} host={host} />)}
    {controls && createPortal(<Quality key={preference} />, controls)}
    {summary && (enhanced() ? createPortal(<Summary />, summary) : createPortal(<div className="studio-glass-summary lite-summary"><span className="ey">YOUR TEACHING SPACE</span><strong>작은 변화가,<br />큰 배움이 되는 곳.</strong><p>강의 자료부터 실시간 시연까지.<br />한 공간에서 자연스럽게 이어집니다.</p><div className="summary-rule"/><div className="summary-stats"><span><b>06</b>강의 차시</span><span><b>86</b>수업 장면</span><span><b>LAN</b>함께하는 수업</span></div></div>, summary))}
    {help && createPortal(enhanced() ? <GlassButton size="sm" material="tinted" pull={false} className="studio-help-button" onClick={showGuide}>수업 준비 가이드 ↗</GlassButton> : <button className="studio-help-button" onClick={showGuide}>수업 준비 가이드 ↗</button>, help)}
  </>;
}
const ids = new WeakMap<HTMLElement, number>(); let serial = 0;
function showGuide() { const guide = document.getElementById('startGuide') as HTMLDetailsElement | null; if (guide) { guide.open = true; guide.scrollIntoView({ behavior: media.matches ? 'instant' : 'smooth', block: 'center' }); } }
function getID(host: HTMLElement) { if (!ids.has(host)) ids.set(host, ++serial); return ids.get(host); }
const mount = document.createElement('div'); mount.id = 'glassRoot'; document.body.append(mount);
const root = createRoot(mount);
let queued = false;
function refresh() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; root.render(<App />); }); }
// Observe only UI replacement, not canvases/React-owned nodes, to avoid feedback loops.
new MutationObserver(records => {
  if (records.some(record => !((record.target as Element).closest?.('#glassRoot,#glassQuality,#glassSummary,#glassHelp,[data-glass-host]')) &&
    [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element && node.tagName !== 'CANVAS' && node.tagName !== 'STYLE'))) refresh();
}).observe(document.body, { childList: true, subtree: true });
refresh();
