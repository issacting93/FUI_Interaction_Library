/* Generated from Zac's Relic Telemetry Reticle HUD SVG. Gold and cyan are mapped to --fui-ink / --fui-signal. */
export const RELIC_SVG = `<defs>
 <radialGradient id="fui-rl-fade" cx="350" cy="350" r="348" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset=".94" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <mask id="fui-rl-mask"><rect width="700" height="700" fill="url(#fui-rl-fade)"/></mask>
 <radialGradient id="fui-rl-lobe1" cx="0" cy="0" r="99.673" gradientTransform="matrix(1 0 0 2.809 157.807 297.007)" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--fui-signal);stop-opacity:.02"/><stop offset=".65" style="stop-color:var(--fui-signal);stop-opacity:.07"/><stop offset=".88" style="stop-color:var(--fui-ink);stop-opacity:.14"/><stop offset="1" style="stop-color:var(--fui-ink);stop-opacity:0"/></radialGradient>
 <radialGradient id="fui-rl-lobe2" cx="0" cy="0" r="99.673" gradientTransform="matrix(1 0 0 2.809 473.807 297.007)" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--fui-signal);stop-opacity:.02"/><stop offset=".65" style="stop-color:var(--fui-signal);stop-opacity:.07"/><stop offset=".88" style="stop-color:var(--fui-ink);stop-opacity:.14"/><stop offset="1" style="stop-color:var(--fui-ink);stop-opacity:0"/></radialGradient>
 <linearGradient id="fui-rl-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--fui-dim)"/><stop offset=".45" style="stop-color:var(--fui-ink)"/><stop offset="1" style="stop-color:var(--fui-ink)"/></linearGradient>
 <filter id="fui-rl-bloom" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="2.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 
</defs>
<g mask="url(#fui-rl-mask)">
 <g id="fui-rl-scrolls" class="g-rel">
  <circle cx="350" cy="350" r="298" class="rs" stroke-width="0.9" stroke-dasharray="18 10 3 10" opacity="0.52"/>
  <path class="rs" stroke-width="2.4" opacity="0.82" d="M122 184 C74 236 52 292 52 350 C52 408 74 464 122 516 M122 184 C138 168 156 178 148 196 C141 212 122 212 114 201 M122 516 C138 532 156 522 148 504 C141 488 122 488 114 499"/>
  <path class="rs" stroke-width="2.4" opacity="0.82" d="M578 184 C626 236 648 292 648 350 C648 408 626 464 578 516 M578 184 C562 168 544 178 552 196 C559 212 578 212 586 201 M578 516 C562 532 544 522 552 504 C559 488 578 488 586 499"/>
  <path class="rs" stroke-width="1.5" opacity="0.78" d="M322 64 C336 48 364 48 378 64 M350 40 L356 52 L350 62 L344 52 Z M322 636 C336 652 364 652 378 636 M350 660 L356 648 L350 638 L344 648 Z"/>
  
 </g>
 <g transform="translate(34.1925, 52.9925)">
            <g id="fui-rl-lobes" class="g-rel" style="transform-origin: 315.807px 297.007px;">
              <path d="M99.807 157.007 C44.243 242.071 44.243 351.944 99.807 437.007 L157.807 399.007 C117.706 336.919 117.706 257.095 157.807 195.007 Z" fill="url(#fui-rl-lobe1)" opacity="0.88"/>
              <path d="M531.807 157.007 C587.372 242.071 587.372 351.944 531.807 437.007 L473.807 399.007 C513.909 336.919 513.909 257.095 473.807 195.007 Z" fill="url(#fui-rl-lobe2)" opacity="0.88"/>
            </g>

            <!-- Outer Chamfered Frame, Wings & Thick Corner Bars -->
            <g id="fui-rl-frame" class="g-rel" style="color: color-mix(in srgb,var(--fui-ink) 62%,transparent); transform-origin: 315.807px 297.007px;">
              <path class="orig-stroke" d="M35.807 152.007 C-11.336 242.926 -11.336 351.088 35.807 442.007 M595.807 152.007 C642.951 242.926 642.951 351.088 595.807 442.007" stroke-width="0.9" opacity="0.5"/>
              <path class="orig-stroke" d="M53.807 161.007 C39.762 188.006 29.98 217.016 24.807 247.007 M24.807 347.007 C29.98 376.998 39.762 406.008 53.807 433.007 M577.807 161.007 C591.852 188.006 601.635 217.016 606.807 247.007 M606.807 347.007 C601.635 376.998 591.852 406.008 577.807 433.007" stroke-width="2" opacity="0.9"/>
              <path class="orig-stroke" d="M73.807 149.007 C18.325 239.874 18.325 354.14 73.807 445.007 M557.807 149.007 C613.29 239.874 613.29 354.14 557.807 445.007" stroke-width="0.6" opacity="0.4"/>
              <path class="orig-stroke" d="M203.807 23.007 C275.591 -6.336 356.024 -6.336 427.807 23.007 M203.807 571.007 C275.591 600.35 356.024 600.35 427.807 571.007" stroke-width="2" opacity="0.9"/>
              <path class="orig-stroke" d="M203.807 23.007 L203.807 43.007 L183.807 63.007 L79.807 63.007 M427.807 23.007 L427.807 43.007 L447.807 63.007 L551.807 63.007 M203.807 571.007 L203.807 551.007 L183.807 531.007 L79.807 531.007 M427.807 571.007 L427.807 551.007 L447.807 531.007 L551.807 531.007" stroke-width="0.8" opacity="0.65"/>
              <path class="orig-stroke" d="M79.807 63.007 L59.807 83.007 L1.807 83.007 M551.807 63.007 L571.807 83.007 L629.807 83.007 M79.807 531.007 L59.807 511.007 L1.807 511.007 M551.807 531.007 L571.807 511.007 L629.807 511.007" stroke-width="0.8" opacity="0.5"/>
              <path class="orig-stroke" d="M1.807 83.007 L65.807 83.007 M565.807 83.007 L629.807 83.007 M1.807 511.007 L65.807 511.007 M565.807 511.007 L629.807 511.007" stroke-width="2"/>
              <path class="orig-stroke" d="M120.807 89.007 L225.807 89.007 L240.807 104.007 L273.807 104.007 L293.807 124.007 M510.807 89.007 L405.807 89.007 L390.807 104.007 L357.807 104.007 L337.807 124.007 M120.807 505.007 L225.807 505.007 L240.807 490.007 L273.807 490.007 L293.807 470.007 M510.807 505.007 L405.807 505.007 L390.807 490.007 L357.807 490.007 L337.807 470.007" stroke-width="0.9" opacity="0.7"/>
              <path class="orig-stroke" d="M175.807 77.007 L240.807 77.007 L255.807 92.007 M455.807 77.007 L390.807 77.007 L375.807 92.007 M175.807 517.007 L240.807 517.007 L255.807 502.007 M455.807 517.007 L390.807 517.007 L375.807 502.007" stroke-width="0.6" opacity="0.45"/>
              <path class="orig-stroke" d="M215.807 547.007 C279.976 572.815 351.638 572.815 415.807 547.007" opacity="0.6"/>
            </g>

            <!-- Reticle, All 44 Radial Ticks, Crosshairs, 6 Segmented Arcs & Badge Pairs -->
            <g id="fui-rl-reticle" class="g-rel" style="color: color-mix(in srgb,var(--fui-ink) 82%,transparent); transform-origin: 315.807px 297.007px;">
              <!-- Top diamond + dual struts -->
              <path class="orig-fill" style="color: var(--fui-ink);" d="M315.807 99.058 L320.757 104.007 L315.807 108.957 L310.858 104.007 Z"/>
              <path class="orig-stroke" d="M305.807 104.007 V134.007 M325.807 104.007 V134.007" stroke-width="1.2"/>

              <!-- Diagonal lead lines & thick corner bars -->
              <path class="orig-stroke" d="M95.807 87.007 L200.807 182.007 M535.807 87.007 L430.807 182.007 M95.807 507.007 L200.807 412.007 M535.807 507.007 L430.807 412.007" stroke-width="1.2" opacity="0.8"/>
              <path class="orig-stroke" d="M107.807 85.007 L211.807 179.007 M523.807 85.007 L419.807 179.007 M107.807 509.007 L211.807 415.007 M523.807 509.007 L419.807 415.007" stroke-width="0.7" opacity="0.5"/>
              <path class="orig-stroke" style="color: var(--fui-ink);" d="M167.807 153.007 L193.807 177.007 M463.807 153.007 L437.807 177.007 M167.807 441.007 L193.807 417.007 M463.807 441.007 L437.807 417.007" stroke-width="3.2"/>

              <!-- All 44 Radial Tick Marks -->
              <g class="orig-cap micro-detail">
                <path d="M111.807 154.007 L105.807 150.007 M90.807 188.007 L84.807 185.007 M75.807 226.007 L69.807 224.007 M66.807 266.007 L60.807 265.007 M66.807 328.007 L60.807 329.007 M75.807 368.007 L69.807 370.007 M90.807 406.007 L84.807 409.007 M111.807 440.007 L105.807 444.007 M519.807 154.007 L525.807 150.007 M540.807 188.007 L546.807 185.007 M555.807 226.007 L561.807 224.007 M564.807 266.007 L570.807 265.007 M564.807 328.007 L570.807 329.007 M555.807 368.007 L561.807 370.007 M540.807 406.007 L546.807 409.007 M519.807 440.007 L525.807 444.007" stroke-width="1"/>
                <path d="M104.807 165.007 L99.807 162.007 M97.807 176.007 L92.807 173.007 M85.807 200.007 L80.807 198.007 M79.807 213.007 L74.807 211.007 M71.807 239.007 L66.807 238.007 M68.807 252.007 L63.807 251.007 M65.807 280.007 H60.807 M65.807 314.007 H60.807 M68.807 342.007 L63.807 343.007 M71.807 355.007 L66.807 356.007 M79.807 381.007 L74.807 383.007 M85.807 394.007 L80.807 396.007 M97.807 418.007 L92.807 421.007 M104.807 429.007 L99.807 432.007 M526.807 165.007 L531.807 162.007 M533.807 176.007 L538.807 173.007 M545.807 200.007 L550.807 198.007 M551.807 213.007 L556.807 211.007 M559.807 239.007 L564.807 238.007 M562.807 252.007 L567.807 251.007 M565.807 280.007 H570.807 M565.807 314.007 H570.807 M562.807 342.007 L567.807 343.007 M559.807 355.007 L564.807 356.007 M551.807 381.007 L556.807 383.007 M545.807 394.007 L550.807 396.007 M533.807 418.007 L538.807 421.007 M526.807 429.007 L531.807 432.007" stroke-width="0.7" opacity="0.7"/>
              </g>

              <!-- Concentric Reticle Rings -->
              <circle class="orig-stroke" cx="315.807" cy="297.007" r="168" opacity="0.72"/>
              <path class="orig-stroke" style="color: var(--fui-signal);" d="M233.807 150.007 C284.761 121.512 346.854 121.512 397.807 150.007 M233.807 444.007 C284.761 472.502 346.854 472.502 397.807 444.007" stroke-width="2.4" opacity="0.95"/>
              <circle id="fui-rl-dash-inner" class="orig-stroke" cx="315.807" cy="297.007" r="160" stroke-width="0.85" stroke-dasharray="2 8" opacity="0.75"/>
              <circle id="fui-rl-dash-outer" class="orig-stroke" cx="315.807" cy="297.007" r="180" stroke-width="0.6" stroke-dasharray="14 22" opacity="0.48"/>

              <!-- Vertical & Horizontal Crosshairs + End Dots + 3-bar Clusters -->
              <path class="orig-stroke" d="M315.807 167.007 V231.007 M315.807 363.007 V427.007" stroke-width="2.2"/>
              <circle class="orig-fill" style="color: var(--fui-signal);" cx="315.807" cy="157.007" r="2.2"/>
              <circle class="orig-fill" style="color: var(--fui-signal);" cx="315.807" cy="442.26" r="2.2"/>
              <path class="orig-stroke micro-detail" d="M309.807 207.007 V215.007 M321.807 207.007 V215.007 M309.807 379.007 V387.007 M321.807 379.007 V387.007" stroke-width="0.8" opacity="0.6"/>

              <path class="orig-stroke" d="M165.807 297.007 H203.807 M427.807 297.007 H465.807" stroke-width="1.4"/>
              <path class="orig-fill micro-detail" style="color: var(--fui-signal);" d="M195.807 294.507 h2 v5 h-2 Z M190.807 294.507 h2 v5 h-2 Z M185.807 294.507 h2 v5 h-2 Z M433.807 294.507 h2 v5 h-2 Z M438.807 294.507 h2 v5 h-2 Z M443.807 294.507 h2 v5 h-2 Z"/>

              <!-- Inner Chamfered L-Brackets -->
              <path class="orig-stroke" d="M239.807 245.007 H253.807 L263.807 235.007 M391.807 245.007 H377.807 L367.807 235.007 M239.807 349.007 H253.807 L263.807 359.007 M391.807 349.007 H377.807 L367.807 359.007" stroke-width="1.2" opacity="0.85"/>
              <path class="orig-stroke micro-detail" d="M130.807 165.007 H125.807 V170.007 M500.807 165.007 H505.807 V170.007 M130.807 429.007 H125.807 V424.007 M500.807 429.007 H505.807 V424.007" stroke-width="0.9" opacity="0.7"/>

              <!-- Dashed Lower Arcs & Angled Hairlines -->
              <path class="orig-stroke micro-detail" style="stroke:color-mix(in srgb,var(--fui-ink) 45%,transparent)" stroke-width="0.9" stroke-dasharray="5 5" d="M150.551 345.195 C167.193 397.06 207.161 438.139 258.551 456.195 M458.551 391.195 C437.488 421.419 407.376 444.179 372.551 456.195"/>
              <path class="orig-cap micro-detail" style="stroke:color-mix(in srgb,var(--fui-ink) 45%,transparent)" stroke-width="0.65" d="M258.551 456.195 L267.551 430.195 M372.551 456.195 L363.551 430.195"/>

              <!-- Inner Segmented Housing Outline -->
              <path class="orig-cap" stroke-width="1.5" d="M190.551 204.195 L200.551 190.195 L222.551 170.195 L241.551 155.195 L252.551 157.195 C293.355 137.761 340.747 137.761 381.551 157.195 L391.551 155.195 L411.551 171.195 L433.551 191.195 L444.551 206.195 M450.551 218.195 L462.551 240.195 L470.551 267.195 L475.551 286.195 L464.551 297.195 L462.551 320.195 L454.551 350.195 L438.551 380.195 L420.551 403.195 L394.551 422.195 L370.551 434.195 L342.551 441.195 L331.551 442.195 M183.551 218.195 L171.551 240.195 L163.551 267.195 L158.551 286.195 L169.551 297.195 L171.551 320.195 L179.551 350.195 L195.551 380.195 L213.551 403.195 L239.551 422.195 L263.551 434.195 L291.551 441.195 L301.551 442.195"/>

              <!-- 2 Small Circles Bottom-Left/Right -->
              <circle class="orig-fill" style="color: var(--fui-signal);" cx="227.551" cy="415.195" r="4.8"/>
              <circle class="orig-fill" style="color: var(--fui-signal);" cx="405.551" cy="415.195" r="4.8"/>

              <!-- 2 Angled Rounded-Rect Badge Pairs Top-Left/Right -->
              <path class="orig-fill micro-detail" style="color: var(--fui-ink);" d="M185.117 227.402 L174.215 220.322 C173.751 220.021 173.62 219.402 173.921 218.938 L177.733 213.068 C178.034 212.604 178.653 212.473 179.116 212.774 L190.019 219.854 C190.482 220.155 190.614 220.774 190.313 221.237 L186.501 227.108 C186.2 227.571 185.58 227.703 185.117 227.402 Z M192.198 216.499 L181.295 209.419 C180.832 209.118 180.7 208.499 181.001 208.036 L184.813 202.165 C185.114 201.702 185.733 201.57 186.197 201.871 L197.099 208.951 C197.563 209.252 197.694 209.871 197.393 210.335 L193.581 216.205 C193.28 216.668 192.661 216.8 192.198 216.499 Z"/>
              <path class="orig-fill micro-detail" style="color: var(--fui-ink);" d="M449.576 227.402 L460.479 220.322 C460.942 220.021 461.074 219.402 460.773 218.938 L456.96 213.068 C456.659 212.604 456.04 212.473 455.577 212.774 L444.674 219.854 C444.211 220.155 444.079 220.774 444.38 221.237 L448.193 227.108 C448.493 227.571 449.113 227.703 449.576 227.402 Z M442.496 216.499 L453.398 209.419 C453.862 209.118 453.993 208.499 453.692 208.036 L449.88 202.165 C449.579 201.702 448.96 201.57 448.497 201.871 L437.594 208.951 C437.131 209.252 436.999 209.871 437.3 210.335 L441.112 216.205 C441.413 216.668 442.032 216.8 442.496 216.499 Z"/>

              <!-- Inner Ring + 6 Segmented Arcs with Square/Diamond Ticks & Hairline Braces -->
              <circle class="orig-stroke" cx="316.551" cy="292.195" r="117" style="stroke:color-mix(in srgb,var(--fui-ink) 45%,transparent)" stroke-width="0.65"/>
              <g class="orig-cap" stroke-width="1.5">
                <path d="M224.678 217.066 C243.015 194.689 268.876 179.758 297.424 175.066 M335.678 175.066 C364.226 179.758 390.087 194.689 408.424 217.066 M427.551 257.195 C434.759 279.972 434.759 304.418 427.551 327.195 M205.551 327.195 C198.343 304.418 198.343 279.972 205.551 257.195 M408.424 367.324 C390.087 389.701 364.226 404.632 335.678 409.324 M297.424 409.324 C268.876 404.632 243.015 389.701 224.678 367.324"/>
                <path class="micro-detail" d="M255.623 202.664 L259.087 200.664 M261.819 201.396 L259.819 197.932 L264.149 195.432 L266.149 198.896 Z M267.747 195.664 L271.211 193.664 M363.623 194.664 L367.087 196.664 M367.819 199.396 L369.819 195.932 L374.149 198.432 L372.149 201.896 Z M375.747 201.664 L379.211 203.664 M424.551 284.195 V288.195 M422.551 290.195 H426.551 V295.195 H422.551 Z M424.551 298.195 V302.195 M208.551 300.195 V296.195 M210.551 294.195 H206.551 V289.195 H210.551 Z M208.551 286.195 V282.195 M377.479 381.726 L374.015 383.726 M371.283 382.994 L373.283 386.458 L368.953 388.958 L366.953 385.494 Z M365.355 388.726 L361.891 390.726 M269.479 389.726 L266.015 387.726 M265.283 384.994 L263.283 388.458 L258.953 385.958 L260.953 382.494 Z M257.355 382.726 L253.891 380.726"/>
              </g>
              <path class="orig-cap micro-detail" style="stroke:color-mix(in srgb,var(--fui-ink) 45%,transparent)" stroke-width="0.65" d="M231.802 201.406 L233.266 195.942 L274.835 171.942 L280.3 173.406 M352.802 173.406 L358.266 171.942 L399.835 195.942 L401.3 201.406 M437.551 268.195 L441.551 272.195 V312.195 L437.551 316.195 M195.551 316.195 L191.551 312.195 V272.195 L195.551 268.195 M401.3 382.984 L399.835 388.448 L358.266 412.448 L352.802 410.984 M280.3 410.984 L274.835 412.448 L233.266 388.448 L231.802 382.984"/>
              <path class="orig-cap micro-detail" stroke-width="1.4" d="M526.551 184.195 L529.551 186.195 M546.551 258.195 H549.551 M549.551 334.195 L552.551 335.195 M512.551 404.195 L515.551 406.195"/>
            </g>

  <g id="fui-rl-core" class="g-rel" style="color:var(--fui-signal);transform-origin:315.807px 297.007px">
   <rect class="orig-fill fui-rl-ind" x="296.96" y="434.245" width="13" height="14" rx="1"/>
   <rect class="orig-fill fui-rl-ind" x="321.96" y="434.245" width="13" height="14" rx="1"/>
  </g>
  <g id="fui-rl-readouts" class="g-rel orig-tag" style="color:var(--fui-signal);transform-origin:315.807px 297.007px">
   <text id="fui-rl-t1" x="183.807" y="115.007" font-size="6.5" letter-spacing="0.6" opacity="0.8">@@T1@@</text>
   <text id="fui-rl-t2" x="447.807" y="115.007" font-size="6.5" letter-spacing="0.6" opacity="0.8" text-anchor="end">@@T2@@</text>
   <text id="fui-rl-t3" x="183.807" y="484.007" font-size="6.5" letter-spacing="0.6" opacity="0.8">@@T3@@</text>
   <text id="fui-rl-t4" x="447.807" y="484.007" font-size="6.5" letter-spacing="0.6" opacity="0.8" text-anchor="end">@@T4@@</text>
   <g class="micro-detail" font-size="4" letter-spacing="0.35" opacity="0.88">
    <text x="240.652" y="196.673" transform="rotate(-38.1 240.652 196.673)" id="fui-rl-n">@@N@@</text>
    <text x="400.864" y="185.105" transform="rotate(42 400.864 185.105)" text-anchor="middle">FNC SPD</text>
    <text x="396.18" y="190.307" transform="rotate(42 396.18 190.307)" text-anchor="middle">LOAD</text>
    <text x="450.554" y="261.272" transform="rotate(-72 450.554 261.272)" text-anchor="middle">FNC SPD</text>
    <text x="443.896" y="263.435" transform="rotate(-72 443.896 263.435)" text-anchor="middle">LOAD</text>
    <text x="273.551" y="424.195" transform="rotate(-82 273.551 424.195)" id="fui-rl-y1">@@T2@@</text>
    <text x="357.551" y="424.195" transform="rotate(82 357.551 424.195)" id="fui-rl-y2">@@T2@@</text>
   </g>
   <text x="315.807" y="497" font-size="5.5" letter-spacing="1.2" text-anchor="middle" id="fui-rl-lock">@@LOCK@@</text>
  </g>
 </g>
 <g id="fui-rl-iris" class="g-rel">
  <circle cx="350" cy="350" r="123" class="rs" stroke-width="1" stroke-dasharray="4 6" opacity="0.62"/>
  
 </g>
</g>
`;
