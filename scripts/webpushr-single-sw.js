'use strict';

/**
 * Make webpushr reuse the site's own service worker (/sw.js).
 *
 * hexo-web-push-notification appends `webpushr('setup', { key })` to every page.
 * Without an `sw` option webpushr registers /webpushr-sw.js on every load. That
 * fights /sw.js (registered by hexo-offline-popup) for the same scope, so the
 * "操作通知 已更新最新版本（刷新生效）" popup came back after every refresh.
 * /sw.js imports webpushr's push handler (service_worker.importScripts in _config.yml),
 * so webpushr can use it directly.
 */
hexo.extend.filter.register('after_render:html', html => {
  return html.replace(/webpushr\('setup',\s*\{(?![^}]*'sw')/g, "webpushr('setup', { 'sw': 'none',");
}, 100);
