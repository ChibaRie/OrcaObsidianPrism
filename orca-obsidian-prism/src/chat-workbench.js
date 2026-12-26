// Orca 原生对话：已完成回复的代码栏与当前视口内的用户轮次导航。
(function (root) {
  'use strict';

  const SCROLL = '.native-chat-appearance [data-native-chat-scroll]';
  const PROSE = '.native-chat-markdown:is([data-native-chat-quote-source], [data-native-chat-message-author="agent"] > [data-native-chat-find-entry])';
  const USER = '[data-native-chat-user-bubble], .bg-chat-user-surface';
  const CARD = '[data-native-chat-code-block]';
  const SKIP = '.xterm, .monaco-editor, .cm-editor, .native-chat-composer-card, [data-composer-field], ' +
    '[data-native-chat-rail], [data-native-chat-find-bar], [data-orca-prism-ignore="1"], ' +
    '[role="dialog"], [role="menu"], [role="listbox"], [role="textbox"], [contenteditable], input, textarea, select';
  const MIN_LINES = 48;

  // Orca 高亮后每个 token 可能是独立文本节点。只数换行，不拼接、存储或导出代码。
  function countLines(pre) {
    const walker = pre.ownerDocument.createTreeWalker(pre, 4); // NodeFilter.SHOW_TEXT
    let lines = 0;
    let tail = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.data;
      if (!text.length) continue;
      for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) lines += 1;
      tail = !text.endsWith('\n');
    }
    return lines + Number(tail);
  }

  function transcriptAt(target) {
    const scroll = target?.closest?.(SCROLL);
    if (!scroll || target.isContentEditable || target.closest(SKIP) || target.closest('button, [role="button"]')) return null;
    return target === scroll || target.closest(USER) || target.closest(PROSE) ? scroll : null;
  }

  function jump(scroll, up) {
    const box = scroll.getBoundingClientRect();
    if (!box.height) return false;
    const bubbles = scroll.querySelectorAll(USER);
    const start = up ? bubbles.length - 1 : 0;
    for (let i = start; i >= 0 && i < bubbles.length; i += up ? -1 : 1) {
      const bubble = bubbles[i];
      if (bubble.closest(SCROLL) !== scroll || bubble.closest(SKIP)) continue;
      const rect = bubble.getBoundingClientRect();
      const offset = rect.top - box.top - 16;
      if (!rect.height || (up ? offset >= -4 : offset <= 4)) continue;
      const top = Math.max(0, Math.min(scroll.scrollHeight - scroll.clientHeight, scroll.scrollTop + offset));
      if (Math.abs(top - scroll.scrollTop) < 1) continue;
      scroll.scrollTop = top;
      return true;
    }
    return false;
  }

  function mount({ doc, win, getConfig }) {
    const cards = new Map();
    const dirty = new Set();
    let observer = null;
    let frame = 0;
    let zh = false;
    let navigating = false;
    let lastScroll = null;
    let destroyed = false;

    // 点击非焦点文本后 keydown 的目标可能退回 body；不猜测当前分栏。
    function remember(event) {
      lastScroll = transcriptAt(event.target);
    }

    function onKey(event) {
      if (event.defaultPrevented || event.isComposing || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      const target = event.target === win || event.target === doc ? doc.activeElement : event.target;
      const scroll = target === doc.body ? lastScroll : transcriptAt(target);
      if (scroll?.isConnected && jump(scroll, event.key === 'ArrowUp')) event.preventDefault();
    }

    function setNavigation(enabled) {
      if (navigating === enabled) return;
      navigating = enabled;
      lastScroll = null;
      const method = enabled ? 'addEventListener' : 'removeEventListener';
      win[method]('pointerdown', remember, true);
      win[method]('focusin', remember, true);
      win[method]('keydown', onKey);
    }

    function label({ button, lines }) {
      if (!button) return;
      const open = button.getAttribute('aria-expanded') === 'true';
      const action = zh ? (open ? '折叠' : '展开') : (open ? 'Fold' : 'Expand');
      button.setAttribute('data-label', zh ? `${action} (${lines} 行)` : `${action} (${lines})`);
      button.setAttribute('aria-label', zh ? `${action}代码 (${lines} 行)` : `${action} code (${lines} lines)`);
    }

    function toggle(event) {
      const button = event.currentTarget;
      const card = button.closest(CARD);
      const entry = cards.get(card);
      if (entry?.button !== button) return;
      event.stopPropagation();
      const fold = button.getAttribute('aria-expanded') === 'true';
      const scroll = card.closest(SCROLL);
      const offset = fold && scroll ? card.getBoundingClientRect().top - scroll.getBoundingClientRect().top : 0;
      const top = offset < 0 ? scroll.scrollTop + offset - 12 : null;
      card.toggleAttribute('data-op-code-folded', fold);
      button.setAttribute('aria-expanded', String(!fold));
      label(entry);
      if (top !== null) scroll.scrollTop = Math.max(0, top);
    }

    function remove(card) {
      const entry = cards.get(card);
      if (!entry) return;
      entry.button?.removeEventListener('click', toggle);
      entry.button?.remove();
      entry.header.removeAttribute('data-op-code-header');
      card.removeAttribute('data-op-code-folded');
      card.removeAttribute('data-op-code');
      cards.delete(card);
    }

    function sync(card) {
      // 1.4.246 起仅已完成的助理正文直属行有 message-id；虚拟列表外层同名属性不代表完成。
      const prose = card.closest(PROSE);
      if (!card.isConnected || !card.matches(CARD) || !prose?.parentElement?.hasAttribute('data-native-chat-message-id') ||
          !prose.closest(SCROLL) || card.closest(SKIP) || card.closest('[data-block-fade], [aria-busy="true"]')) return remove(card);
      const pre = card.querySelector(':scope > pre[data-native-chat-code-content]');
      if (!pre || pre.hidden || card.querySelector(':scope > iframe')) return remove(card);
      // 有语言标签时工具组在栏内；无语言时原生按钮组在 pre 后方，靠 CSS 排序，保留 React 子树。
      const plain = pre === card.firstElementChild;
      const header = plain ? pre.nextElementSibling : pre.previousElementSibling;
      const actions = plain ? header : header?.lastElementChild;
      if (!header?.matches('div') || !actions?.matches('div') || !actions.querySelector('button:not(.op-code-fold)')) return remove(card);
      const prev = cards.get(card);
      if (prev?.pre !== pre) observer.observe(pre, { subtree: true, characterData: true });
      const lines = countLines(pre);
      const foldable = lines >= MIN_LINES;
      if (plain && !foldable) return remove(card);
      if (prev && prev.header === header && prev.pre === pre && prev.lines === lines &&
          (!foldable || prev.button?.parentElement === actions)) return;
      remove(card);
      const button = foldable ? doc.createElement('button') : null;
      const entry = { header, pre, button, lines };
      cards.set(card, entry);
      card.setAttribute('data-op-code', plain ? 'plain' : 'language');
      header.setAttribute('data-op-code-header', '');
      if (!button) return;
      button.type = 'button';
      button.className = 'op-code-fold';
      button.setAttribute('data-orca-prism-ignore', '1');
      button.setAttribute('data-native-chat-find-skip', '');
      button.setAttribute('aria-expanded', 'true');
      label(entry);
      button.addEventListener('click', toggle);
      actions.prepend(button);
    }

    function flush() {
      frame = 0;
      for (const card of dirty) sync(card);
      dirty.clear();
    }

    function collect(node) {
      if (node.nodeType !== 1) return;
      if (node.matches(CARD) || cards.has(node)) dirty.add(node);
      else if (node.firstElementChild) for (const card of node.querySelectorAll(CARD)) dirty.add(card);
    }

    function changed(records) {
      for (const record of records) {
        const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        const card = target?.closest(CARD);
        if (card) {
          if (record.addedNodes[0]?.matches?.('.op-code-fold')) continue;
          dirty.add(card);
        } else if (record.type === 'attributes') {
          if (target.matches('[data-op-code], [data-native-chat-message-id], [data-native-chat-message-author], .native-chat-markdown') ||
              record.attributeName === 'data-native-chat-message-id') collect(target);
        } else if (record.type === 'childList' && !target?.closest(SKIP)) {
          for (const node of record.addedNodes) collect(node);
          for (const node of record.removedNodes) collect(node);
        }
      }
      if (dirty.size && !frame) frame = win.requestAnimationFrame(flush);
    }

    function stopFolding() {
      observer?.disconnect();
      observer = null;
      if (frame) win.cancelAnimationFrame(frame);
      frame = 0;
      dirty.clear();
      for (const card of cards.keys()) remove(card);
    }

    function refresh() {
      if (destroyed) return;
      const config = getConfig();
      setNavigation(!!config.enabled && config.turnNavigation !== false);
      if (!config.enabled || config.codeFolding === false) return stopFolding();
      const wasZh = zh;
      zh = config.language === 'zh-CN' || (config.language !== 'en' && !/^en/i.test(win.navigator?.language || 'zh'));
      if (observer) {
        if (wasZh !== zh) for (const entry of cards.values()) label(entry);
        return;
      }
      if (!win.MutationObserver) return;
      observer = new win.MutationObserver(changed);
      observer.observe(doc.documentElement, {
        subtree: true,
        childList: true,
        attributeFilter: ['data-native-chat-message-id', 'data-native-chat-message-author', 'data-native-chat-find-entry',
          'data-native-chat-quote-source', 'data-native-chat-code-block', 'data-block-fade', 'aria-busy', 'hidden'],
      });
      for (const card of doc.querySelectorAll(`${SCROLL} ${PROSE} ${CARD}`)) sync(card);
    }

    function destroy() {
      destroyed = true;
      setNavigation(false);
      stopFolding();
    }

    refresh();
    return { refresh, destroy };
  }

  root.__orcaPrismWorkbench = { mount };
})(globalThis);
