import {defineConfig} from "vocs/config";

// EthicalAds (https://www.ethicalads.io): privacy-friendly, cookieless docs ads.
// Vocs has no ad slot, so after hydration we inject a placement and keep it
// positioned per page: an image ad in the right column - inside the "On this
// page" outline (nav[data-v-outline-nav], Vocs' own stable hook) when present,
// else fixed in the empty right gutter on nav-less pages - whenever that gutter
// exists (wide viewports), and a text ad at the bottom of the article otherwise
// (narrow viewports). It shows on every content page but never the root/landing
// page. A debounced observer re-places it after client-side navigation; a resize
// handler moves it across the breakpoint; dark mode is matched from the rendered
// background. It is only ever inserted into DOM React has already hydrated, and
// everything is guarded so it can never throw during hydration (docs e2e).
const ethicalAdsBootstrap = `
window.addEventListener("load", function () {
  if (!window.ethicalads || !window.ethicalads.wait) return;
  var AD_ID = "ea-ad";
  var t;
  var waits = 0;
  function schedule() {
    clearTimeout(t);
    t = setTimeout(placeAd, 250);
  }

  // React hydrates the whole document, and a node added to a container it has
  // not hydrated yet is a hydration mismatch. The lazily imported client chunks
  // can arrive well after "load", so hydration can outlast any fixed delay
  // (#1626). React marks every node it has claimed with an own __reactFiber$
  // key, so wait for that on the container. If React ever renames it the ad
  // stops showing; the page never breaks.
  function isHydrated(el) {
    return Object.keys(el).some(function (k) {
      return k.indexOf("__reactFiber$") === 0;
    });
  }

  function isDark() {
    try {
      var bg = getComputedStyle(document.body).backgroundColor.match(/\\d+/g);
      return !!bg && (0.2126 * +bg[0] + 0.7152 * +bg[1] + 0.0722 * +bg[2]) / 255 < 0.5;
    } catch (e) {
      return false;
    }
  }
  function syncTheme() {
    var ad = document.getElementById(AD_ID);
    if (ad) ad.classList.toggle("dark", isDark());
  }

  // The root/landing page never shows an ad.
  function isLanding() {
    var p = location.pathname;
    return p === "/" || p === "" || p === "/index.html";
  }

  // Width of the empty right gutter (where the ToC sits) beside the article.
  function gutterWidth(article) {
    return window.innerWidth - article.getBoundingClientRect().right;
  }

  // Decide the ad's slot and format:
  // - "outline": image ad inside the visible ToC column.
  // - "gutter":  image ad fixed in the empty right gutter (nav-less wide pages).
  // - "bottom":  text ad at the end of the article (narrow, no gutter).
  // null = no ad (the landing page, or no article).
  function placement() {
    if (isLanding()) return null;
    var outline = document.querySelector('nav[data-v-outline-nav="true"]');
    if (outline && outline.getClientRects().length) return {mode: "outline", el: outline, type: "image"};
    var article = document.querySelector("#vocs-content article");
    if (!article) return null;
    if (gutterWidth(article) >= 200) return {mode: "gutter", type: "image"};
    return {mode: "bottom", el: article, before: article.querySelector("[data-v-content-footer]"), type: "text"};
  }

  // Pin the ad in the right gutter, aligned with where the ToC would be.
  function pinToGutter(ad) {
    var article = document.querySelector("#vocs-content article");
    if (!article) return;
    ad.style.position = "fixed";
    ad.style.top = "96px";
    ad.style.right = "16px";
    ad.style.zIndex = "10";
    ad.style.width = Math.min(280, Math.max(180, gutterWidth(article) - 32)) + "px";
  }

  function placeAd() {
    try {
      var p = placement();
      var ad = document.getElementById(AD_ID);
      if (!p) {
        if (ad) ad.remove();
        return;
      }
      var host = p.el || document.querySelector("#vocs-content article");
      if (!host || !isHydrated(host)) {
        // About 10s of retries; a later DOM change reschedules anyway.
        if (waits++ < 40) schedule();
        return;
      }
      waits = 0;
      // Same slot + format: keep it (un-hide after a nav, resync gutter width).
      if (ad && ad.getAttribute("data-mode") === p.mode && ad.getAttribute("data-ea-type") === p.type) {
        ad.style.display = "";
        if (p.mode === "gutter") pinToGutter(ad);
        return;
      }
      if (ad) ad.remove(); // slot or format changed: rebuild
      ad = document.createElement("div");
      ad.id = AD_ID;
      ad.setAttribute("data-mode", p.mode);
      ad.setAttribute("data-ea-publisher", "react-dropzonejsorg");
      ad.setAttribute("data-ea-type", p.type);
      ad.setAttribute("data-ea-manual", "true");
      if (p.mode === "outline") {
        p.el.appendChild(ad);
      } else if (p.mode === "gutter") {
        pinToGutter(ad);
        document.body.appendChild(ad);
      } else if (p.before) {
        p.el.insertBefore(ad, p.before);
      } else {
        p.el.appendChild(ad);
      }
      syncTheme();
      window.ethicalads.load();
    } catch (e) {}
  }

  window.ethicalads.wait
    .then(function () {
      // Defer the first placement through the debounce so it lands once the
      // DOM settles; placeAd itself waits for hydration.
      schedule();
      // Hide the ad the instant a client-side navigation begins, so the old
      // placement never lingers over the new page's layout (the ToC, or the
      // landing page) during the debounce; the re-place then moves, re-shows,
      // or removes it for the new page.
      function onNav() {
        var ad = document.getElementById(AD_ID);
        if (ad) ad.style.display = "none";
        schedule();
      }
      try {
        // Re-place when the layout changes; the history hooks catch SPA navs up
        // front so the stale ad is hidden before the new page paints.
        new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
        addEventListener("resize", schedule);
        ["pushState", "replaceState"].forEach(function (m) {
          var orig = history[m];
          history[m] = function () {
            var r = orig.apply(this, arguments);
            onNav();
            return r;
          };
        });
        addEventListener("popstate", onNav);
        // Keep the ad theme in sync with the docs theme.
        new MutationObserver(syncTheme).observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class", "style", "data-theme"]
        });
        matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTheme);
      } catch (e) {}
    })
    .catch(function () {});
});
`;

export default defineConfig({
  srcDir: "docs",
  // Keep the docs site output separate from the library build (dist/).
  outDir: "site",
  // Emit static HTML (for GitHub Pages / any static host), like the old docs site.
  renderStrategy: "static",
  title: "react-dropzone",
  description: "Simple HTML5 drag 'n' drop zone with React.js",
  // Favicon + header logo (assets live in /public, served at the site root).
  iconUrl: "/favicon.svg",
  logoUrl: {light: "/dropzone-lockup.svg", dark: "/dropzone-lockup-dark.svg"},
  // Global CSS tweaks injected into every page:
  // 1. The copy button is absolutely positioned inside the horizontally-scrolling <pre>,
  //    so it rides the scroll; anchor it to the non-scrolling code-block wrapper instead.
  // 2. Hide the floating "Ask AI" widget (showAskAi is frontmatter-only, so this disables it globally).
  // 3. Replace Vocs' Geist web font (shipped with font-display: swap) with a system
  //    stack so no font loads late and reflows the page (FOUT/CLS). Vocs exposes no
  //    font config, so we override its two font-family variables; Geist then goes
  //    unused and is never fetched.
  head: {
    style: [
      {
        innerHTML:
          "[data-v-code-container]{position:relative}[data-v-code-container]>pre.shiki{position:static}[data-v-ask-ai-container]{display:none}"
      },
      {
        innerHTML:
          ':root{--vocs-font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif!important;--vocs-font-family-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace!important}'
      }
    ],
    script: [
      {src: "https://media.ethicalads.io/media/client/ethicalads.min.js", async: true},
      {innerHTML: ethicalAdsBootstrap}
    ]
  },
  socials: [{icon: "github", link: "https://github.com/react-dropzone/react-dropzone"}],
  topNav: [
    {text: "Guide", link: "/guide/getting-started"},
    {text: "Examples", link: "/examples/basic"}
  ],
  sidebar: [
    {
      text: "Guide",
      collapsed: false,
      items: [
        {text: "Getting Started", link: "/guide/getting-started"},
        {text: "Using with Tauri", link: "/guide/tauri"}
      ]
    },
    {
      text: "Examples",
      collapsed: false,
      items: [
        {text: "Basic", link: "/examples/basic"},
        {text: "Event propagation", link: "/examples/events"},
        {text: "Forms", link: "/examples/forms"},
        {text: "Styling", link: "/examples/styling"},
        {text: "Drag overlay", link: "/examples/drag-overlay"},
        {text: "Accepting file types", link: "/examples/accept"},
        {text: "Max files", link: "/examples/max-files"},
        {text: "Custom validation", link: "/examples/validator"},
        {text: "Opening file dialog", link: "/examples/file-dialog"},
        {text: "Selecting a directory", link: "/examples/directory"},
        {text: "Previews", link: "/examples/previews"},
        {text: "Class components", link: "/examples/class-component"},
        {text: "No JSX", link: "/examples/no-jsx"},
        {text: "Plugins", link: "/examples/plugins"},
        {text: "Pintura", link: "/examples/pintura"}
      ]
    }
  ]
});
