"""Builds signal-edition/: index.html from scratch and case-study pages by
re-skinning the originals (new head, nav, footer, asset paths)."""
import re, sys, pathlib, html

SRC = pathlib.Path(sys.argv[1])          # original portfolio folder
OUT = pathlib.Path(sys.argv[2])          # signal-edition folder

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '    <link href="https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300'
         '&family=Inter+Tight:wght@400;500;600;700'
         '&family=Instrument+Serif:ital@0;1&family=Instrument+Sans:ital,wght@0,400..600;1,400..600&display=swap" rel="stylesheet">')

THEME_BOOT = """<script>
      (function () {
        var t;
        try { localStorage.removeItem('theme'); t = sessionStorage.getItem('theme'); } catch (e) {}
        if (t !== 'light' && t !== 'dark') {
          t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        document.documentElement.setAttribute('data-theme', t);
      })();
    </script>"""

def head(title, desc="Kasper Jelaiskis — product designer. Design-driven change."):
    return f"""<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <meta name="description" content="{desc}">
    {THEME_BOOT}
    {FONTS}
    <link rel="stylesheet" href="https://unpkg.com/lenis@1.1.20/dist/lenis.css">
    <link rel="stylesheet" href="style.css">
    <link rel="icon" type="image/png" href="../images/favicon.png">
</head>"""

def nav(page):
    on_index = page == 'index'
    base = '' if on_index else 'index.html'
    cells = [
        ('top', 'Home', f'{base}#top' if not on_index else '#top'),
        ('work', 'Work', f'{base}#work'),
        ('contact', 'Contact', f'{base}#contact'),
    ]
    out = []
    for i, (sid, label, href) in enumerate(cells):
        active = ''
        if on_index and i == 0: active = ' is-active'
        if not on_index and sid == 'work': active = ' is-active'
        ds = f' data-section="{sid}"' if on_index else ''
        out.append(f'<a class="nav-cell{active}" href="{href}"{ds} data-hover-scramble><span class="dot"></span><span data-scramble-target>{label}</span></a>')
    out.append('<button class="nav-cell nav-theme theme-switch" type="button" role="switch" aria-checked="false" data-theme-toggle data-hover-scramble><span class="dot"></span><span data-scramble-target>Light</span><span class="ts-track" aria-hidden="true"><span class="ts-knob"></span></span></button>')
    cells_html = '\n            '.join(out)
    home = '#top' if on_index else 'index.html'
    return f"""<header class="nav mono">
        <nav class="nav-grid" aria-label="Primary">
            {cells_html}
        </nav>
        <div class="nav-mobile">
            <a class="logo" href="{home}">K—J</a>
            <button type="button" data-menu-toggle aria-expanded="false" aria-controls="menu">[menu]</button>
        </div>
    </header>

    <div class="menu" id="menu">
        <nav aria-label="Mobile">
            <a class="menu-link serif-caps line-bottom in-view" href="{f'{base}#top' if not on_index else '#top'}">Home <span class="mono">( 01 )</span></a>
            <a class="menu-link serif-caps line-bottom in-view" href="{base}#work">Work <span class="mono">( 02 )</span></a>
            <a class="menu-link serif-caps line-bottom in-view" href="{base}#contact">Contact <span class="mono">( 03 )</span></a>
        </nav>
        <div class="menu-foot mono">
            <span>Riga, Latvia</span>
            <button class="theme-switch" type="button" role="switch" aria-checked="false" data-theme-toggle><span>Light</span><span class="ts-track" aria-hidden="true"><span class="ts-knob"></span></span></button>
        </div>
    </div>"""

def footer(page):
    base = '' if page == 'index' else 'index.html'
    resume = '../assets/resume-KJ.pdf'
    mq_item = (               '<span class="m-serif serif">Product Designer</span>'
               '<span class="m-sans">KASPER JELAISKIS</span>')
    return f"""<footer class="footer">
        <section class="section wrap" id="contact" aria-labelledby="contact-h">
            <div class="sec-head">
                <h2 class="h-sec" id="contact-h">Contact</h2>
                <span class="mono" data-scramble>( 04 )</span>
            </div>
            <div class="rule"></div>
            <div class="grid">
                <div class="list">
                    <a class="row row-cta line-bottom" href="mailto:ksprs@icloud.com"><span class="row-title">Email me</span></a>
                    <a class="row row-cta line-bottom" href="../assets/resume-KJ.pdf" download><span class="row-title">Download resume</span></a>
                    <a class="row row-cta line-bottom" href="https://www.linkedin.com/in/kasper-jelaiskis-8974b57b/" target="_blank" rel="noopener noreferrer"><span class="row-title">LinkedIn</span></a>
                    <a class="row row-cta line-bottom" href="https://dribbble.com/kasperj" target="_blank" rel="noopener noreferrer"><span class="row-title">Dribbble</span></a>
                </div>
            </div>
        </section>
        <div class="wrap foot-end">
            <div class="rule"></div>
        </div>
        <div class="marquee" data-marquee aria-label="Kasper Jelaiskis">
            <div class="marquee-list">{mq_item}{mq_item}</div>
        </div>
    </footer>"""

SCRIPTS = """<script src="https://unpkg.com/lenis@1.1.20/dist/lenis.min.js"></script>
    <script src="main.js"></script>"""

# ---------------------------------------------------------------- index
WORK = [
    ('sleepcast.html', 'Sleepcast', 'Hacking engagement', '../images/sleepcast-cover.png',
     ['Wellness', 'iOS app'], ['Product design', 'Development', 'Content'], False),
    ('hackmotion.html', 'HackMotion', 'Refining product-market fit', '../images/HM2.png',
     ['Sports tech', 'Sensor + app'], ['Discovery', 'Research', 'Product design'], False),
    ('printify1.html', 'Printify', 'Reimagining product management', '../images/pfy_cover3.png',
     ['E-commerce', 'Platform'], ['Product design', 'UX strategy'], True),
    ('printify2.html', 'Printify', 'Empowering creative entrepreneurs', '../images/pfy_cover1.png',
     ['E-commerce', 'Platform'], ['Product design', 'UX strategy'], True),
    ('grandvision.html', 'GrandVision', 'Scaling ecommerce', '../work-grandvision.jpg',
     ['Optical retail', 'E-commerce'], ['UX design', 'Product design'], False),
    ('illustrations.html', 'Product illustrations', 'Error and empty states', '../images/illustrations.jpg',
     ['Product UI'], ['Illustration', 'Design systems'], False),
]

def work_rows():
    rows = []
    for i, (href, company, title, img, ind, focus, locked) in enumerate(WORK, 1):
        lk = ' data-locked' if locked else ''
        ind_html = ''.join(f'<span data-scramble-target>{x}</span>' for x in ind + (['( Locked )'] if locked else []))
        foc_html = ''.join(f'<span data-scramble-target>{x}</span>' for x in focus)
        rows.append(f"""
                <a class="work-row line-bottom mono" href="{href}" data-image="{img}"{lk}>
                    <span class="w-num" data-scramble-target>W — {i}</span>
                    <img class="w-thumb" src="{img}" alt="" loading="lazy">
                    <span class="w-title serif"><span>{html.escape(title[0].upper() + title[1:])}</span></span>
                    <span class="w-company" data-scramble-target>{html.escape(company)}</span>
                    <span class="w-k1" data-scramble-target>Industry</span>
                    <span class="w-v1">{ind_html}</span>
                    <span class="w-k2" data-scramble-target>Focus</span>
                    <span class="w-v2">{foc_html}</span>
                    <span class="w-arrow">→</span>
                </a>""")
    return ''.join(rows)

PHRASES = ["Design-driven change", "Problem discovery", "Delightful UI", "Empathy & curiosity", "Actionable insights"]

INDEX = f"""<!DOCTYPE html>
<html lang="en">
{head("Kasper Jelaiskis — Product Designer")}
<body id="top">
    {nav('index')}

    <main>
        <!-- HERO -->
        <section class="hero wrap" id="about" aria-label="Introduction">
            <div class="hero-fold">
            <div class="grid hero-meta mono">
                <div class="clock">
                    <span data-clock>00:00</span><span data-zone>EET</span><span data-offset>UTC/GMT +2</span>
                </div>
            </div>


            <h1 class="headline serif-caps" aria-label="Kasper is a seasoned product designer on a mission to make technology more human by design-driven change">
                <span class="line" aria-hidden="true"><span>Kasper is a seasoned <b>product</b></span></span>
                <span class="line" aria-hidden="true"><span><b>designer</b> on a mission to make</span></span>
                <span class="line" aria-hidden="true"><span>technology more human by</span></span>
                <span class="line cycle" aria-hidden="true"><span><b class="cycle-word" data-cycle='{__import__("json").dumps(PHRASES)}'>{PHRASES[0]}</b><span class="cycle-count" data-cycle-count>( 01 / 05 )</span></span></span>
            </h1>
            </div>


            <div class="grid intro">
                <div class="intro-badge" aria-label="Creating beautiful experiences with real impact on business">
                    <svg class="badge-ring" viewBox="0 0 200 200" aria-hidden="true">
                        <defs><path id="badge-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs>
                        <text><textPath href="#badge-circle" textLength="488" lengthAdjust="spacing">Creating beautiful experiences with real impact on business ●</textPath></text>
                    </svg>
                    <span class="badge-core" aria-hidden="true"></span>
                </div>
                <img class="avatar" src="../avatar.png" alt="Portrait of Kasper Jelaiskis">
                <p class="intro-text serif">What drives me is the ability to create a positive impact through design. I believe technology should be an enabler, serving the human kind.</p>
                <div class="intro-facts mono line-top">
                    <div><span class="muted" data-scramble>Experience</span><span>10+ years</span></div>
                    <div><span class="muted" data-scramble>Domains</span><span>Computer vision<br>B2B · SaaS<br>E-commerce<br>Platforms · Mobile</span></div>
                    <div><span class="muted" data-scramble>Resume</span><a class="link-u" href="../assets/resume-KJ.pdf" download>Download PDF ↓</a></div>
                </div>
            </div>
        </section>

        <!-- WORK -->
        <section class="section wrap" id="work" aria-labelledby="work-h">
            <div class="sec-head">
                <h2 class="h-sec" id="work-h">Selected work</h2>
                <span class="mono" data-scramble>( 06 )</span>
            </div>
            <div class="rule"></div>
            <div class="work-list">{work_rows()}
            </div>
        </section>

        <!-- VALUES -->
        <section class="section wrap" id="values" aria-labelledby="values-h">
            <div class="sec-head">
                <h2 class="h-sec" id="values-h">Values</h2>
                <span class="mono" data-scramble>( 04 )</span>
            </div>
            <div class="rule"></div>
            <div class="grid values mono">
                <div class="value">
                    <span data-scramble>V — 1</span>
                    <h3>Empowered in autonomy</h3>
                    <p>I’ve affinity for driven &amp; self sufficient teams. Missionaries over mercenaries.</p>
                </div>
                <div class="value">
                    <span data-scramble>V — 2</span>
                    <h3>Details in the big picture</h3>
                    <p>Seeing the forest from the trees. Keeping an eye on that 8px grid.</p>
                </div>
                <div class="value">
                    <span data-scramble>V — 3</span>
                    <h3>Always learning</h3>
                    <p>Design, sociology, thought leadership &amp; psychology are my favorite topics.</p>
                </div>
                <div class="value">
                    <span data-scramble>V — 4</span>
                    <h3>Fun is part of the job</h3>
                    <p>I’ll throw some smileys here and there :)</p>
                </div>
            </div>
        </section>

        <!-- SERVICES -->
        <section class="section wrap" id="services" aria-labelledby="services-h">
            <div class="sec-head">
                <h2 class="h-sec" id="services-h">What I do</h2>
                <span class="mono" data-scramble>( 03 )</span>
            </div>
            <div class="rule"></div>
            <div class="grid">
                <div class="list">
                    <div class="row tall line-bottom">
                        <span class="row-title">End to end process</span>
                        <p class="row-meta mono">Starting with problem discovery all the way to measuring the impact. I lead the design process through multiple stages to arrive at a validated solution design.</p>
                    </div>
                    <div class="row tall line-bottom">
                        <span class="row-title">Design systems</span>
                        <p class="row-meta mono">Crafting components is my second nature. I enjoy providing structure and clarity in complex design systems to make them maintainable and scalable.</p>
                    </div>
                    <div class="row tall line-bottom">
                        <span class="row-title">Mentoring</span>
                        <p class="row-meta mono">I find it rewarding to help others, especially with design skills. I coach both in-house and externally, with occasional conference talks.</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- CERTIFICATIONS -->
        <section class="section wrap" id="certifications" aria-labelledby="cert-h">
            <div class="sec-head">
                <h2 class="h-sec" id="cert-h">Certifications</h2>
                <span class="mono" data-scramble>( 05 )</span>
            </div>
            <div class="rule"></div>
            <div class="grid">
                <div class="list">
                    <div class="row line-bottom"><span class="row-title">Activation, engagement strategies</span><span class="row-meta mono" data-scramble>Reforge / 23</span></div>
                    <div class="row line-bottom"><span class="row-title">Leading for creativity</span><span class="row-meta mono" data-scramble>Ideo / 20</span></div>
                    <div class="row line-bottom"><span class="row-title">Applied neuromarketing</span><span class="row-meta mono" data-scramble>CXL / 20</span></div>
                    <div class="row line-bottom"><span class="row-title">Digital psychology &amp; behavioral design</span><span class="row-meta mono" data-scramble>CXL / 20</span></div>
                    <div class="row line-bottom"><span class="row-title">Cultivating creative collaboration</span><span class="row-meta mono" data-scramble>Ideo / 19</span></div>
                </div>
            </div>
        </section>
    </main>

    {footer('index')}

    {SCRIPTS}
</body>
</html>
"""
(OUT / 'index.html').write_text(INDEX)

# ---------------------------------------------------------------- case pages
for n, (href, company, title, img, ind, focus, locked) in enumerate(WORK, 1):
    src = (SRC / href).read_text()
    t = re.search(r'<title>(.*?)</title>', src, re.S).group(1).strip()
    body = re.search(r'<body[^>]*>(.*)</body>', src, re.S).group(1)
    body = re.sub(r'<header>.*?</header>', '', body, count=1, flags=re.S)
    body = re.sub(r'<footer>.*?</footer>', '', body, count=1, flags=re.S)
    body = re.sub(r'<script[^>]*src="scripts\.js"[^>]*></script>', '', body)
    # asset paths
    body = re.sub(r'(src|href|poster)="(images/|assets/|work-grandvision\.jpg|avatar\.png|val-)', r'\1="../\2', body)
    # kicker + meta above the h1
    meta = (f'<div class="case-meta mono">'
            f'<span data-scramble>( Case study W — {n} )</span>'
            f'<span data-scramble>{html.escape(company)}</span>'
            f'<span data-scramble>{" / ".join(ind)}</span></div>\n                ')
    body = body.replace('<h1>', meta + '<h1>', 1)
    # next project link
    nxt = WORK[n % len(WORK)]
    nxt_html = f"""
    <section class="case-next wrap" aria-label="Next case study">
        <div class="sec-head"><span class="h-sec">Next case</span><span class="mono" data-scramble>( W — {(n % len(WORK)) + 1} )</span></div>
        <div class="rule"></div>
        <div class="work-list">
            <a class="work-row line-bottom mono" href="{nxt[0]}" data-image="{nxt[3]}"{' data-locked' if nxt[6] else ''}>
                <span class="w-num" data-scramble-target>W — {(n % len(WORK)) + 1}</span>
                <img class="w-thumb" src="{nxt[3]}" alt="" loading="lazy">
                <span class="w-title serif"><span>{html.escape(nxt[2][0].upper() + nxt[2][1:])}</span></span>
                <span class="w-company" data-scramble-target>{html.escape(nxt[1])}</span>
                <span class="w-k1" data-scramble-target>Industry</span>
                <span class="w-v1">{''.join(f'<span data-scramble-target>{x}</span>' for x in nxt[4])}</span>
                <span class="w-k2" data-scramble-target>Focus</span>
                <span class="w-v2">{''.join(f'<span data-scramble-target>{x}</span>' for x in nxt[5])}</span>
                <span class="w-arrow">→</span>
            </a>
        </div>
    </section>"""
    page = f"""<!DOCTYPE html>
<html lang="en">
{head(t + " — Kasper Jelaiskis")}
<body class="case-page">
    {nav('case')}
    <main>
{body.strip()}
{nxt_html}
    </main>

    {footer('case')}

    {SCRIPTS}
</body>
</html>
"""
    (OUT / href).write_text(page)
print('built', sorted(p.name for p in OUT.iterdir()))
