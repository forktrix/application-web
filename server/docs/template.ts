/** The page around every article. {{NAMES}} are filled in by build.ts. */
export const TEMPLATE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITLE}}</title>
<meta name="description" content="{{DESC}}">
<link rel="icon" href="assets/logo.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/docs.css">
<script>try{var t=localStorage.getItem("docs-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body class="{{CLASS}}">
<a class="skip" href="#content">Skip to content</a>
<header class="top">
  <button type="button" class="menu" aria-label="Open navigation" aria-expanded="false"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  <a class="brand" href="/"><img src="assets/logo.svg" width="30" height="24" alt=""><span>Forktrix</span></a><a class="brand docs" href="index.html">Docs</a>
  <button type="button" class="search-open"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m13.2 13.2 3.6 3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Search</span><kbd>/</kbd></button>
  <a class="top-link" href="commands.html">Commands</a>
  <a class="top-link" href="troubleshooting.html">Troubleshooting</a>
  <a class="top-link" href="changelog.html">What's new</a>
  <a class="top-link" href="https://github.com/forktrix">GitHub</a>
  <button type="button" class="theme" aria-label="Switch between light and dark"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg></button>
</header>
<div class="shell">
  <nav class="side" aria-label="Documentation">{{NAV}}</nav>
  <main id="content">
    <article>{{HEADER}}{{BODY}}</article>
    <nav class="prevnext" aria-label="Previous and next page">{{PREVNEXT}}</nav>
    <footer>Forktrix Cloud 0.1.0-dev. Screenshots were taken on a Fedora test machine with sample data.</footer>
  </main>
  {{TOC}}
</div>
<dialog class="search" aria-label="Search the documentation"><input type="search" placeholder="Search commands, pages and error messages" autocomplete="off" spellcheck="false" aria-label="Search"><ul></ul></dialog>
<dialog class="lightbox" aria-label="Screenshot"><button type="button" aria-label="Close"></button></dialog>
<script src="search.js" defer></script>
<script src="assets/docs.js" defer></script>
</body>
</html>
`;
