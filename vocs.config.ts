import {defineConfig} from "vocs/config";

// EthicalAds (https://www.ethicalads.io): privacy-friendly, cookieless docs ads.
// Vocs has no ad slot, so after hydration we inject an image placement and keep
// it positioned: in the right "On this page" column (nav[data-v-outline-nav],
// Vocs' own stable hook) while that column is visible (wide viewports), and at
// the bottom of the article otherwise (narrow viewports). It shows only on
// content pages with an outline, never the landing page. A debounced observer
// re-places it after client-side navigation; a resize handler moves it across
// the ~1376px breakpoint; dark mode is matched from the rendered background.
// All guarded so it can never throw during hydration (the docs e2e guard).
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

  // Where the ad should live right now: the outline column when it is visible
  // (wide), else the bottom of the article (narrow). null on pages without an
  // outline (the landing page), so no ad is shown there.
  function target() {
    var outline = document.querySelector('nav[data-v-outline-nav="true"]');
    if (!outline) return null;
    if (outline.getClientRects().length) return outline;
    return document.querySelector("#vocs-content article");
  }

  function placeAd() {
    try {
      var where = target();
      var ad = document.getElementById(AD_ID);
      if (!where) {
        if (ad) ad.remove(); // e.g. navigated to the landing page
        return;
      }
      if (ad && ad.parentElement === where) return; // already in the right spot
      if (ad) {
        where.appendChild(ad); // viewport changed: move the already-loaded ad
        syncTheme();
        return;
      }
      ad = document.createElement("div");
      ad.id = AD_ID;
      ad.setAttribute("data-ea-publisher", "react-dropzonejsorg");
      ad.setAttribute("data-ea-type", "image");
      ad.setAttribute("data-ea-manual", "true");
      where.appendChild(ad);
      syncTheme();
      window.ethicalads.load();
    } catch (e) {}
  }

  window.ethicalads.wait
    .then(function () {
      placeAd();
      var t;
      function schedule() {
        clearTimeout(t);
        t = setTimeout(placeAd, 200);
      }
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
