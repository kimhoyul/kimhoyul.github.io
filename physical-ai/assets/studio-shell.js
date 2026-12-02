/* Small DOM integration layer; course state and data formats remain in the lesson app. */
(() => {
  'use strict';
  const css = document.getElementById('studioTheme');
  if (css) document.head.append(css);
  function decorate() {
    const actions = document.querySelector('header .head-actions');
    if (actions && !document.getElementById('glassQuality')) {
      const slot = document.createElement('span'); slot.id = 'glassQuality'; actions.append(slot);
    }
    document.querySelectorAll('[data-slide]').forEach(el => {
      if (el.classList.contains('active')) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
    });
    const code = document.querySelector('#codeModal .dialog');
    if (code) code.setAttribute('aria-labelledby', 'codeHeading');
  }
  const home = renderHome, teacher = renderTeacher, slide = renderSlide;
  renderHome = function() { const result = home(); decorate(); return result; };
  renderTeacher = function() { const result = teacher(); decorate(); return result; };
  renderSlide = function() { const result = slide(); decorate(); return result; };
  decorate();
  const headerSize = new ResizeObserver(entries => {
    const height = entries[0]?.target.getBoundingClientRect().height;
    if (height) document.documentElement.style.setProperty('--header-height', height + 'px');
  });
  let watchedHeader;
  function measureHeader() {
    const header = document.querySelector('header');
    if (header && header !== watchedHeader) { headerSize.disconnect(); headerSize.observe(header); watchedHeader = header; }
  }
  measureHeader();
  new MutationObserver(measureHeader).observe(document.getElementById('app'), { childList: true });

  // Trap focus for all existing dialogs while retaining their original save/cancel behavior.
  let lastModal = null, returnFocus = null;
  const focusable = panel => [...panel.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')]
    .filter(el => !el.disabled && !el.hidden && el.getClientRects().length);
  const observe = new MutationObserver(() => {
    const modal = [...document.querySelectorAll('.modal')].find(el => !el.hidden);
    if (modal === lastModal) return;
    if (modal) {
      returnFocus = document.activeElement;
      lastModal = modal;
      if (!modal.contains(document.activeElement)) focusable(modal)[0]?.focus();
    } else {
      lastModal = null;
      if (returnFocus?.isConnected && !returnFocus.closest('[hidden]')) returnFocus.focus();
      returnFocus = null;
    }
  });
  window.lectureShowRoster = students => {
    let modal = document.getElementById('rosterModal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'rosterModal'; modal.className = 'modal'; modal.hidden = true;
      modal.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="rosterHeading"><h2 id="rosterHeading"></h2><p class="hint">현재 강의에 연결된 학생입니다.</p><ul class="roster-list"></ul><div class="actions"><span></span><button class="primary" id="closeRoster">닫기</button></div></div>';
      document.body.append(modal);
      observe.observe(modal, { attributes: true, attributeFilter: ['hidden'] });
      modal.querySelector('button').onclick = () => { modal.hidden = true; };
    }
    modal.querySelector('h2').textContent = '접속 학생 ' + students.length + '명';
    const list = modal.querySelector('ul'); list.replaceChildren();
    for (const student of students) { const li = document.createElement('li'); li.textContent = student.name; list.append(li); }
    if (!students.length) { const li = document.createElement('li'); li.textContent = '학생의 접속을 기다리고 있습니다.'; list.append(li); }
    modal.hidden = false;
  };
  document.querySelectorAll('.modal').forEach(el => observe.observe(el, { attributes: true, attributeFilter: ['hidden'] }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && lastModal?.id === 'rosterModal') { lastModal.hidden = true; event.preventDefault(); return; }
    if (event.key !== 'Tab' || !lastModal) return;
    const items = focusable(lastModal), first = items[0], last = items.at(-1);
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && (document.activeElement === first || !lastModal.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !lastModal.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
})();
