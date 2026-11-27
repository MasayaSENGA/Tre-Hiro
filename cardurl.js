/*
 * トレひろ – カードURL・カードID（ショートID）をコピーするボタン
 */

(() => {
  "use strict";

  const BUTTON = "data-twc-copy-card-url";
  const ID_BUTTON = "data-twc-copy-card-id";
  let enabled = true;
  let observer = null;
  const timers = new WeakMap();

  function cardDialog() {
    return (
      document.querySelector('div[role="dialog"][data-testid="card-back-name"]') ||
      document.querySelector("#layer-manager-card-back div[role=\"dialog\"]")
    );
  }

  function cardShortId() {
    const match = /^\/c\/([^/]+)(?:\/|$)/.exec(location.pathname);
    return match ? match[1] : "";
  }

  function cardUrl() {
    const id = cardShortId();
    return id ? `${location.origin}/c/${id}/` : "";
  }

  function makeSvg(inner) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = inner;
    return svg;
  }

  const COPY_ICON = '<rect x="5.25" y="2.25" width="8.5" height="10.5" rx="1.5"/><path d="M10.75 12.75v1A1.25 1.25 0 0 1 9.5 15h-6A1.25 1.25 0 0 1 2.25 13.75v-8.5A1.25 1.25 0 0 1 3.5 4h1.75"/>';
  // 「#」の形。URL のコピーと見分けられるようにする。
  const ID_ICON = '<path d="M6.25 2.25 5 13.75"/><path d="M11 2.25 9.75 13.75"/><path d="M2.75 5.75h11"/><path d="M2.25 10.25h11"/>';

  const KINDS = [
    { attr: BUTTON, className: "twc-copy-card-url", label: "カードURL", icon: COPY_ICON, value: cardUrl },
    { attr: ID_BUTTON, className: "twc-copy-card-id", label: "カードID", icon: ID_ICON, value: cardShortId },
  ];

  function showResult(button, label, copied) {
    button.setAttribute("aria-label", copied ? `${label}をコピーしました` : `${label}をコピーできませんでした`);
    button.dataset.copied = copied ? "true" : "false";
    clearTimeout(timers.get(button));
    timers.set(button, setTimeout(() => {
      if (!button.isConnected) return;
      button.setAttribute("aria-label", `${label}をコピー`);
      delete button.dataset.copied;
    }, 1800));
  }

  function makeItem(kind) {
    const item = document.createElement("li");
    item.setAttribute(kind.attr, "");
    const button = document.createElement("button");
    button.type = "button";
    button.className = kind.className;
    button.setAttribute("aria-label", `${kind.label}をコピー`);
    button.title = `${kind.label}をコピー`;
    button.appendChild(makeSvg(kind.icon));
    button.addEventListener("click", async () => {
      const text = kind.value();
      const copied = !!text && await twcCopyText(text);
      showResult(button, kind.label, copied);
    });
    item.appendChild(button);
    return item;
  }

  function addButtons(dialog) {
    const header = dialog.querySelector("header");
    const actions = header && header.querySelector("ul");
    if (!actions) return;

    // ヘッダー右上の操作列の先頭に「URLのコピー → IDのコピー」の順で置く。
    let prev = null;
    for (const kind of KINDS) {
      let item = actions.querySelector(`:scope > [${kind.attr}]`);
      if (!item) {
        item = makeItem(kind);
        actions.insertBefore(item, prev ? prev.nextElementSibling : actions.firstElementChild);
      }
      prev = item;
    }
  }

  function removeButtons() {
    document.querySelectorAll(`[${BUTTON}], [${ID_BUTTON}]`).forEach((item) => item.remove());
  }

  function scan() {
    const dialog = cardDialog();
    if (enabled && dialog) addButtons(dialog);
    else removeButtons();
  }

  function start() {
    if (observer) return;
    observer = new MutationObserver(scan);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    scan();
  }

  function apply(settings) {
    enabled = !!settings.enabled;
    if (enabled) start();
    else {
      if (observer) observer.disconnect();
      observer = null;
      removeButtons();
    }
  }

  function whenReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    } else fn();
  }

  whenReady(() => {
    chrome.storage.sync.get(TWC_DEFAULTS, (stored) => {
      apply(chrome.runtime.lastError ? TWC_DEFAULTS : stored);
    });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync" || !("enabled" in changes)) return;
    whenReady(() => {
      chrome.storage.sync.get(TWC_DEFAULTS, (stored) => apply(stored));
    });
  });
})();
