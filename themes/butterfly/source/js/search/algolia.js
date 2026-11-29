window.addEventListener('load', () => {
  // instantsearch.js（约 86KB）和它的样式不再随页面加载：鼠标移到搜索按钮上、或第一次点开搜索时才加载并初始化
  let searchReady = null
  const loadSearch = () => {
    if (searchReady) return searchReady
    const algolia = GLOBAL_CONFIG.algolia
    if (!(algolia.appId && algolia.apiKey && algolia.indexName)) {
      console.error('Algolia setting is invalid!')
      searchReady = Promise.resolve(false)
      return searchReady
    }
    if (algolia.css && !document.querySelector('link[data-algolia-css]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = algolia.css
      link.setAttribute('data-algolia-css', '')
      document.head.appendChild(link)
    }
    const lib = typeof instantsearch === 'function' ? Promise.resolve() : getScript(algolia.js)
    searchReady = lib.then(() => {
      initSearch()
      return true
    }).catch(err => {
      // 加载失败（比如网络断了）就清掉，下次点开再试
      console.error(err)
      searchReady = null
      return false
    })
    return searchReady
  }

  const focusInput = () => {
    const input = document.querySelector('#algolia-search .ais-search-box--input')
    input && input.focus()
  }

  const openSearch = () => {
    document.body.style.cssText = 'width: 100%;overflow: hidden'
    document.querySelector('#algolia-search .search-dialog').style.display = 'block'
    focusInput()
    loadSearch().then(ok => { ok && focusInput() })
    btf.fadeIn(document.getElementById('search-mask'), 0.5)
    // shortcut: ESC
    document.addEventListener('keydown', function f (event) {
      if (event.code === 'Escape') {
        closeSearch()
        document.removeEventListener('keydown', f)
      }
    })
  }

  const closeSearch = () => {
    document.body.style.cssText = "width: '';overflow: ''"
    const $searchDialog = document.querySelector('#algolia-search .search-dialog')
    $searchDialog.style.animation = 'search_close .5s'
    setTimeout(() => { $searchDialog.style.cssText = "display: none; animation: ''" }, 500)
    btf.fadeOut(document.getElementById('search-mask'), 0.5)
  }

  const searchClickFn = () => {
    const $searchBtn = document.querySelector('#search-button > .search')
    $searchBtn.addEventListener('click', openSearch)
    // 鼠标移上去或手指按下时先开始加载，点开时多半已经好了
    $searchBtn.addEventListener('pointerenter', loadSearch, { once: true })
    $searchBtn.addEventListener('touchstart', loadSearch, { once: true, passive: true })
    document.getElementById('search-mask').addEventListener('click', closeSearch)
    document.querySelector('#algolia-search .search-close-button').addEventListener('click', closeSearch)
  }

  searchClickFn()

  // 触屏没有 hover 预加载，而 iOS 只有在点按的同一个事件里 focus() 才会弹出键盘：
  // 访客第一次滑动或触摸页面时就开始加载搜索，点开时输入框多半已经建好
  if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
    const preload = () => {
      window.removeEventListener('scroll', preload)
      window.removeEventListener('touchstart', preload)
      loadSearch()
    }
    window.addEventListener('scroll', preload, { once: true, passive: true })
    window.addEventListener('touchstart', preload, { once: true, passive: true })
  }

  window.addEventListener('pjax:complete', function () {
    getComputedStyle(document.querySelector('#algolia-search .search-dialog')).display === 'block' && closeSearch()
    searchClickFn()
  })

  function initSearch () {
  const algolia = GLOBAL_CONFIG.algolia

  const search = instantsearch({
    appId: algolia.appId,
    apiKey: algolia.apiKey,
    indexName: algolia.indexName,
    searchParameters: {
      hitsPerPage: algolia.hits.per_page || 10
    },
    searchFunction: function (helper) {
      const searchInput = document.querySelector('#algolia-search-input input')

      if (searchInput.value) {
        helper.search()
      }
    }
  })

  search.addWidget(
    instantsearch.widgets.searchBox({
      container: '#algolia-search-input',
      reset: false,
      magnifier: false,
      placeholder: GLOBAL_CONFIG.algolia.languages.input_placeholder
    })
  )
  search.addWidget(
    instantsearch.widgets.hits({
      container: '#algolia-hits',
      templates: {
        item: function (data) {
          const link = data.permalink ? data.permalink : (GLOBAL_CONFIG.root + data.path)
          return (
            '<a href="' + link + '" class="algolia-hit-item-link">' +
            data._highlightResult.title.value +
            '</a>'
          )
        },
        empty: function (data) {
          return (
            '<div id="algolia-hits-empty">' +
            GLOBAL_CONFIG.algolia.languages.hits_empty.replace(/\$\{query}/, data.query) +
            '</div>'
          )
        }
      },
      cssClasses: {
        item: 'algolia-hit-item'
      }
    })
  )

  search.addWidget(
    instantsearch.widgets.stats({
      container: '#algolia-stats',
      templates: {
        body: function (data) {
          const stats = GLOBAL_CONFIG.algolia.languages.hits_stats
            .replace(/\$\{hits}/, data.nbHits)
            .replace(/\$\{time}/, data.processingTimeMS)
          return (
            '<hr>' +
            stats +
            '<span class="algolia-logo pull-right">' +
            '  <img src="' + GLOBAL_CONFIG.root + 'img/algolia.svg" alt="Algolia" />' +
            '</span>'
          )
        }
      }
    })
  )

  search.addWidget(
    instantsearch.widgets.pagination({
      container: '#algolia-pagination',
      scrollTo: false,
      showFirstLast: false,
      labels: {
        first: '<i class="fas fa-angle-double-left"></i>',
        last: '<i class="fas fa-angle-double-right"></i>',
        previous: '<i class="fas fa-angle-left"></i>',
        next: '<i class="fas fa-angle-right"></i>'
      },
      cssClasses: {
        root: 'pagination',
        item: 'pagination-item',
        link: 'page-number',
        active: 'current',
        disabled: 'disabled-item'
      }
    })
  )
  search.start()

  window.pjax && search.on('render', () => {
    window.pjax.refresh(document.getElementById('algolia-hits'))
  })
  }
})
