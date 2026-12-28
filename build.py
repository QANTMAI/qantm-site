#!/usr/bin/env python3
"""Generate the qantm.ai static site: 8 pages + 404 + sitemap.xml + llms.txt.

Edit content here, never in the HTML. Run:  python3 build.py
Design: assets/site.css (tokens at the top, shared with drsethdobrin.com).
Graphics: src/*.js, bundled into assets/site.js (command in README.md).
"""

import hashlib
import html as _html
import json
import re
import subprocess
import sys
from collections import Counter

SITE = "https://qantm.ai"
UPDATED = "2026-12-28"  # bump on any real content change; a constant so the CI drift check stays stable

EMAIL = "info@qantm.ai"
BOOK_CALL = "https://calendar.app.google/fyVQVA7XUn4NtttM9"
HEV = "https://heveliuslabs.com/"
SAND = "https://siliconsand.ai/"
SETH = "https://drsethdobrin.com/"
P_KERNEL = "https://arxiv.org/abs/2606.26057"
P_DRIFT = "https://arxiv.org/abs/2606.12471"
P_ARYA = "https://arxiv.org/abs/2603.21340"
KERNEL_CODE = "https://github.com/ARYA-Labs-Public/unfireable-safety-kernel"


def _v(path):
    return hashlib.md5(open(path, "rb").read()).hexdigest()[:8]


CSS_V, JS_V = _v("assets/site.css"), _v("assets/site.js")

# (label, path, phone menu shows it)
NAV = [("Home", "/", True), ("Services", "/services", False), ("World models", "/world-models", True),
       ("Safety kernel", "/safety-kernel", True), ("Case studies", "/case-studies", False),
       ("Media", "/media", False), ("About", "/about", False), ("Contact", "/contact", True)]

PERSON = {"@type": "Person", "@id": f"{SITE}/#seth-dobrin", "name": "Seth Dobrin", "honorificPrefix": "Dr.",
          "jobTitle": "Co-Founder and CEO", "url": SETH,
          "description": "Co-Founder and CEO of Qantm AI, CEO and co-founder of hevelius, and IBM's first Global Chief AI Officer.",
          "sameAs": [SETH, "https://www.linkedin.com/in/sdobrin"]}
ORG = {"@type": "Organization", "@id": f"{SITE}/#organization", "name": "Qantm AI", "alternateName": "QANTM AI",
       "legalName": "Qantm AI, LLC", "url": SITE + "/", "logo": f"{SITE}/favicon.png",
       "description": "AI advisory firm for companies and governments: readiness, strategy, governance, executive education, and implementation.",
       "email": EMAIL, "foundingDate": "2022",
       "address": {"@type": "PostalAddress", "streetAddress": "5900 Balcones Dr Ste 100", "addressLocality": "Austin",
                   "addressRegion": "TX", "postalCode": "78731", "addressCountry": "US"},
       "contactPoint": {"@type": "ContactPoint", "email": EMAIL, "contactType": "sales", "availableLanguage": "English"},
       "founder": [{"@id": f"{SITE}/#seth-dobrin"}, {"@id": f"{SITE}/#tabitha-rudd"}],
       "employee": [{"@id": f"{SITE}/#seth-dobrin"}, {"@type": "Person", "@id": f"{SITE}/#tabitha-rudd", "name": "Tabitha Rudd", "jobTitle": "Co-Founder and Director of Operations"}],
       "brand": {"@type": "Brand", "name": "0penRX", "url": "https://0penrx.org"},
       "knowsAbout": ["AI strategy", "AI governance", "AI readiness", "AI safety", "World models", "AI implementation"],
       "areaServed": "Worldwide",
       "sameAs": ["https://www.linkedin.com/company/qantm-ai/", "https://bsky.app/profile/qantmai.bsky.social",
                  "https://siliconsandstudio.substack.com/", "https://github.com/QANTMAI"]}


def paper(url, title, date):
    return {"@type": "ScholarlyArticle", "headline": title, "url": url, "datePublished": date,
            "author": [{"@id": f"{SITE}/#seth-dobrin"}, {"@type": "Person", "name": "Łukasz Chmiel"}]}


LD_KERNEL = paper(P_KERNEL, "The Unfireable Safety Kernel: Execution-Time AI Alignment for AI Agents and Other Escapable AI Systems", "2026-06-24")
LD_DRIFT = paper(P_DRIFT, "Identifiability Without Gaussianity: Symbolic World Models and Near-Infinite Temporal Consistency", "2026-06-09")
LD_ARYA = paper(P_ARYA, "ARYA: A Physics-Constrained Composable & Deterministic World Model Architecture", "2026-03-22")


def guide(headline):
    """Article data for the 2 guides. The firm is the author: no person is credited on the page."""
    org = {"@id": f"{SITE}/#organization"}
    return {"headline": headline, "image": f"{SITE}/assets/img/og.jpg", "datePublished": "2026-12-28",
            "author": {"@type": "Organization", "name": "Qantm AI", "url": SITE + "/"}, "publisher": org}


def esc(s):
    return _html.escape(str(s))


def plain(s):
    """House style has no em dashes. Never used on verbatim quotes."""
    return re.sub(r"\s*—\s*", ", ", str(s))


def jsonld(path, title, desc, kind, extra):
    url = SITE + path
    graph = [ORG, PERSON, {"@type": "WebSite", "@id": f"{SITE}/#website", "name": "Qantm AI", "url": SITE + "/",
                           "publisher": {"@id": f"{SITE}/#organization"}},
             {"@type": kind, "@id": url + "#page", "url": url, "name": title, "description": desc, "inLanguage": "en-US",
              "dateModified": UPDATED, "isPartOf": {"@id": f"{SITE}/#website"}, **extra}]
    if path != "/":
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Qantm AI", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": title.split(" | ")[0], "item": url}]})
    body = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return body.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def page(path, title, desc, main, kind="WebPage", extra=None, noindex=False):
    # 404.html is served at any depth, so its paths start at the root
    b = "/" if noindex else "./"

    def href(p):
        return b if p == "/" else b + p[1:]

    menu = "".join('<a href="{}"{}{}>{}</a>'.format(
        href(p), "" if phone else ' class="wide"', ' aria-current="page"' if p == path else "", label)
        for label, p, phone in NAV)
    foot = "".join(f'<li><a href="{href(p)}">{label}</a></li>' for label, p, _ in NAV)
    url = SITE + path
    head = ('<meta name="robots" content="noindex">' if noindex else
            f'<link rel="canonical" href="{url}">\n<meta name="robots" content="max-image-preview:large, max-snippet:-1">')
    main = main.replace('href="./"', f'href="{b}"')
    return f"""<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
{head}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Qantm AI">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Qantm AI. Turn AI ambition into governed, in-production results.">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{jsonld(path, title, desc, kind, extra or {})}</script>
<meta name="theme-color" content="#02050b">
<link rel="icon" type="image/x-icon" href="{b}favicon.ico">
<link rel="icon" type="image/png" sizes="32x32" href="{b}favicon-32x32.png">
<link rel="apple-touch-icon" href="{b}favicon.png">
<link rel="preload" href="{b}assets/fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{b}assets/site.css?v={CSS_V}">
</head>
<body class="{'home' if path == '/' else 'page'}" id="top">
<a class="skip" href="#main">Skip to the text</a>
<a class="logo" href="{b}"><img src="{b}assets/img/logo-clear.png" alt="Qantm AI, home" width="443" height="122"></a>
<nav aria-label="Main"><a class="me" href="{b}">Qantm AI</a>{menu}</nav>
<canvas id="field" aria-hidden="true"></canvas>
<main id="main">
{main}
</main>
<footer><div class="wrap"><div class="foot"><ul>{foot}</ul><ul><li><a href="https://www.linkedin.com/company/qantm-ai/">LinkedIn</a></li><li><a href="https://siliconsandstudio.substack.com/">Silicon Sands News</a></li><li><a href="https://github.com/QANTMAI">GitHub</a></li><li><a href="https://0penrx.org"><span class="zero">0</span>penRX</a></li></ul><p class="small"><a href="mailto:{EMAIL}">{EMAIL}</a><span>&copy; 2026 Qantm AI, LLC. All rights reserved.</span></p></div></div></footer>
<script src="{b}assets/site.js?v={JS_V}" defer></script>
</body></html>
"""


# ---------- Building blocks ----------
def step(n, h, body, tag="h1", extra=""):
    at = f' data-n="{n}"' if n else ""
    return f'<div class="step"{at}><div class="wrap"><div><{tag}>{h}</{tag}>\n{body}</div>{extra}</div></div>'


def sec(h, body, left="", sid=""):
    i = f' id="{sid}"' if sid else ""
    return f'<section class="sec"{i}><div class="wrap"><div><h2>{h}</h2>{left}</div>\n<div class="text">{body}</div></div></section>'


def inner(opening, *sections):
    return f'<div class="story">{opening}</div>\n<div class="after">\n' + "\n".join(sections) + "\n</div>"


def rows(items, cls="rows", tag="ul"):
    return f'<{tag} class="{cls}">' + "".join(f"<li><h3>{h}</h3><p>{p}</p></li>" for h, p in items) + f"</{tag}>"


def table(head, body, caption=""):
    cap = f"<caption>{caption}</caption>" if caption else ""
    th = "".join(f'<th scope="col">{x}</th>' for x in head)
    tr = "".join(f'<tr><th scope="row">{r[0]}</th>' + "".join(f"<td>{x}</td>" for x in r[1:]) + "</tr>" for r in body)
    return f"<table>{cap}<thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>"


def more(href, about):
    return f'<a class="btn line" href="{href}" aria-label="More Information about {about}">More Information</a>'


def check(items, say, strict=False):
    lis = "".join(f'<li><label><input type="checkbox"><span><b>{h}</b>{p}</span></label></li>' for h, p in items)
    s = ' data-strict="1"' if strict else ""
    return f"<form class=\"check\"{s} data-say='{esc(json.dumps(say, ensure_ascii=False))}'><ul class=\"rows\">{lis}</ul></form><p class=\"result\" role=\"status\"></p>"


BOOK = f'<a class="btn" href="{BOOK_CALL}">Book</a>'
CONTACT = '<a class="btn line" href="./contact">Contact</a>'

FLOW = ('<canvas id="flow" role="img" aria-label="Animation of an AI workflow drawn as cell signaling. Signals dock on a cell, set off a relay to its nucleus, '
        'and the answer travels on to other cells. Orange signals that don’t fit are turned away at the membrane."></canvas>')
GATE = ('<canvas id="gate" role="img" aria-label="Animation of actions flowing to a checkpoint. '
        'Approved actions pass. Unapproved ones are stopped."></canvas>')
TRY = '<button class="btn line" id="try" type="button">Try to sneak one past</button><span class="bad" id="tried" role="status"></span>'

ROOM_TABS = ('<div class="tabs" id="what-if" role="group" aria-label="Pick a change"><button type="button" aria-pressed="true">Today</button>'
             '<button type="button" aria-pressed="false">10% more load</button><button type="button" aria-pressed="false">1 cooler fails</button>'
             '<button type="button" aria-pressed="false">It fails, cut load 20%</button></div>')
ROOM = ('<canvas id="room" role="img" aria-label="A wireframe equipment room above a temperature forecast for the next 60 minutes. '
        'The line turns orange if the room passes its limit of 90 degrees Fahrenheit."></canvas>')
ROOM_OUT = ('<dl class="rows"><div><dt>In 60 minutes</dt><dd class="good" id="temp">75°F</dd></div>'
            '<div><dt>90°F limit</dt><dd class="good" id="time">Stays under it</dd></div></dl>')
ROOM_NOTE = '<p class="small">An illustration. It runs 1 real heat equation on a made-up room.</p>'

RELATION = (f'<p>Dr.&nbsp;Dobrin co-founded Qantm AI and leads it. He is also CEO and co-founder of <a href="{HEV}">hevelius</a>, '
            'formerly ARYA Labs, the separate company that develops {what}. Qantm AI is the advisory firm.</p>')

# The 6 offerings. Names are TAB's; what each covers starts from the scope already published in llms.txt.
# id, name, what it is, start here if, what it covers, icon (48 x 48, drawn in lines)
OFFERINGS = [
    ("readiness", "Readiness Assessment", "Where you stand today, and which AI projects are worth doing first.",
     "You have plenty of ideas and no order to do them in.",
     ["Your data", "Your technology stack", "Your people and skills", "The use cases worth doing first"],
     '<path d="M6 34a18 18 0 0 1 36 0M24 34l9-12M6 40h36M24 10v4M9 19l3 3M39 19l-3 3"/><circle cx="24" cy="34" r="3"/>'),
    ("strategy", "Strategy Development", "A plan with a sequence and a business case your board can follow.",
     "You know what you want from AI and need a plan to fund.",
     ["What to do first, second, and third", "Implementation roadmap", "Return on investment"],
     '<circle cx="9" cy="38" r="4"/><circle cx="24" cy="24" r="4"/><circle cx="39" cy="10" r="4"/><path d="M12 35l9-8M27 21l9-8M20 40h20M35 24h7"/>'),
    ("governance", "Governance &amp; Ethics Alignment", "Who can approve an AI system, what it’s allowed to do, and how you prove it.",
     "The board is asking who controls your AI.",
     ["Who approves what", "Limits on what each system can do", "Data privacy", "Answers for boards and regulators"],
     '<path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11zM17 24l5 5 10-11"/>'),
    ("education", "Executive Education", "Workshops for the leaders who decide, and training for the teams who build.",
     "Your leaders don’t agree on what AI can do.",
     ["Executive workshops", "Technical training for teams"],
     '<circle cx="24" cy="13" r="6"/><circle cx="9" cy="20" r="4"/><circle cx="39" cy="20" r="4"/><path d="M12 41v-6a12 12 0 0 1 24 0v6zM4 36v-3a6 6 0 0 1 6-5M44 36v-3a6 6 0 0 0-6-5"/>'),
    ("tuning", "GenAI Capability Tuning", "Getting the generative AI you already have to do a specific job well.",
     "You bought generative AI and few people use it.",
     ["The job it has to do", "Tuning it for that job", "Checking that it does the job well"],
     '<path d="M10 6v16M10 30v12M24 6v6M24 20v22M38 6v20M38 34v8"/><circle cx="10" cy="26" r="4"/><circle cx="24" cy="16" r="4"/><circle cx="38" cy="30" r="4"/>'),
    ("implementation", "GenAI/ML Implementation", "Taking AI into production, from picking the vendor to getting people to use it.",
     "You have pilots that never reached production.",
     ["Vendor selection", "Integration planning", "Technical architecture", "Change management"],
     '<path d="M24 5l18 9-18 9-18-9zM6 24l18 9 18-9M6 34l18 9 18-9"/>'),
]


SERVICES_LD = {"@type": "ItemList", "name": "AI iQ™ services", "itemListElement": [
    {"@type": "ListItem", "position": k, "item": {
        "@type": "Service", "@id": f"{SITE}/services#{i}", "url": f"{SITE}/services#{i}", "name": "AI iQ™ " + _html.unescape(n),
        "description": what, "provider": {"@id": f"{SITE}/#organization"}, "areaServed": "Worldwide"}}
    for k, (i, n, what, *_) in enumerate(OFFERINGS, 1)]}


def icon(d):
    return f'<svg class="icon" viewBox="0 0 48 48" aria-hidden="true">{d}</svg>'


def cards():
    return '<ul class="cards">' + "".join(
        f'<li class="card">{icon(d)}<h3><a href="./services#{i}"><span>AI iQ™</span> {n}</a></h3><p>{what}</p>'
        f'<p class="if"><span>Start here if</span> {when}</p></li>' for i, n, what, when, _, d in OFFERINGS) + "</ul>"


def offers():
    return '<ul class="offers">' + "".join(
        f'<li class="card" id="{i}"><div>{icon(d)}<h3><span>AI iQ™</span> {n}</h3><p>{what}</p></div>'
        f'<div><h4>What it covers</h4><ul class="ticks">{"".join(f"<li>{x}</li>" for x in covers)}</ul>'
        f'<p class="if"><span>Start here if</span> {when}</p></div></li>' for i, n, what, when, covers, d in OFFERINGS) + "</ul>"


def wide(h, lead, body, sid):
    return (f'<section class="sec wide" id="{sid}"><div class="wrap"><div class="head"><h2>{h}</h2><p class="say">{lead}</p></div>\n'
            f'{body}</div></section>')


CLIENTS = ["Government", "Telecommunications", "Biotech and life sciences", "Software and technology",
           "Banking and financial services", "Global nonprofits"]


# ---------- Home ----------
home = f"""<div class="story hero">
{step(0, "Turn AI ambition into governed, <span class=\"nb\">in-production</span> results.", f'''<p class="say">Qantm AI helps companies and governments move AI from pilot to production, with controls that keep it accountable. Led by Dr.&nbsp;Seth Dobrin, IBM’s first Global Chief AI Officer.</p>
<div class="acts">{BOOK}{more("./services", "our services")}</div>''', extra=FLOW)}
</div>
<div class="after">
{wide("6 ways we help.", "AI projects stall between the demo and daily use. Each AI iQ™ service fixes 1 part of that. Governance runs through all 6.", cards(), "offerings")}
<section class="sec live" id="safety"><div class="wrap">
<div><h2>Put the control outside the AI.</h2>
<p class="say">AI agents can move money, change records, and run code. A safety kernel is a separate program that has to approve each consequential action before it happens. The AI can’t edit it or skip it.</p>
<div class="acts">{more("./safety-kernel", "the safety kernel")}{TRY}</div></div>
{GATE}
</div></section>
<section class="sec live lab" id="world"><div class="wrap">
<div><h2>Test the decision before you make it.</h2>
<p class="say">A world model predicts how a physical system responds to a change. Pick one and watch the next hour in this equipment room.</p>
{ROOM_TABS}
{ROOM_OUT}
<div class="acts">{more("./world-models", "world models")}</div>
{ROOM_NOTE}</div>
{ROOM}
</div></section>
</div>
<div class="story" id="our-work">
{step(4, "Built for organizations that answer to someone.", f'''<p class="say">Their AI has to hold up in front of a board, a regulator, and the public.</p>
<ul class="names">{"".join(f"<li>{c}</li>" for c in CLIENTS)}</ul>
<p class="small">Most of our engagements are confidential. Clients ask us not to publish their names, and we honor that.</p>''', "h2")}
</div>
<div class="after">
<section class="sec" id="founder"><div class="wrap">
<div><h2>Led by the person who wrote the book.</h2>
<p class="say">Dr.&nbsp;Dobrin was IBM’s first Global Chief AI Officer and wrote the AI iQ books. He is also CEO and co-founder of hevelius, which builds world models.</p>
<div class="acts">{more("./about", "the team")}</div></div>
<div class="books">
<article class="book"><div class="vol"><img width="640" height="1050" src="./assets/img/reality-wins.jpg" alt="Cover of AI iQ for World Models. Reality Wins: Physical AI and the Post-LLM Economy, by Dr. Seth Dobrin" loading="lazy"></div>
<h3>AI iQ for World Models</h3><p>Reality Wins: Physical AI and the Post-LLM Economy</p></article>
<article class="book"><div class="vol"><img width="640" height="927" src="./assets/img/ai-iq.jpg" alt="Cover of AI iQ for a Human-Focused Future, by Dr. Seth Dobrin" loading="lazy"></div>
<h3>AI iQ for a <span class="nb">Human-Focused</span> Future</h3><p>Strategy, Talent, and Culture</p></article>
</div>
</div></section>
{sec('Start with a <span class="nb">30-minute</span> call.', f'''<p>Bring the AI project that’s stuck, or the one you’re about to approve. We’ll talk through what’s in the way.</p>
<div class="acts">{BOOK}{CONTACT}</div>''', sid="call")}
</div>"""


# ---------- Services ----------
services = inner(
    step(3, "AI advisory services", f'''<p>Most AI projects stall somewhere between the demo and daily use. The AI iQ™ approach covers that whole distance: readiness, strategy, governance, training, and implementation.</p>
<div class="acts">{BOOK}{CONTACT}</div>'''),
    wide("6 ways we help", "Start with the one that sounds like your problem.", offers(), "offerings"),
    sec("2 subjects to know now", rows([
        ('<a href="./safety-kernel">Safety kernel</a>', "How to keep an AI agent from taking an action nobody approved."),
        ('<a href="./world-models">World models</a>', "AI that predicts what a physical system will do, so you can test a change first."),
    ])),
    sec("Governance is part of every engagement", "<p>Every engagement includes governance and data privacy. You should be able to explain your AI to your board, your regulators, and your customers.</p>"),
)

# ---------- Safety kernel ----------
KERNEL_SAY = [
    "Check each one that’s true of your AI today.",
    "The AI, or anyone who manipulates it, still has at least 3 ways around the control.",
    "There are still 2 ways around the control.",
    "1 gap left. It only takes 1.",
    "Your control meets all 4 rules in the paper. Now test it: try to get a forbidden action through.",
]
kernel = f"""<div class="front"><div class="step"><div class="wrap"><div><h1>Put the control outside the AI.</h1>
<p><strong>An AI safety kernel is a separate program that must approve every consequential action an AI system takes, before it happens.</strong> The AI can’t edit it, skip it, or switch it off.</p>
<p>That matters once AI can act. An agent that sends payments or changes records needs more than instructions to behave.</p>
<div class="acts">{BOOK}{TRY}</div></div>
{GATE}</div></div></div>
<div class="after">
{sec("What each kind of control covers", table(["Control", "What it governs", "Can the AI get around it?"], [
    ["Written policy", "What people are supposed to do", "Yes. Nothing in the software enforces it."],
    ["Training", "How the AI tends to behave", "Yes. A tendency is not a guarantee."],
    ["Prompts and filters", "What the AI is allowed to say", "Often. They tend to run in the same process as the AI."],
    ["Safety kernel", "What the AI is allowed to do", "It’s designed so it can’t. No approval, no action."],
]) + "<p>You need more than 1 of these. The kernel is the one that governs actions.</p>")}
{sec("Check your own AI", check([
    ("It runs separately", "The control is its own program. The AI can’t change its code or settings."),
    ("There’s no other route", "Every consequential action goes through the control. The AI doesn’t choose when to ask."),
    ("It fails closed", "If the control stops answering, actions stop too."),
    ("It leaves signed evidence", "An outside party can verify what was approved without taking your word for it."),
], KERNEL_SAY, True) + f'<p class="small">The 4 rules come from <a href="{P_KERNEL}">The Unfireable Safety Kernel</a>.</p>',
    '<p class="say">Pick 1 AI system that can take action. Which of these are true?</p>', "check")}
{sec("Where to look first", "<p>Start with the actions that are hard to undo. A few examples:</p>" + table(["Sector", "Actions that should need approval"], [
    ["Banking", "Sending a payment, changing a credit limit, closing an account"],
    ["Telecom", "Changing a network configuration, taking a site offline"],
    ["Life sciences", "Editing a batch record, changing equipment settings"],
    ["Government", "Issuing or stopping a benefit, releasing a personal record"],
    ["Software", "Deploying code, deleting data, granting access"],
]))}
{sec("What it takes to put one in", rows([
    ("List the actions", "Write down every action the AI can take that someone would have to answer for."),
    ("Close the other routes", "Make the kernel the only way to reach those actions."),
    ("Keep the key yourself", "The key that authorizes the policy is created and held outside the kernel, by you."),
    ("Refuse to start without it", "If the kernel isn’t running, the AI doesn’t run."),
    ("Give auditors the log", "Signed records let them check what was approved on their own."),
    ("Try to break it", "Attack it before someone else does, and keep the results."),
], tag="ol"))}
{sec("What the evidence shows so far", f'''<p>Dr.&nbsp;Dobrin and Łukasz Chmiel published the design, the code, and their test results in June 2026.</p>
{table(["What they report", "Result"], [
    ["Approval requests in the attack tests", "6,240, with no bypass"],
    ["Attempts by a self-modifying AI to change its own safety-critical core", "704, all refused"],
    ["The rule that refuses an action when the kernel can’t be reached", "Proved mathematically"],
])}
<h3>What it doesn’t settle</h3>
<p>The authors ran these tests themselves and say outside testing is still to come. The kernel governs actions, so it won’t catch a wrong answer or a manipulated conversation. And if it goes offline, work stops until it’s back.</p>
<div class="acts"><a class="btn line" href="{SETH}safety-kernel" aria-label="More Information about how the kernel works, on Dr. Dobrin’s site">More Information</a></div>''')}
{sec("How we help", f'''<p>Qantm AI works on the decisions around the technology: which of your AI systems can act, which actions need approval, who holds the key, and what your auditors will ask for. That’s part of our <a href="./services">governance and readiness work</a>.</p>
{RELATION.format(what="the kernel")}
<div class="acts">{BOOK}{CONTACT}</div>''')}
{sec("Common questions", '''<h3>Is a safety kernel the same as guardrails?</h3>
<p>No. Guardrails usually check what the AI says and often run alongside it. A safety kernel checks what the AI does, from a separate process.</p>
<h3>Does a chatbot need one?</h3>
<p>If it only writes text, start with filters and human review. Once it can issue a refund or change an account, it’s taking actions.</p>
<h3>Does it replace our AI policy?</h3>
<p>No. Your policy decides what’s allowed. The kernel enforces it.</p>
<h3>Can we use it without buying anything?</h3>
<p>The code is <a href="''' + KERNEL_CODE + '''">public on GitHub</a> under the Apache 2.0 license.</p>''')}
{sec("Source", f'<ul class="rows"><li>Dobrin and Chmiel, <a href="{P_KERNEL}">The Unfireable Safety Kernel: Execution-Time AI Alignment for AI Agents and Other Escapable AI Systems</a>, arXiv, June 2026</li></ul><p>It’s a preprint: public, with no journal review listed. For every part of the design in detail, see <a href="{SAND}">siliconsand.ai</a>.</p>')}
</div>"""

# ---------- World models ----------
FIT_SAY = [
    "Check each one that’s true of the problem you have in mind.",
    "Probably not a fit. A simpler tool will likely do.",
    "Maybe. Look at a simpler model first.",
    "Worth a closer look.",
    "A strong candidate. Start with 1 system and 1 question.",
    "A very strong candidate. Start with 1 system and 1 question.",
]
world = inner(
    step(4, "Test the decision before you make it.", f'''<p><strong>A world model is AI that predicts how a physical system will respond to a change.</strong> A hotter day, a failed pump, a new part: you see the likely result first, while it’s still cheap to change your mind.</p>
<div class="acts">{BOOK}{CONTACT}</div>'''),
    sec("Try 4 decisions", f"{ROOM_TABS}{ROOM}{ROOM_OUT}{ROOM_NOTE}<p>Losing a cooler takes this room past its limit in about half an hour. Cutting the load by 20% keeps it under. That’s the use of a world model: you find the fix before you need it.</p>",
        '<p class="say">An equipment room with 2 coolers and a 90°F limit. What happens in the next hour?</p>', "try-it"),
    sec("Where one could pay off", "<p>The best cases are physical, expensive to get wrong, and hard to test for real.</p>" + table(["Sector", "A question to put to it"], [
        ["Telecom", "How long does this site stay within limits if the cooling fails?"],
        ["Energy and industry", "Can we run this pump harder without shortening its life?"],
        ["Life sciences", "What does a temperature change do to this batch?"],
        ["Medical devices", "Can the same sensors measure something new?"],
        ["Government", "Which part of this water network fails first in a heat wave?"],
    ], "Examples to start a conversation")),
    sec("Is your problem a fit?", check([
        ("It’s physical", "Heat, flow, motion, pressure, wear. Something you could measure with an instrument."),
        ("The science is known", "Engineers can already describe how it works, even if nobody has time to calculate it."),
        ("A mistake is expensive", "In money, downtime, or safety."),
        ("You can’t just try it", "Testing on the real system is slow, costly, or dangerous."),
        ("You can check the answer", "You have sensors or records to compare a prediction against."),
    ], FIT_SAY), sid="fit"),
    sec("What to have ready", rows([
        ("1 decision", "The change you want to test, and who will act on the answer."),
        ("The specs", "Drawings, equipment specifications, and operating limits."),
        ("A record of what happened", "Sensor history or maintenance logs, so a prediction can be checked against reality."),
        ("Someone who knows the system", "The engineer who can tell when an answer looks wrong."),
    ])),
    sec("6 questions to ask a vendor", rows([
        ("What happens when the physics isn’t covered?", "A good system says so and stops. A risky one guesses."),
        ("Do we get the same answer twice?", "If the same inputs give a different result, you can’t audit it."),
        ("Was this measured or simulated?", "Ask about every number on the slide. Both can be useful. They aren’t the same."),
        ("How far ahead has it been tested?", "Small errors can build up over a long forecast. Ask what it was compared with, and for how long."),
        ("Who owns the model and the data?", "Get it in the contract, along with what happens when you leave."),
        ("Where does it run?", "In your building, in your cloud, or in theirs."),
    ], tag="ol")),
    sec("What the research says", f'''<p>There are 2 broad approaches. One learns patterns from data. The other starts from the laws of physics. Dr.&nbsp;Dobrin works on the second.</p>
<p>In a June 2026 paper, he and Łukasz Chmiel argue that pattern-based models drift as they predict further ahead, and that models built on the correct physical laws don’t drift the same way. The result is mathematical. The paper leaves a head-to-head test for later, and it says physics-based models only work where the laws are known. No model can predict a chaotic system, such as the weather, forever.</p>
<div class="acts"><a class="btn line" href="{SETH}world-models" aria-label="More Information about how world models work, on Dr. Dobrin’s site">More Information</a></div>'''),
    sec("How we help", f'''<p>Qantm AI helps you decide whether a world model is the right tool, choose the first problem, and ask vendors the right questions. That’s part of our <a href="./services">readiness and strategy work</a>. Sometimes the answer is a spreadsheet.</p>
{RELATION.format(what="physics-based world models")}
<div class="acts">{BOOK}{CONTACT}</div>'''),
    sec("Sources", f'''<ul class="rows">
<li>Dobrin and Chmiel, <a href="{P_DRIFT}">Identifiability Without Gaussianity: Symbolic World Models and Near-Infinite Temporal Consistency</a>, arXiv, June 2026</li>
<li>Dobrin and Chmiel, <a href="{P_ARYA}">ARYA: A Physics-Constrained Composable &amp; Deterministic World Model Architecture</a>, arXiv, March 2026</li>
</ul><p>Both are preprints: public, with no journal review listed.</p>'''),
)

# ---------- About ----------
TEAM = [
    ("team-seth", "Dr. Seth Dobrin", "Co-Founder and CEO. IBM’s first Global Chief AI Officer, with more than 15 years in AI and business. Also CEO and co-founder of hevelius."),
    ("team-rudd", "Tabitha Rudd", "Co-Founder &amp; Director of Operations. Business operations, marketing, sales operations, and partnerships."),
    ("team-gigi", "Gigi Frenchie", "CSO. Cookie breach and toy phishing expert. Specializes in package delivery safety protocols and team crisis management."),
    ("team-dot", "Dot LeBot", "MDL. Helps with development, implementation, and management."),
]
# Websites Tabitha Rudd developed, shown under the bio. The DARK MODE companies are fictional, and the label says so.
SITES = [
    ("Websites Tabitha developed", [
        ("https://0penrx.org", '<span class="zero">0</span>penRX', "Prescription prices without insurance"),
        ("https://drsethdobrin.com", "Dr. Seth Dobrin", "AI world models expert, speaker, and author"),
        ("https://www.darkmodetv.com", "DARK MODE", "Original TV series by Tabitha Rudd"),
    ]),
    ("Fictional companies from DARK MODE", [
        ("https://storstaples.com", "STÓR", "The store"),
        ("https://www.globaldispatch.live", "The Global Dispatch", "The newspaper"),
        ("https://aliuslabs.com", "ALIUS", "The tech company"),
        ("https://deficonvention.com", "DEFI Convention", "The conference"),
        ("https://people-food.com", "PEOPLE FOOD", "The food brand"),
    ]),
]
sites = "".join(
    f'<h4>{t}</h4><ul class="sites">' + "".join(f'<li><a href="{u}">{n}</a><span>{d}</span></li>' for u, n, d in ls) + "</ul>"
    for t, ls in SITES)
about = inner(
    step(3, "About Qantm AI", f'''<p>Qantm AI is an AI advisory firm. Dr.&nbsp;Seth Dobrin co-founded it in 2022, after serving as IBM’s first Global Chief AI Officer. We help businesses of every size, and governments, get AI into daily use and keep it accountable.</p>
<div class="acts"><a class="btn line" href="{SETH}" aria-label="More Information about Dr. Dobrin">More Information</a></div>'''),
    sec("The team", '<ul class="rows team">' + "".join(
        f'<li><img src="./assets/img/{i}.jpg" alt="Portrait of {n}" width="150" height="150" loading="lazy"><div><h3>{n}</h3><p>{d}</p>{sites if i == "team-rudd" else ""}</div></li>' for i, n, d in TEAM) + "</ul>"),
    sec("How we work", rows([
        ("We start with the business", "The question is what the organization needs to do better. AI comes second."),
        ("Governance from day 1", "Ethics and data privacy are part of the plan from the start."),
        ("We stay", "Long-term relationships, built on trust."),
        ("We keep confidences", "Most of our clients ask us not to publish their names, so we don’t."),
    ])),
    sec("Related work", rows([
        (f'<a href="{HEV}">hevelius</a>', "Dr. Dobrin’s other company, formerly ARYA Labs. It builds world models on the laws of physics."),
        ('<a href="https://0penrx.org"><span class="zero">0</span>penRX</a>', "Our free prescription price site. It shows cash prices, with no account needed."),
        ('<a href="https://siliconsandstudio.substack.com/">Silicon Sands News</a>', "Dr. Dobrin’s newsletter on AI, deep tech, and responsible investment."),
        (f'<a href="{SAND}">Silicon Sand</a>', "A research site on Dr. Dobrin’s AI safety kernel paper, with working demos."),
    ])),
)

# ---------- Contact ----------
contact = inner(
    step(4, "Talk to us", f'''<p>Book a 30-minute AI readiness call at a time that suits you, or send an email. We usually reply within 1 to 2 business days.</p>
<div class="acts">{BOOK}<a class="btn line" href="mailto:{EMAIL}">Contact</a></div>'''),
    sec("Details", f'''<dl class="rows facts">
<div><dt>Email</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div>
<div><dt>Hours</dt><dd>Monday to Friday, <span class="nb">9:00 AM to 5:00 PM</span> Central</dd></div>
<div><dt>LinkedIn</dt><dd><a href="https://www.linkedin.com/company/qantm-ai/">Qantm AI</a></dd></div>
</dl>'''),
    sec("What to bring", rows([
        ("The problem", "What you want to be better, in 1 sentence."),
        ("Where it stands", "An idea, a pilot, or something already running."),
        ("Who has to say yes", "And what they’re worried about."),
    ])),
)

not_found = inner(step(3, "That page isn’t here.", '<p>It may have moved. The menu above has everything on the site.</p><div class="acts"><a class="btn" href="./">Home</a></div>'))


# ---------- Media: every entry comes from data/media-catalog.json ----------
def build_media():
    cats = json.load(open("data/media-catalog.json", encoding="utf-8"))
    groups = [("speaking", "Talks and conferences", "Speaking"), ("video", "Video", "YouTube"), ("podcasts", "Podcasts", "Podcasts"),
              ("press", "TV and press", "TV"), ("research", "Research", "Academic"), ("articles", "Articles", "Articles"),
              ("newsletter", "Silicon Sands News", "Silicon Sands"), ("profiles", "Profiles", "S")]
    got = {g[0]: [] for g in groups}
    for c in cats:
        if c["name"] == "Book":
            continue
        key = next(k for k, _, pre in groups if c["name"].startswith(pre) and not (k == "speaking" and not c["name"].startswith("Speaking &")))
        year = re.search(r"\d{4}$", c["name"])
        got[key].append((int(year.group()) if year else 0, c["items"]))
    out, total = [], 0
    for key, label, _ in groups:
        items = [i for _, its in sorted(got[key], key=lambda x: -x[0]) for i in its]
        total += len(items)
        li = "".join(f'<li><h3><a href="{esc(i["url"])}">{esc(plain(i["title"]))}</a></h3><p>{esc(plain(i["detail"]))}</p></li>' for i in items)
        out.append(sec(label, f'<ul class="rows">{li}</ul>', f'<p class="say">{len(items)} entries</p>', key))
    links = "".join(f'<li><h3><a href="#{k}">{label}</a></h3><p>{sum(len(i) for _, i in got[k])} entries</p></li>' for k, label, _ in groups)
    books = """<section class="sec" id="books"><div class="wrap"><div><h2>Books</h2></div>
<div class="books">
<article class="book"><div class="vol"><img width="640" height="1050" src="./assets/img/reality-wins.jpg" alt="Cover of AI iQ for World Models, by Dr. Seth Dobrin" loading="lazy"></div>
<h3>AI iQ for World Models</h3><p>Reality Wins: Physical AI and the Post-LLM Economy</p></article>
<article class="book"><div class="vol"><img width="640" height="927" src="./assets/img/ai-iq.jpg" alt="Cover of AI iQ for a Human-Focused Future, by Dr. Seth Dobrin" loading="lazy"></div>
<h3>AI iQ for a <span class="nb">Human-Focused</span> Future</h3><p>Routledge / CRC Press, 2024</p><p>Buy it from """ + " or ".join(
        f'<a href="{esc(i["url"])}">{esc(i["detail"].split(" — ")[0])}</a>' for c in cats if c["name"] == "Book" for i in c["items"]) + """</p></article>
</div></div></section>"""
    head = step(3, "Media and publications", '<p>Dr.&nbsp;Seth Dobrin’s books, talks, interviews, and research, with a link to each one.</p>')
    return inner(head, sec("On this page", f'<ul class="rows">{links}</ul>'), books, *out), total


# ---------- Case studies: every entry comes from data/case-studies.json ----------
def build_cases():
    if subprocess.run([sys.executable, "data/verify_case_studies.py"]).returncode:
        raise SystemExit("case-studies provenance gate FAILED: refusing to build unsourced data")
    items = sorted(json.load(open("data/case-studies.json", encoding="utf-8")),
                   key=lambda e: (-int(e["projectYear"]), e["client"].lower()))
    n, gov = len(items), sum(e["org_type"] == "government" for e in items)
    counts = Counter(e["sector"] for e in items)
    chips = f'<button type="button" aria-pressed="true" data-s="">All {n}</button>' + "".join(
        f'<button type="button" aria-pressed="false" data-s="{esc(s)}">{esc(s)} {c}</button>' for s, c in counts.most_common())
    li = []
    for e in items:
        fig = f'<p class="fig">{esc(plain(e["metric"]))}</p>' if e.get("metric") else ""
        quote = f'<p class="quote">“{esc(e["quote"].strip("“”"))}”</p>' if e.get("quote") else ""
        where = ", ".join(esc(x) for x in (e["sector"], e.get("country"), e["projectYear"]) if x)
        li.append(f'<li data-s="{esc(e["sector"])}"><details><summary><h3>{esc(plain(e["client"]))}</h3><p>{esc(plain(e["title"]))}</p>{fig}</summary>'
                  f'<p><strong>Challenge.</strong> {esc(plain(e["challenge"]))}</p><p><strong>Solution.</strong> {esc(plain(e["solution"]))}</p>'
                  f'<p><strong>Results.</strong> {esc(plain(e["results"]))}</p>{quote}'
                  f'<p>{where}. Source: <a href="{esc(e["referenceUrl"])}">{esc(plain(e["sourceName"]))}</a></p></details></li>')
    ld = {"mainEntity": {"@type": "ItemList", "name": "Enterprise and government AI case studies", "numberOfItems": n, "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "item": {"@type": "CreativeWork", "name": e["title"], "url": e["referenceUrl"],
         "about": {"@type": "Organization", "name": e["client"]}, "publisher": {"@type": "Organization", "name": e["sourceName"]}}}
        for i, e in enumerate(items)]}}
    body = inner(
        step(4, "How others put AI to work", f'<p>{n} public AI deployments, {n - gov} from companies and {gov} from governments, with the results they report. Each one links to its primary source.</p>'
             '<p>We chose these as a reference. They aren’t Qantm AI engagements.</p>'),
        sec("Case studies", f'<div class="tabs" id="sectors" role="group" aria-label="Filter by sector">{chips}</div><ul class="rows" id="cases">{"".join(li)}</ul>',
            '<p class="say">Open any one for the details.</p>'),
        sec("Working on something similar?", f'<p>Tell us where it stands.</p><div class="acts">{BOOK}{CONTACT}</div>'))
    return body, ld, n


media, MEDIA_N = build_media()
cases, CASES_LD, CASES_N = build_cases()

# file: (path, title, description, body, schema type, extra schema)
pages = {
    "index.html": ("/", "Qantm AI | AI Strategy, Governance, and Implementation",
                   "Qantm AI advises companies and governments on AI strategy, governance, and implementation. Led by Dr. Seth Dobrin, IBM’s first Global Chief AI Officer.", home),
    "services.html": ("/services", "AI Strategy and Governance Consulting | Qantm AI",
                      "AI readiness assessment, strategy, governance, executive education, and implementation for companies and governments. See which one to start with.", services, "WebPage",
                      {"mainEntity": SERVICES_LD}),
    "world-models.html": ("/world-models", "World Models for Business: Where They Fit | Qantm AI",
                          "See what a world model could do for your business. Try a live example, check if your problem fits, and get 6 questions to ask any vendor.", world, ["WebPage", "Article"],
                          {**guide("World Models for Business: Where They Fit"), "about": {"@type": "Thing", "name": "World model (artificial intelligence)"}, "citation": [LD_DRIFT, LD_ARYA]}),
    "safety-kernel.html": ("/safety-kernel", "AI Safety Kernel: A Guide for Leaders | Qantm AI",
                           "An AI safety kernel must approve each action an AI agent takes. Check your own AI against 4 rules and see what it takes to put one in.", kernel, ["WebPage", "Article"],
                           {**guide("AI Safety Kernel: A Guide for Leaders"), "about": {"@type": "Thing", "name": "AI safety kernel"}, "citation": [LD_KERNEL]}),
    "case-studies.html": ("/case-studies", "AI Case Studies: Companies and Governments | Qantm AI",
                          f"{CASES_N} public AI deployments by companies and governments, with the results they report. Every case study links to its primary source.", cases, "CollectionPage", CASES_LD),
    "media.html": ("/media", "Dr. Seth Dobrin: Books, Talks, and Media | Qantm AI",
                   "Books, talks, podcasts, TV interviews, articles, and research by Dr. Seth Dobrin, co-founder of Qantm AI, with a link to each one.", media, "CollectionPage"),
    "about.html": ("/about", "About Qantm AI | Dr. Seth Dobrin and Team",
                   "Qantm AI is an AI advisory firm founded in 2022 and led by Dr. Seth Dobrin, IBM’s first Global Chief AI Officer. Meet the team and see how we work.", about, "AboutPage"),
    "contact.html": ("/contact", "Contact Qantm AI | Book a 30-Minute Call",
                     "Book a 30-minute AI readiness call with Qantm AI, or email info@qantm.ai. Monday to Friday, 9:00 AM to 5:00 PM Central.", contact, "ContactPage"),
    "404.html": ("/404", "Page Not Found | Qantm AI", "That page isn’t on qantm.ai. Use the menu to find what you need.", not_found, "WebPage", None, True),
}

for fname, spec in pages.items():
    assert len(spec[1]) <= 65, f"{fname} title {len(spec[1])}"
    assert 25 <= len(spec[2]) <= 160, f"{fname} description {len(spec[2])}"
    out = page(*spec)
    bare = re.sub(r"<p class=\"quote\">.*?</p>|<script.*?</script>", "", out, flags=re.S)
    assert "—" not in bare, f"{fname}: em dash near {bare[max(0, bare.find('—') - 60):][:120]!r}"
    open(fname, "w", encoding="utf-8").write(out)

public = [s for f, s in pages.items() if f != "404.html"]
open("sitemap.xml", "w").write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "\n".join(f"  <url><loc>{SITE}{s[0]}</loc><lastmod>{UPDATED}</lastmod></url>" for s in public) + "\n</urlset>\n")
open("llms.txt", "w", encoding="utf-8").write(f"""# Qantm AI

> Qantm AI is an AI advisory firm for companies and governments, founded in 2022 and led by Dr. Seth Dobrin, IBM’s first Global Chief AI Officer. Tabitha Rudd is Co-Founder and Director of Operations.

Services, under the AI iQ™ name: readiness assessment, strategy development, governance and ethics alignment, executive education, GenAI capability tuning, and GenAI/ML implementation.

Dr. Dobrin is also CEO and co-founder of hevelius, formerly ARYA Labs, a separate company. hevelius develops the safety kernel and the physics-based world models described on this site. Qantm AI is the advisory firm.

## Pages

""" + "\n".join(f"- [{s[1].split(' | ')[0]}]({SITE}{s[0]}): {s[2]}" for s in public) + f"""

## Contact

{EMAIL}. 5900 Balcones Dr Ste 100, Austin, TX 78731. Monday to Friday, 9:00 AM to 5:00 PM Central.

## Elsewhere

- [0penRX](https://0penrx.org): Qantm AI’s free prescription price site
- [Dr. Seth Dobrin]({SETH})
- [hevelius]({HEV})
- [Silicon Sand]({SAND}): the safety kernel paper explained in detail
- [LinkedIn](https://www.linkedin.com/company/qantm-ai/)
- [Silicon Sands News](https://siliconsandstudio.substack.com/)
- [GitHub](https://github.com/QANTMAI)
""")
print(f"wrote {len(pages)} pages, sitemap.xml, llms.txt ({CASES_N} case studies, {MEDIA_N} media entries)")
