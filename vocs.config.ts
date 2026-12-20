import {defineConfig} from "vocs/config";

// EthicalAds (https://www.ethicalads.io): privacy-friendly, cookieless docs ads.
// Vocs has no ad slot, so after hydration we inject a placement and keep it
// positioned per page: an image ad in the right "On this page" column
// (nav[data-v-outline-nav], Vocs' own stable hook) while that column is visible
// (wide viewports), otherwise a text ad at the bottom of the article, just
// before the content footer (nav-less pages and narrow viewports). It shows on
// every content page but never the root/landing page. A debounced observer
// re-places it after client-side navigation; a resize handler moves it across
// the ~1376px breakpoint; dark mode is matched from the rendered background. All
// guarded so it can never throw during hydration (the docs e2e guard).
const ethicalAdsBootstrap = `
window.addEventListener("load", function () {
  if (!window.ethicalads || !window.ethicalads.wait) return;
  var AD_ID = "ea-ad";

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

  // Where the ad should live and in what format: an image ad in the outline
  // column when it is visible (wide), else a text ad at the bottom of the
  // article, just before the content footer. null means "no ad here" (landing).
  function placement() {
    if (isLanding()) return null;
    var outline = document.querySelector('nav[data-v-outline-nav="true"]');
    if (outline && outline.getClientRects().length) return {el: outline, before: null, type: "image"};
    var article = document.querySelector("#vocs-content article");
    if (!article) return null;
    return {el: article, before: article.querySelector("[data-v-content-footer]"), type: "text"};
  }

  function placeAd() {
    try {
      var p = placement();
      var ad = document.getElementById(AD_ID);
      if (!p) {
        if (ad) ad.remove();
        return;
      }
      // Already in the right container with the right format: leave it.
      if (ad && ad.parentElement === p.el && ad.getAttribute("data-ea-type") === p.type) return;
      if (ad) ad.remove(); // container or format changed: rebuild
      ad = document.createElement("div");
      ad.id = AD_ID;
      ad.setAttribute("data-ea-publisher", "react-dropzonejsorg");
      ad.setAttribute("data-ea-type", p.type);
      ad.setAttribute("data-ea-manual", "true");
      if (p.before) p.el.insertBefore(ad, p.before);
      else p.el.appendChild(ad);
      syncTheme();
      window.ethicalads.load();
    } catch (e) {}
  }

  window.ethicalads.wait
    .then(function () {
      var t;
      function schedule() {
        clearTimeout(t);
        t = setTimeout(placeAd, 250);
      }
      // Defer the first placement through the debounce too: while the page
      // hydrates the DOM keeps mutating, which keeps rescheduling, so placeAd
      // only runs once it settles - i.e. after hydration. Injecting a node into
      // a React-managed container mid-hydration throws a hydration mismatch.
      schedule();
      try {
        // Re-place after client-side navigation / when the layout changes.
        new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
        addEventListener("resize", schedule);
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
  head: {
    style: [
      {
        innerHTML:
          "[data-v-code-container]{position:relative}[data-v-code-container]>pre.shiki{position:static}[data-v-ask-ai-container]{display:none}"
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
