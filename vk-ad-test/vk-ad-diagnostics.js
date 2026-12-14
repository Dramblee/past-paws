
"use strict";

const panel = document.createElement("details");
panel.style.cssText = "position:fixed;right:8px;bottom:8px;z-index:99999;width:min(460px,calc(100vw - 16px));background:#151823;color:#fff;padding:8px;border:1px solid #8794ab;border-radius:8px;box-sizing:border-box;font:14px system-ui";
const title = document.createElement("summary");
title.textContent = "Диагностика рекламы VK";
const output = document.createElement("pre");
output.style.cssText = "max-height:32vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere";
output.textContent = "Тестовая сборка. Проиграй раунд и нажми кнопку рекламы.";
panel.append(title, output);
document.body.append(panel);

let callNumber = 0;
const entries = [];
function log(message) {
  entries.push(message);
  output.textContent = entries.slice(-30).join("\n");
  output.scrollTop = output.scrollHeight;
  panel.open = true;
}

window.logVkAdCall = async (method, params, timeoutMs, withTimeout) => {
  const call = '#' + (++callNumber) + ' ' + method;
  const started = Date.now();
  let timedOut = false;
  const elapsed = () => Date.now() - started + ' мс';
  log(call + ' запрос: ' + JSON.stringify(params));
  const pending = Promise.resolve().then(() => window.vkBridge.send(method, params));
  const observed = pending.then(
    response => {
      log(call + (timedOut ? ' поздний ответ' : ' ответ') + ' (' + elapsed() + '): ' + JSON.stringify(response));
      if (method === 'VKWebAppCheckNativeAds' && !response?.result) {
        log(call + ' показ не вызван: проверка не подтвердила доступность.');
      }
      return response;
    },
    error => {
      const details = error instanceof Error ? error.message : JSON.stringify(error);
      log(call + (timedOut ? ' поздняя ошибка' : ' ошибка VK Bridge') + ' (' + elapsed() + '): ' + details);
      throw error;
    }
  );

  try {
    return await withTimeout(observed, timeoutMs);
  } catch (error) {
    if (error instanceof Error && error.message === 'SDK timeout') {
      timedOut = true;
      log(call + ' тайм-аут игры: ' + timeoutMs + ' мс.');
    }
    throw error;
  }
};
