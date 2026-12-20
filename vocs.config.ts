import {defineConfig} from "vocs/config";

// EthicalAds (https://www.ethicalads.io): privacy-friendly, cookieless docs ads.
// Vocs exposes no outline/sidebar slot, so we load the client and inject a
// floating "stickybox" placement into <body> after hydration (on window load),
// outside #vocs-content so it survives client-side navigation. Guarded end to
// end so a failure can never throw during hydration (the docs e2e guard).
const ethicalAdsBootstrap = `
window.addEventListener("load", function () {
  if (!window.ethicalads || !window.ethicalads.wait) return;
  window.ethicalads.wait
    .then(function () {
      if (document.getElementById("ea-stickybox")) return;
      var ad = document.createElement("div");
      ad.id = "ea-stickybox";
      ad.setAttribute("data-ea-publisher", "react-dropzonejsorg");
      ad.setAttribute("data-ea-type", "image");
      ad.setAttribute("data-ea-style", "stickybox");
      ad.setAttribute("data-ea-manual", "true");

      // Match the ad theme to the docs theme. Detect from the rendered
      // background luminance so it tracks dark mode however Vocs applies it
      // (class, color-scheme, or system), and keep it in sync on toggle.
      function syncTheme() {
        try {
          var bg = getComputedStyle(document.body).backgroundColor.match(/\\d+/g);
          var dark = bg && (0.2126 * +bg[0] + 0.7152 * +bg[1] + 0.0722 * +bg[2]) / 255 < 0.5;
          ad.classList.toggle("dark", !!dark);
        } catch (e) {}
      }
      syncTheme();
      try {
        new MutationObserver(syncTheme).observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class", "style", "data-theme"]
        });
        window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTheme);
      } catch (e) {}

      document.body.appendChild(ad);
      window.ethicalads.load();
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
