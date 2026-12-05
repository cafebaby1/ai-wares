// ==UserScript==
// @name         图片获取
// @namespace    http://tampermonkey.net/
// @version      2026-04-03
// @description  try to take over the world!
// @author       You
// @match        https://member.bilibili.com/platform/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=bilibili.com
// @grant        window.onurlchange
// ==/UserScript==

(function () {
    'use strict';

    const TARGET_PATH = '/platform/upload/video/';

    let observer = null;
    let boundEl = null; // 记录已绑定的 .cover-main

    function tryBind() {
        // 不在目标页面就直接跳过
        if (!location.pathname.startsWith(TARGET_PATH)) return;

        const el = document.querySelector('.cover-img');
        if (!el) return;

        const main = el.closest('.cover-main');
        if (!main || main === boundEl) return;

        // 清理旧绑定标记（如果之前绑过别的元素）
        if (boundEl) delete boundEl.dataset.coverBound;

        boundEl = main;
        main.dataset.coverBound = '1';

        main.addEventListener('click', () => {
            const src = getComputedStyle(el)
                .backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
            if (!src) return;
            window.open(new URL(src, location.href).href, '_blank', 'noopener');
        });

        // 绑定成功后可以断开 MutationObserver
        observer?.disconnect();
        observer = null;
    }

    // 1. 首次进入时尝试（应对直接打开目标页面的情况）
    tryBind();

    // 2. 监听 SPA 路由变化：拦截 pushState / replaceState + popstate
    const originalPush = history.pushState;
    const originalReplace = history.replaceState;

    history.pushState = function (...args) {
        originalPush.apply(this, args);
        onUrlChange();
    };
    history.replaceState = function (...args) {
        originalReplace.apply(this, args);
        onUrlChange();
    };
    window.addEventListener('popstate', onUrlChange);

    // 3. 监听页面内容变化，应对元素延迟渲染
    function setupObserver() {
        if (observer) return;
        observer = new MutationObserver(() => {
            tryBind();
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    let lastHref = location.href;

    function onUrlChange() {
        if (location.href === lastHref) return;
        lastHref = location.href;

        // 路由变了，重新尝试绑定
        boundEl = null; // 允许在新页面重新绑定
        tryBind();
        setupObserver(); // 确保观察器在运行
    }

    // 初始如果还没绑定成功，就开启观察器等待元素出现
    if (!boundEl) setupObserver();

})();
