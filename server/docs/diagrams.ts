/** The drawings in the docs and on the site, as SVG that follows the page's theme. */
export const DIAGRAMS: Record<string, string> = {
  system: `<svg viewBox="0 0 800 392" role="img" aria-label="Your laptop installs Forktrix on the PC over SSH; afterwards browsers talk to one service on the PC" font-family="Inter, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--ink-3)"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--mark)"/></marker></defs>
<rect x="6" y="74" width="178" height="74" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="95.0" y="107.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your laptop</text>
<text x="95.0" y="126.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">setup wizard</text>
<rect x="6" y="214" width="178" height="74" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="95.0" y="247.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Any browser</text>
<text x="95.0" y="266.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">laptop or phone</text>
<rect x="292" y="12" width="500" height="368" rx="12" fill="none" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="310" y="39" font-size="13.5" font-weight="620" fill="var(--ink-2)" text-anchor="start">Your Linux PC</text>
<rect x="312" y="56" width="460" height="74" rx="8" fill="var(--d-hot)" stroke="var(--mark)" stroke-width="1.25"/>
<text x="542.0" y="89.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">forktrix-cloud-agent</text>
<text x="542.0" y="108.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">one background service, with its own locked-down account</text>
<rect x="312" y="176" width="220" height="68" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="422.0" y="206.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Dashboard</text>
<text x="422.0" y="225.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">port 4780</text>
<rect x="552" y="176" width="220" height="68" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="662.0" y="206.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">App gateway</text>
<text x="662.0" y="225.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">port 4781</text>
<rect x="312" y="292" width="140" height="68" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="382.0" y="322.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Drive</text>
<text x="382.0" y="341.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">your files</text>
<rect x="472" y="292" width="140" height="68" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="542.0" y="322.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your apps</text>
<text x="542.0" y="341.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">4800–4899</text>
<rect x="632" y="292" width="140" height="68" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="702.0" y="322.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">n8n</text>
<text x="702.0" y="341.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">runs as you</text>
<path d="M184 111C230 111 250 93 308 93" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<text x="240" y="80" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">SSH, to install</text>
<path d="M184 251C240 251 250 211 308 211" fill="none" stroke="var(--mark)" stroke-width="1.6" marker-end="url(#ah)"/>
<text x="236" y="266" font-size="12.8" font-weight="500" fill="var(--brand)" text-anchor="middle">every day</text>
<path d="M422 130V172" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M662 130V172" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M382 244V288" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M500 244V288" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M702 244V288" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
</svg>`.replaceAll("\n", ""),
  deploy: `<svg viewBox="0 0 800 330" role="img" aria-label="The new version starts in the spare slot, is checked, and only then receives visitors" font-family="Inter, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--ink-3)"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--mark)"/></marker></defs>
<rect x="6" y="126" width="130" height="70" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="71.0" y="166.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Visitors</text>
<rect x="204" y="126" width="160" height="70" rx="8" fill="var(--d-hot)" stroke="var(--mark)" stroke-width="1.25"/>
<text x="284.0" y="157.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Public port</text>
<text x="284.0" y="176.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">4800–4899</text>
<rect x="470" y="40" width="324" height="84" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="632.0" y="78.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Slot A: the version that is live</text>
<text x="632.0" y="97.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">keeps answering during the whole deploy</text>
<rect x="470" y="206" width="324" height="84" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25" stroke-dasharray="5 4"/>
<text x="632.0" y="244.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Slot B: the new version</text>
<text x="632.0" y="263.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">starts here, gets no visitors yet</text>
<path d="M136 161H200" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M364 150C420 146 412 82 466 82" fill="none" stroke="var(--mark)" stroke-width="1.6" marker-end="url(#ah)"/>
<text x="414" y="92" font-size="12.8" font-weight="500" fill="var(--brand)" text-anchor="middle">now</text>
<path d="M364 174C420 178 412 248 466 248" fill="none" stroke="var(--ink-3)" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#a)"/>
<text x="356" y="262" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">after the check passes</text>
<text x="632" y="312" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">If the check fails, slot B is stopped and slot A stays live.</text>
</svg>`.replaceAll("\n", ""),
  tunnel: `<svg viewBox="0 0 800 300" role="img" aria-label="Visitors reach Cloudflare over HTTPS; Cloudflare passes them down a connection the PC opened" font-family="Inter, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--ink-3)"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--mark)"/></marker></defs>
<rect x="6" y="98" width="130" height="72" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="71.0" y="130.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">A visitor</text>
<text x="71.0" y="149.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">anywhere</text>
<rect x="226" y="98" width="160" height="72" rx="8" fill="var(--d-hot)" stroke="var(--mark)" stroke-width="1.25"/>
<text x="306.0" y="130.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Cloudflare</text>
<text x="306.0" y="149.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">DNS and HTTPS</text>
<rect x="500" y="12" width="294" height="276" rx="12" fill="none" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="518" y="39" font-size="13.5" font-weight="620" fill="var(--ink-2)" text-anchor="start">Your Linux PC</text>
<rect x="520" y="98" width="118" height="72" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="579.0" y="139.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">cloudflared</text>
<rect x="676" y="56" width="100" height="60" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="726.0" y="82.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">shop-api</text>
<text x="726.0" y="101.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">:4802</text>
<rect x="676" y="144" width="100" height="60" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="726.0" y="170.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">portfolio</text>
<text x="726.0" y="189.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">:4800</text>
<rect x="520" y="222" width="256" height="48" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25" stroke-dasharray="5 4"/>
<text x="648.0" y="251.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Dashboard: not reachable</text>
<path d="M136 134H222" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<text x="180" y="124" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">https</text>
<path d="M516 134H390" fill="none" stroke="var(--mark)" stroke-width="1.6" marker-end="url(#ah)"/>
<text x="443" y="122" font-size="12.8" font-weight="500" fill="var(--brand)" text-anchor="middle">PC connects out</text>
<path d="M638 124C656 118 654 90 672 88" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M638 144C656 150 654 172 672 174" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<text x="306" y="200" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">api.example.com</text>
<text x="306" y="219" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">example.com</text>
</svg>`.replaceAll("\n", ""),
  tailnet: `<svg viewBox="0 0 800 250" role="img" aria-label="Your phone, laptop and PC share a private Tailscale network; other people cannot reach it" font-family="Inter, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--ink-3)"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--mark)"/></marker></defs>
<rect x="6" y="12" width="560" height="226" rx="12" fill="none" stroke="var(--mark)" stroke-width="1.4" stroke-dasharray="6 5"/>
<text x="24" y="39" font-size="13.5" font-weight="620" fill="var(--brand)" text-anchor="start">Your private Tailscale network</text>
<rect x="28" y="60" width="150" height="66" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="103.0" y="89.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your laptop</text>
<text x="103.0" y="108.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">at home or away</text>
<rect x="28" y="152" width="150" height="66" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="103.0" y="181.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your phone</text>
<text x="103.0" y="200.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">on mobile data</text>
<rect x="356" y="100" width="188" height="78" rx="8" fill="var(--d-hot)" stroke="var(--mark)" stroke-width="1.25"/>
<text x="450.0" y="126.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your Linux PC</text>
<text x="450.0" y="145.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">100.x.y.z</text>
<text x="450.0" y="163.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">same address everywhere</text>
<rect x="660" y="106" width="134" height="66" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="727.0" y="144.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Everyone else</text>
<path d="M178 93C250 93 270 124 352 126" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M178 185C250 185 270 154 352 152" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M656 139H596" stroke="var(--ink-3)" stroke-width="1.6"/>
<path d="m584 131 16 16m0-16-16 16" stroke="var(--stop-line)" stroke-width="2.2" stroke-linecap="round"/>
</svg>`.replaceAll("\n", ""),
  gateway: `<svg viewBox="0 0 800 236" role="img" aria-label="The gateway checks your Forktrix sign-in before anything reaches n8n" font-family="Inter, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--ink-3)"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 9 5 1 9z" fill="var(--mark)"/></marker></defs>
<rect x="6" y="82" width="150" height="72" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="81.0" y="123.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Your browser</text>
<rect x="258" y="20" width="190" height="72" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="353.0" y="52.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">Dashboard</text>
<text x="353.0" y="71.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">port 4780</text>
<rect x="258" y="144" width="190" height="72" rx="8" fill="var(--d-hot)" stroke="var(--mark)" stroke-width="1.25"/>
<text x="353.0" y="176.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">App gateway</text>
<text x="353.0" y="195.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle" font-family="Geist Mono, monospace">port 4781</text>
<rect x="604" y="144" width="190" height="72" rx="8" fill="var(--d-box)" stroke="var(--line-2)" stroke-width="1.25"/>
<text x="699.0" y="176.0" font-size="14.5" font-weight="620" fill="var(--ink)" text-anchor="middle">n8n</text>
<text x="699.0" y="195.0" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">this PC only</text>
<path d="M156 108C204 108 206 56 254 56" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M156 128C204 128 206 180 254 180" fill="none" stroke="var(--ink-3)" stroke-width="1.6" marker-end="url(#a)"/>
<path d="M448 180H600" fill="none" stroke="var(--mark)" stroke-width="1.6" marker-end="url(#ah)"/>
<text x="524" y="169" font-size="12.8" font-weight="500" fill="var(--brand)" text-anchor="middle">signed in?</text>
<text x="524" y="200" font-size="12.8" font-weight="400" fill="var(--ink-2)" text-anchor="middle">cookie removed</text>
</svg>`.replaceAll("\n", ""),
};
