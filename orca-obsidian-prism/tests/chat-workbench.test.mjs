import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/chat-workbench.js';

const { mount } = globalThis.__orcaPrismWorkbench;

function transcript(tops) {
  const scroll = {
    isConnected: true,
    scrollTop: 0,
    scrollHeight: 1400,
    clientHeight: 400,
    getBoundingClientRect: () => ({ top: 80, height: 400 }),
    closest: (selector) => selector.includes('[data-native-chat-scroll]') ? scroll : null,
    querySelectorAll: () => bubbles,
  };
  const bubbles = tops.map(([top, height]) => ({
    closest: scroll.closest,
    getBoundingClientRect: () => ({ top: 80 + top - scroll.scrollTop, height }),
  }));
  return scroll;
}

function press(win, key, options) {
  const event = Object.assign(new Event('keydown', { cancelable: true }), { key, altKey: true }, options);
  win.dispatchEvent(event);
  return event.defaultPrevented;
}

test('跳轮按滚动区坐标跳过隐藏气泡，在首尾不吞快捷键', () => {
  const win = new EventTarget();
  const scroll = transcript([[0, 40], [110, 0], [330, 40], [870, 40]]);
  const api = mount({ win, doc: { activeElement: scroll }, getConfig: () => ({ enabled: true, codeFolding: false }) });
  assert.equal(press(win, 'ArrowUp'), false);
  assert.equal(press(win, 'ArrowDown'), true);
  assert.equal(scroll.scrollTop, 314);
  press(win, 'ArrowDown');
  assert.equal(scroll.scrollTop, 854);
  assert.equal(press(win, 'ArrowDown'), false);
  press(win, 'ArrowUp');
  assert.equal(scroll.scrollTop, 314);
  press(win, 'ArrowUp');
  assert.equal(scroll.scrollTop, 0);
  api.destroy();
});

test('跳轮不接管编辑器、输入法和组合键，切换开关和销毁后立即失效', () => {
  const win = new EventTarget();
  const scroll = transcript([[0, 40], [350, 40]]);
  const doc = { activeElement: { isContentEditable: true, closest: () => scroll } };
  const config = { enabled: true, codeFolding: false };
  const api = mount({ win, doc, getConfig: () => config });
  assert.equal(press(win, 'ArrowDown'), false);
  doc.activeElement = scroll;
  for (const options of [{ isComposing: true }, { ctrlKey: true }, { shiftKey: true }, { metaKey: true }, { altKey: false }]) {
    assert.equal(press(win, 'ArrowDown', options), false);
  }
  config.turnNavigation = false;
  api.refresh();
  assert.equal(press(win, 'ArrowDown'), false);
  config.turnNavigation = true;
  config.enabled = false;
  api.refresh();
  assert.equal(press(win, 'ArrowDown'), false);
  assert.equal(scroll.scrollTop, 0);
  config.enabled = true;
  api.refresh();
  assert.equal(press(win, 'ArrowDown'), true);
  api.destroy();
  assert.equal(press(win, 'ArrowUp'), false);
  assert.equal(scroll.scrollTop, 334);
});
