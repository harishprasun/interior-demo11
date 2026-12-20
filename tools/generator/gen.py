import json, os, html, sys, re, shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from catalog import CATALOG
from content import HOME, WORKS, OFFICE_CTX, COM_CTX, PORTFOLIO
from icons import icon
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
SITE_URL='https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPO/'
B=dict(name='Aaranya Interiors',tagline='Interiors shaped around how you live',city='Chennai',state='Tamil Nadu',
  phone='+91 90000 00000',whatsapp='919000000000',email='hello@example.com',
  address='[Your street address], Chennai, Tamil Nadu 600001',areas=['Anna Nagar','Velachery','Adyar','T. Nagar','OMR','Porur','Tambaram','ECR'],
  youtube_reel='3vsHNdE2LH0')
esc=html.escape
IMG={k:dict(alt=a,cats=c) for k,_,_,a,c in CATALOG}
def by_cat(*cats):
    return [k for k,_,_,a,c in CATALOG if set(c)&set(cats)]
def pick(cats,n,off=0):
    L=by_cat(*cats) or by_cat('living')
    return [L[(off+i)%len(L)] for i in range(min(n,max(n,1)))] if L else []
PAGES=[]  # registry
def reg(pid,path,title,group,menu=False):
    PAGES.append(dict(id=pid,path=path,title=title,group=group))

def pic(key,root,alt=None,ekey=None,cls='',priority=False):
    a=esc(alt or IMG[key]['alt'])
    ek=f' data-e-img="{ekey}"' if ekey else ''
    fp=' fetchpriority="high"' if priority else ''
    c=f' class="{cls}"' if cls else ''
    return (f'<picture{ek}{c}><source media="(min-width:1024px)" srcset="{root}assets/images/{key}-d.webp" width="1600" height="1000">'
            f'<source media="(min-width:600px)" srcset="{root}assets/images/{key}-t.webp" width="1024" height="768">'
            f'<img src="{root}assets/images/{key}-m.webp" width="720" height="900" alt="{a}" loading="eager" decoding="async"{fp}></picture>')
def E(tag,key,text,cls='',attrs=''):
    c=f' class="{cls}"' if cls else ''
    return f'<{tag} data-e="{key}"{c}{attrs}>{text}</{tag}>'
def L(root,path):  # link to a page dir
    return root+('index.html' if path=='' else path+'/index.html')

# ---------- nav data ----------
def svc_path(group,slug): return f'{group}/{slug}'
GROUPS=[('home-interior','Home Interior','home',HOME,'living-sunny-tan'),('office-interior','Office Interior','office',WORKS,'office-window-desk'),('commercial-interior','Commercial Interior','store',WORKS,'cafe-counter')]

def mega(root,gid,gname,gicon,items,feat):
    lis=''.join(f'<li data-page="{gid}/{s[0]}"><a href="{L(root,svc_path(gid,s[0]))}"><span class="ic">{icon(s[2])}</span>{esc(s[1])}</a></li>' for s in items)
    return (f'<li class="has-mega" data-page="{gid}"><button class="top" type="button" aria-expanded="false" aria-controls="mega-{gid}">{esc(gname)}{icon("chev","icon chev")}</button>'
            f'<div class="mega" id="mega-{gid}"><a class="mega-feature" href="{L(root,gid)}"><img src="{root}assets/images/{feat}-t.webp" width="1024" height="768" alt="" loading="eager"><span>All {esc(gname)} services →</span></a>'
            f'<div><h3>{esc(gname)}</h3><ul>{lis}</ul></div></div></li>')

def header(root,cur):
    def top(pid,path,name):
        ac=' aria-current="page"' if cur==pid else ''
        return f'<li data-page="{pid}"><a class="top" href="{L(root,path)}"{ac}>{name}</a></li>'
    megas=''.join(mega(root,g,n,i,it,f) for g,n,i,it,f in GROUPS)
    contact=(f'<li class="has-drop" data-page="contact"><button class="top" type="button" aria-expanded="false" aria-controls="drop-contact">Contact Us{icon("chev","icon chev")}</button>'
             f'<ul class="drop" id="drop-contact"><li><a href="{L(root,"contact")}">Contact Us</a></li><li data-page="privacy-policy"><a href="{L(root,"privacy-policy")}">Privacy Policy</a></li><li data-page="terms-and-conditions"><a href="{L(root,"terms-and-conditions")}">Terms &amp; Conditions</a></li><li data-page="sitemap"><a href="{L(root,"sitemap")}">Sitemap</a></li></ul></li>')
    nav=top('home','','Home')+top('about','about','About Us')+megas+top('projects','projects','Projects')+top('gallery','gallery','Gallery')+contact
    # mobile drawer
    macc=''
    for g,n,i,it,f in GROUPS:
        subs=''.join(f'<li data-page="{g}/{s[0]}"><a href="{L(root,svc_path(g,s[0]))}">{icon(s[2])}{esc(s[1])}</a></li>' for s in it)
        macc+=(f'<li data-page="{g}"><button class="m-acc" type="button" aria-expanded="false" aria-controls="m-{g}">{esc(n)}{icon("chev","icon chev")}</button>'
               f'<div class="m-sub" id="m-{g}"><ul><li><a href="{L(root,g)}">{icon(i)}All {esc(n)}</a></li>{subs}</ul></div></li>')
    mlinks=lambda pid,path,name: f'<li data-page="{pid}"><a class="m-link" href="{L(root,path)}">{name}</a></li>'
    mcontact=(f'<li data-page="contact"><button class="m-acc" type="button" aria-expanded="false" aria-controls="m-contact">Contact Us{icon("chev","icon chev")}</button>'
              f'<div class="m-sub" id="m-contact"><ul><li><a href="{L(root,"contact")}">{icon("phone")}Contact Us</a></li><li data-page="privacy-policy"><a href="{L(root,"privacy-policy")}">{icon("shield")}Privacy Policy</a></li><li data-page="terms-and-conditions"><a href="{L(root,"terms-and-conditions")}">{icon("plan")}Terms &amp; Conditions</a></li><li data-page="sitemap"><a href="{L(root,"sitemap")}">{icon("network")}Sitemap</a></li></ul></div></li>')
    drawer=mlinks('home','','Home')+mlinks('about','about','About Us')+macc+mlinks('projects','projects','Projects')+mlinks('gallery','gallery','Gallery')+mcontact
    brand=(f'<a class="brand" href="{L(root,"")}" aria-label="Home"><svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="10" fill="var(--c-primary)"/><path d="M20 7l13 13-13 13L7 20z" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M20 13l7 7-7 7-7-7z" fill="#fff" opacity=".9"/></svg>'
           f'<span class="brand-text"><span class="brand-name" data-bind="name">{esc(B["name"])}</span><span class="brand-tag" data-bind="city_tag">Interior Studio · {esc(B["city"])}</span></span></a>')
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap"><div class="tb-left"><a data-link="tel" href="tel:{B['phone'].replace(' ','')}">{icon('phone')}<span data-bind="phone">{esc(B['phone'])}</span></a><a data-link="mailto" href="mailto:{B['email']}">{icon('mail')}<span data-bind="email">{esc(B['email'])}</span></a></div><div class="tb-right"><span>{icon('clock')} <span data-bind="hours">Mon–Sat, 9:30 AM – 7:30 PM</span></span><a data-link="maps" href="#" target="_blank" rel="noopener">{icon('pin')}<span data-bind="city">{esc(B['city'])}</span></a></div></div></div>
<header class="site-header" id="top"><div class="wrap nav-row">{brand}
<nav class="primary-nav" aria-label="Main"><ul>{nav}</ul></nav>
<div class="nav-cta"><a class="btn btn-primary" href="{L(root,'contact')}#enquiry">Get Free Quote</a></div>
<button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><span></span></button></div></header>
<div class="drawer" id="drawer" aria-hidden="true"><div class="drawer-backdrop" data-close></div><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Menu"><div class="drawer-head">{brand}<button class="drawer-close" type="button" aria-label="Close menu" data-close>×</button></div><nav class="drawer-body" aria-label="Mobile"><ul>{drawer}</ul></nav><div class="drawer-foot"><a class="btn btn-ghost" data-link="tel" href="tel:{B['phone'].replace(' ','')}">{icon('phone')}Call</a><a class="btn btn-wa" data-link="wa" href="https://wa.me/{B['whatsapp']}" target="_blank" rel="noopener">{icon('wa')}WhatsApp</a></div></div></div>'''

def footer(root,with_map=False):
    svc=''.join(f'<li><a href="{L(root,g)}">{esc(n)}</a></li>' for g,n,_,_,_ in GROUPS)+f'<li><a href="{L(root,"portfolio")}">Portfolio</a></li><li><a href="{L(root,"pricing")}">Pricing</a></li><li><a href="{L(root,"process")}">Our Process</a></li>'
    quick=''.join(f'<li data-page="{p}"><a href="{L(root,p if p!="home" else "")}">{n}</a></li>' for p,n in [('home','Home'),('about','About Us'),('projects','Projects'),('gallery','Gallery'),('testimonials','Testimonials'),('faq','FAQ'),('contact','Contact Us')])
    legal=''.join(f'<li><a href="{L(root,p)}">{n}</a></li>' for p,n in [('privacy-policy','Privacy Policy'),('terms-and-conditions','Terms &amp; Conditions'),('cookie-policy','Cookie Policy'),('disclaimer','Disclaimer'),('refund-and-return-policy','Refund &amp; Return Policy'),('sitemap','Sitemap')])
    soc=''.join(f'<a data-link="{k}" href="#" target="_blank" rel="noopener" aria-label="{n}">{icon(i)}</a>' for k,n,i in [('facebook','Facebook','fb'),('instagram','Instagram','ig'),('youtube','YouTube','yt'),('pinterest','Pinterest','pin2'),('linkedin','LinkedIn','li')])
    return f'''<footer class="site-footer"><div class="wrap"><div class="f-grid">
<div><p class="brand-name" style="font-family:var(--f-head);font-size:1.6rem" data-bind="name">{esc(B['name'])}</p><p data-bind="tagline">{esc(B['tagline'])}</p><p>Home, office and commercial interiors across <span data-bind="city">{esc(B['city'])}</span> and nearby areas.</p><div class="social">{soc}</div></div>
<div><h3>Explore</h3><ul>{quick}</ul></div>
<div><h3>Services</h3><ul>{svc}</ul></div>
<div><h3>Visit or call</h3><ul class="info-list"><li><span class="ic">{icon('pin')}</span><span data-bind="address">{esc(B['address'])}</span></li><li><span class="ic">{icon('phone')}</span><a data-link="tel" href="tel:{B['phone'].replace(' ','')}" data-bind="phone">{esc(B['phone'])}</a></li><li><span class="ic">{icon('mail')}</span><a data-link="mailto" href="mailto:{B['email']}" data-bind="email">{esc(B['email'])}</a></li></ul></div>
</div>
<div class="f-bottom"><p style="margin:0">© <span data-bind="year">2026</span> <span data-bind="name">{esc(B['name'])}</span>. All rights reserved.</p><ul>{legal}</ul></div></div></footer>
<div class="action-bar" role="region" aria-label="Quick contact"><a class="ab-call" data-link="tel" href="tel:{B['phone'].replace(' ','')}">{icon('phone')}Call</a><a class="ab-wa" data-link="wa" href="https://wa.me/{B['whatsapp']}" target="_blank" rel="noopener">{icon('wa')}WhatsApp</a><a class="ab-book" href="{L(root,'contact')}#enquiry">Book Visit</a></div>
<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer"><button class="lb-btn lb-close" type="button" aria-label="Close">×</button><button class="lb-btn lb-prev" type="button" aria-label="Previous image">‹</button><figure><img alt="" src="{root}assets/images/kitchen-white-island-m.webp" width="720" height="900"><figcaption></figcaption></figure><button class="lb-btn lb-next" type="button" aria-label="Next image">›</button></div>'''

CSP=("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
     "img-src 'self' data: blob: https://i.ytimg.com; media-src 'self' blob:; frame-src https://www.youtube-nocookie.com https://www.google.com https://player.vimeo.com; "
     "connect-src 'self' https://api.github.com https://*.workers.dev https://formspree.io; base-uri 'self'; form-action 'self' https://formspree.io; object-src 'none'")

def business_ld(root):
    return {"@context":"https://schema.org","@type":["LocalBusiness","ProfessionalService"],"@id":SITE_URL+"#business","name":B['name'],"description":B['tagline'],
      "url":SITE_URL,"telephone":B['phone'],"email":B['email'],"image":SITE_URL+"assets/images/living-sunny-tan-d.webp",
      "address":{"@type":"PostalAddress","streetAddress":B['address'],"addressLocality":B['city'],"addressRegion":B['state'],"addressCountry":"IN"},
      "areaServed":[{"@type":"Place","name":a+", "+B['city']} for a in B['areas']],"priceRange":"₹₹",
      "openingHours":"Mo-Sa 09:30-19:30","knowsAbout":["Home interior design","Modular kitchens","Office interiors","Commercial interiors"]}

def page(pid,path,title,desc,body,crumbs=None,faqs=None,og_img='living-sunny-tan',hub=None,with_map=False,extra_ld=None,noindex=False):
    depth=0 if path=='' else path.count('/')+1
    root='../'*depth
    canon=SITE_URL+(path+'/' if path else '')
    lds=[business_ld(root)] if pid in('home','contact','about') else []
    if crumbs:
        items=[{"@type":"ListItem","position":1,"name":"Home","item":SITE_URL}]
        for i,(n,p) in enumerate(crumbs):
            items.append({"@type":"ListItem","position":i+2,"name":n,"item":SITE_URL+(p+'/' if p else '')})
        lds.append({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":items})
    if faqs:
        lds.append({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]})
    if extra_ld: lds.append(extra_ld)
    ld=''.join(f'<script type="application/ld+json"{" id=\"ld-business\"" if i==0 and pid in("home","contact","about") else ""}>{json.dumps(x,ensure_ascii=False)}</script>' for i,x in enumerate(lds))
    full_title=f'{title} | {B["name"]}' if pid!='home' else f'{B["name"]} | Interior Designers in {B["city"]}'
    robots='noindex,nofollow' if noindex else 'index,follow,max-image-preview:large'
    h=f'''<!DOCTYPE html>
<html lang="en-IN" class="lock-pending" data-root="{root}" data-page="{pid}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{esc(full_title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="#1b1915">
<meta property="og:type" content="website"><meta property="og:site_name" content="{esc(B['name'])}"><meta property="og:title" content="{esc(full_title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{SITE_URL}assets/images/{og_img}-d.webp"><meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(full_title)}"><meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{SITE_URL}assets/images/{og_img}-d.webp">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&amp;family=Poppins:wght@400;500;600&amp;display=swap" id="font-link">
<link rel="stylesheet" href="{root}assets/css/styles.css">
<link rel="stylesheet" href="{root}assets/css/responsive.css">
<noscript><style>html.lock-pending body{{visibility:visible}}</style></noscript>
{ld}
<script src="{root}assets/js/site-config.js"></script>
<script src="{root}assets/js/protect.js"></script>
<script src="{root}assets/js/xlsx-lite.js" defer></script>
<script src="{root}assets/js/tenant.js" defer></script>
<script src="{root}assets/js/navigation.js" defer></script>
<script src="{root}assets/js/gallery.js" defer></script>
<script src="{root}assets/js/main.js" defer></script>
</head>
<body>
{header(root,pid if not hub else hub)}
<main id="main">
{body(root)}
</main>
{footer(root)}
</body>
</html>'''
    d=os.path.join(OUT,path); os.makedirs(d,exist_ok=True)
    open(os.path.join(d,'index.html'),'w').write(h)
    return root

def crumbs_html(root,crumbs):
    li=f'<li><a href="{L(root,"")}">Home</a></li>'
    for i,(n,p) in enumerate(crumbs):
        li+= f'<li aria-current="page">{esc(n)}</li>' if i==len(crumbs)-1 else f'<li><a href="{L(root,p)}">{esc(n)}</a></li>'
    return f'<nav class="crumbs" aria-label="Breadcrumb"><ol>{li}</ol></nav>'

def page_hero(root,pid,crumbs,title,sub,img=None):
    if img:
        return f'<section class="page-hero" data-section="{pid}.hero">{pic(img,root,ekey=pid+".hero.img",priority=True)}<div class="wrap">{crumbs_html(root,crumbs)}{E("h1",pid+".hero.title",esc(title),"split-words")}{E("p",pid+".hero.sub",esc(sub),"lead fade-up")}</div></section>'
    return f'<section class="page-hero plain" data-section="{pid}.hero"><div class="wrap">{crumbs_html(root,crumbs)}{E("h1",pid+".hero.title",esc(title))}{E("p",pid+".hero.sub",esc(sub),"lead")}</div></section>'

def gallery_grid(root,keys,pid,cls_cycle=True,caps=True,filt=False):
    out=''
    for i,k in enumerate(keys):
        cat=IMG[k]['cats'][0]
        extra=' wide' if cls_cycle and i%7==0 else ''
        out+=(f'<button class="g-item shield{extra}" type="button" data-full="{root}assets/images/{k}-d.webp" data-cat="{" ".join(IMG[k]["cats"])}" aria-label="View larger: {esc(IMG[k]["alt"])}">'
              f'{pic(k,root,ekey=f"{pid}.g{i}")}'+(f'<span class="cap">{esc(IMG[k]["alt"])}</span>' if caps else '')+'</button>')
    return f'<div class="g-grid" data-gallery>{out}</div>'

def cta(root,pid):
    return f'''<section class="section" data-section="{pid}.cta"><div class="wrap"><div class="cta-band reveal">{E('h2',pid+'.cta.title','Ready to design a space you will love coming home to?')}{E('p',pid+'.cta.text','Share your floor plan and a few photos. We will suggest a layout, materials and a clear estimate, with no obligation.')}<div class="actions"><a class="btn btn-light" href="{L(root,'contact')}#enquiry">Book a free consultation</a><a class="btn btn-wa" data-link="wa" href="https://wa.me/{B['whatsapp']}" target="_blank" rel="noopener">{icon('wa')}Chat on WhatsApp</a></div></div></div></section>'''

def faq_html(pid,faqs,sec=True):
    items=''.join(f'<details><summary data-e="{pid}.faq{i}.q">{esc(q)}</summary><div class="ans" data-e="{pid}.faq{i}.a">{esc(a)}</div></details>' for i,(q,a) in enumerate(faqs))
    return f'<div class="faq">{items}</div>'

def map_section(root,pid):
    return f'''<section class="section sand" data-section="{pid}.map"><div class="wrap"><div class="sec-head">{E('span',pid+'.map.eyebrow','Find us','eyebrow')}{E('h2',pid+'.map.title','Visit our studio')}<p class="lead"><span data-bind="address">{esc(B['address'])}</span></p></div><div class="map" data-map><div class="map-load"><p>Loading map… <a data-link="maps" href="#" target="_blank" rel="noopener">Open in Google Maps</a></p></div></div></div></section>'''

GROUP_IMG={'home-interior':'living-sunny-tan','office-interior':'office-window-desk','commercial-interior':'cafe-counter'}

# ================= HOME =================
HOME_FAQ=[('How much does a 2BHK interior cost in '+B['city']+'?','It depends on scope and materials. A typical 2BHK with modular kitchen, wardrobes and a TV unit usually starts in the mid-₹5 lakh range. We share an itemised quote after a site visit.'),
 ('How long does a full home interior take?','Most 2BHK and 3BHK projects take 45–75 working days after design sign-off, including factory production and installation.'),
 ('Do you provide 3D designs before work starts?','Yes. You approve 3D views of key spaces before production, so there are no surprises.'),
 ('Is there a warranty on modular furniture?','Yes, warranty terms depend on the materials and hardware chosen and are written into your quote.'),
 ('Do you work on rented or under-construction homes?','Yes. For rented homes we suggest movable, low-impact solutions. For new builds we coordinate with your builder timeline.'),
 ('How do payments work?','Payments are milestone-based: booking, design sign-off, production and handover. Each stage is listed in your agreement.')]

def home_body(root):
    pid='home'
    port_keys=['kitchen-oak-island','pooja-mandap','wardrobe-walkin','living-wood-tv-wall','kitchen-blue-wood','pooja-brass-lamp','bed-glass-suite','living-coffered','kitchen-marble-island','wardrobe-tall-unit','bed-luxe-rug','dining-green-chairs']
    tabs=[('all','All'),('kitchen','Modular Kitchen'),('pooja','Pooja Shelves'),('wardrobe','Wardrobe'),('living','Living'),('bedroom','Bedroom')]
    tabh=''.join(f'<button class="tab" type="button" data-filter="{k}" aria-pressed="{"true" if k=="all" else "false"}">{n}</button>' for k,n in tabs)
    words=''.join(f'<span class="w"><span style="animation-delay:{0.15+i*0.09:.2f}s">{w}</span></span> ' for i,w in enumerate('Homes that feel like you, finished beautifully.'.split()))
    steps=[('measure','Meet & measure','We visit your space, understand how you live and take precise measurements.'),('cube','Design in 3D','Layouts, materials and 3D views, refined with you until it feels right.'),('factory','Factory-made','Modular units are produced in a controlled factory for a precise, durable finish.'),('key','Install & handover','Our team installs, cleans and walks you through every detail at handover.')]
    stp=''.join(f'<article class="step reveal"><div class="ic">{icon(i)}</div>{E("h3",f"{pid}.step{n}.t",t)}{E("p",f"{pid}.step{n}.d",d)}</article>' for n,(i,t,d) in enumerate(steps))
    whys=[('rupee','Transparent quotes','Itemised estimates with brands, materials and sizes listed. No hidden extras.'),('cube','3D before you commit','See your space in 3D and approve it before production starts.'),('shield','Quality materials','BWP/BWR plywood options, branded hardware and tested finishes.'),('clock','Planned timelines','A written schedule with milestones, shared with you from day one.'),('tools','One accountable team','Design, carpentry, electrical and painting managed under one roof.'),('home','Designed for Indian homes','Storage for festivals, pooja spaces and kitchens built for real cooking.')]
    why=''.join(f'<div class="why reveal"><span class="ic">{icon(i)}</span><div>{E("h3",f"{pid}.why{n}.t",t)}{E("p",f"{pid}.why{n}.d",d)}</div></div>' for n,(i,t,d) in enumerate(whys))
    tests=[('Priya & Karthik','3BHK, Velachery','The kitchen layout works exactly the way we cook. Storage everywhere, and the team finished on the date they promised.'),('Anand R.','Office, Guindy','Our office fit-out was planned around our working hours, so there was almost no downtime. Clean, professional work.'),('Meena S.','2BHK, Anna Nagar','They understood the pooja corner mattered to us. It is now the most beautiful part of our home.')]
    tst=''.join(f'<article class="t-card"><span class="sample-flag">Sample review</span>{icon("quote","icon")}<blockquote data-e="{pid}.t{n}.q">“{esc(q)}”</blockquote><div class="who"><span class="avatar" data-e-img="{pid}.t{n}.photo">{"".join(w[0] for w in nm.split()[:2])}</span><div><strong data-e="{pid}.t{n}.name">{esc(nm)}</strong><span data-e="{pid}.t{n}.meta">{esc(m)}</span></div></div></article>' for n,(nm,m,q) in enumerate(tests))
    tst+=f'<article class="t-card"><span class="sample-flag">Sample video</span><div class="t-video reel" data-yt="{B["youtube_reel"]}" data-e-link="{pid}.tvideo">{pic("living-neutral-round",root)}<button class="reel-play" type="button" aria-label="Play video testimonial">{icon("play","icon")}</button></div><div class="who"><span class="avatar">VT</span><div><strong data-e="{pid}.tv.name">Video testimonial</strong><span data-e="{pid}.tv.meta">Add your client video in the dashboard</span></div></div></article>'
    prices=[('Essential','1 BHK','3.5','Modular kitchen (straight/L-shape)|2 wardrobes with lofts|TV unit|Basic false ceiling in living',False),
            ('Signature','2 BHK','5.9','Modular kitchen with tall unit|3 wardrobes and lofts|TV unit and crockery unit|False ceiling with cove lights|Pooja unit',True),
            ('Luxe','3 BHK','8.9','Premium kitchen with island option|Walk-in or sliding wardrobes|Feature walls and panelling|Full false ceiling and lighting plan|Pooja, crockery and foyer units',False)]
    pr=''
    for n,(t,b,a,items,feat) in enumerate(prices):
        lis=''.join(f'<li>{esc(x)}</li>' for x in items.split('|'))
        pr+=f'<article class="price{" featured" if feat else ""} reveal">{"<span class=ribbon>Most chosen</span>" if feat else ""}<span class="tier" data-e="{pid}.p{n}.tier">{t}</span>{E("h3",f"{pid}.p{n}.b",b)}<p class="amt"><small>from </small>₹<span data-e="{pid}.p{n}.amt">{a}</span>L<small> onwards</small></p><ul data-e-list="{pid}.p{n}.list">{lis}</ul><a class="btn {"btn-primary" if feat else "btn-ghost"}" href="{L(root,"contact")}#enquiry">Get my estimate</a></article>'
    insta=['living-macrame','kitchen-pendant-sink','pooja-lamp-tiers','bed-boho-plants','dining-plants','bath-freestanding']
    ins=''.join(f'<a href="#" data-link="instagram" target="_blank" rel="noopener" class="shield" aria-label="Open our Instagram">{pic(k,root,ekey=f"{pid}.ig{i}")}</a>' for i,k in enumerate(insta))
    areas=''.join(f'<li>{esc(a)}</li>' for a in B['areas'])
    return f'''
<section class="hero" data-section="home.hero" aria-label="Introduction">
<div class="hero-media" data-hero-media>{pic('living-sunny-tan',root,ekey='home.hero.img',priority=True)}</div>
<svg class="hero-geo" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".5"><path d="M100 5l95 95-95 95L5 100z"/><path d="M100 35l65 65-65 65-65-65z"/><circle cx="100" cy="100" r="30"/></g></svg>
<div class="wrap hero-inner"><span class="hero-badge fade-up" data-e="home.hero.badge">Home · Office · Commercial interiors</span>
<h1 class="split-words" data-e="home.hero.title" data-split>{words}</h1>
<p class="lead fade-up" style="animation-delay:.7s" data-e="home.hero.sub">Design-led interiors for <span data-bind="city">{esc(B['city'])}</span> homes and workplaces, from the first sketch to the final cushion.</p>
<a class="btn btn-primary fade-up" style="animation-delay:.9s" href="{L(root,'projects')}" data-e-link="home.hero.cta"><span data-e="home.hero.cta.label">View our work</span>{icon('arrow')}</a></div>
<span class="scroll-cue" aria-hidden="true"></span></section>

<section class="trust" data-section="home.trust" aria-label="Highlights"><div class="wrap">
<div class="trust-item"><strong data-stat="stat_1_value" data-e="home.trust.0.v">Free</strong><span data-stat="stat_1_label" data-e="home.trust.0.l">Design consultation</span></div>
<div class="trust-item"><strong data-stat="stat_2_value" data-e="home.trust.1.v">3D</strong><span data-stat="stat_2_label" data-e="home.trust.1.l">Views before production</span></div>
<div class="trust-item"><strong data-stat="stat_3_value" data-e="home.trust.2.v">45</strong><span data-stat="stat_3_label" data-e="home.trust.2.l">Day 2BHK delivery*</span></div>
<div class="trust-item"><strong data-stat="stat_4_value" data-e="home.trust.3.v">100%</strong><span data-stat="stat_4_label" data-e="home.trust.3.l">Itemised quotes</span></div>
</div></section>

<section class="section" data-section="home.services"><div class="wrap">
<div class="sec-head">{E('span','home.services.eyebrow','What we design','eyebrow')}{E('h2','home.services.title','Three studios. One standard of finish.')}{E('p','home.services.text','From a single modular kitchen to a full office floor, every project gets the same care in planning, materials and site supervision.','lead')}</div>
<div class="cat-grid">
<a class="cat-card reveal" href="{L(root,'home-interior')}">{pic('living-wood-tv-wall',root,ekey='home.cat0.img')}<span class="count">14 services</span><div class="cc-body"><h3 data-e="home.cat0.t">Home Interior</h3><p data-e="home.cat0.d">Kitchens, wardrobes, living and bedrooms.</p><span class="link-arrow" style="color:#fff">Explore</span></div></a>
<a class="cat-card reveal" href="{L(root,'office-interior')}">{pic('office-window-desk',root,ekey='home.cat1.img')}<span class="count">13 services</span><div class="cc-body"><h3 data-e="home.cat1.t">Office Interior</h3><p data-e="home.cat1.d">Workspaces, cabins, ceilings and networks.</p><span class="link-arrow" style="color:#fff">Explore</span></div></a>
<a class="cat-card reveal" href="{L(root,'commercial-interior')}">{pic('cafe-seating',root,ekey='home.cat2.img')}<span class="count">13 services</span><div class="cc-body"><h3 data-e="home.cat2.t">Commercial Interior</h3><p data-e="home.cat2.d">Showrooms, cafés, clinics and retail.</p><span class="link-arrow" style="color:#fff">Explore</span></div></a>
</div></div></section>

<div class="marquee" aria-hidden="true"><div class="marquee-track"><span>Modular Kitchens</span><span>Pooja Units</span><span>Wardrobes</span><span>False Ceilings</span><span>TV Walls</span><span>Office Fit-outs</span><span>Showrooms</span><span>Modular Kitchens</span><span>Pooja Units</span><span>Wardrobes</span><span>False Ceilings</span><span>TV Walls</span><span>Office Fit-outs</span><span>Showrooms</span></div></div>

<section class="section" data-section="home.portfolio" id="portfolio"><div class="wrap">
<div class="sec-head">{E('span','home.portfolio.eyebrow','Selected work','eyebrow')}{E('h2','home.portfolio.title','A few spaces we are proud of')}</div>
<div class="tabs" role="group" aria-label="Filter portfolio">{tabh}</div>
{gallery_grid(root,port_keys,'home.portfolio')}
<p style="margin-top:26px"><a class="link-arrow" href="{L(root,'portfolio')}">See the full portfolio</a></p></div></section>

<section class="section dark pattern-jali" data-section="home.reel" style="background-color:var(--c-dark)"><div class="wrap">
<div class="sec-head center">{E('span','home.reel.eyebrow','Showreel','eyebrow')}{E('h2','home.reel.title','Walk through a finished home')}</div>
<div class="reel reveal" data-yt="{B['youtube_reel']}" data-e-link="home.reel.video">{pic('living-panoramic',root,ekey='home.reel.poster')}<button class="reel-play" type="button" aria-label="Play showreel video">{icon('play','icon')}</button><span class="reel-note">Demo video · replace in dashboard</span></div>
</div></section>

<section class="section" data-section="home.process"><div class="wrap">
<div class="sec-head">{E('span','home.process.eyebrow','How we work','eyebrow')}{E('h2','home.process.title','Four clear steps from idea to handover')}</div>
<div class="steps">{stp}</div><p style="margin-top:24px"><a class="link-arrow" href="{L(root,'process')}">Our process in detail</a></p></div></section>

<section class="section dark" data-section="home.why"><div class="wrap">
<div class="sec-head">{E('span','home.why.eyebrow','Why clients choose us','eyebrow')}{E('h2','home.why.title','Craft you can see, a process you can trust')}</div>
<div class="why-grid">{why}</div></div></section>

<section class="section sand pattern-jali" data-section="home.areas"><div class="wrap two-col">
<div>{E('span','home.areas.eyebrow','Service areas','eyebrow')}{E('h2','home.areas.title','Interiors across <span data-bind="city">'+esc(B['city'])+'</span>')}{E('p','home.areas.text','We work across the city and nearby areas. Not listed? Message us, we often travel for larger projects.','lead')}</div>
<ul class="chips" data-bind-list="areas">{areas}</ul></div></section>

<section class="section" data-section="home.testimonials"><div class="wrap">
<div class="sec-head">{E('span','home.testimonials.eyebrow','Client stories','eyebrow')}{E('h2','home.testimonials.title','What our clients say')}<p class="notice" data-sample-note>These are sample testimonials for the demo. Replace them with real client reviews from the dashboard.</p></div>
<div class="t-track" tabindex="0" aria-label="Testimonials, scroll sideways">{tst}</div></div></section>

<section class="section sand" data-section="home.pricing"><div class="wrap">
<div class="sec-head center">{E('span','home.pricing.eyebrow','Packages','eyebrow')}{E('h2','home.pricing.title','Indicative starting prices')}{E('p','home.pricing.text','Every home is different. These starting points help you plan; your final quote is itemised after a site visit.','lead')}</div>
<div class="price-grid">{pr}</div><p class="price-note" data-e="home.pricing.note">Prices are indicative, exclusive of civil work, appliances and GST, and depend on size, materials and finishes.</p></div></section>

<section class="section" data-section="home.faq"><div class="wrap">
<div class="sec-head">{E('span','home.faq.eyebrow','FAQ','eyebrow')}{E('h2','home.faq.title','Questions about your interior project')}</div>
{faq_html('home',HOME_FAQ)}<p style="margin-top:22px"><a class="link-arrow" href="{L(root,'faq')}">More questions answered</a></p></div></section>

<section class="section" data-section="home.instagram" style="padding-top:0"><div class="wrap">
<div class="sec-head center">{E('span','home.ig.eyebrow','Follow along','eyebrow')}{E('h2','home.ig.title','Fresh from site, every week')}</div>
<div class="insta">{ins}</div></div></section>

<section class="section sand" data-section="home.contact" id="enquiry"><div class="wrap contact-grid">
<div class="card">{E('span','home.contact.eyebrow','Book a consultation','eyebrow')}{E('h2','home.contact.title','Tell us about your space')}{contact_form(root,'home')}</div>
<div>{E('h3','home.contact.side','Prefer to talk?')}<ul class="info-list" style="margin-bottom:22px"><li><span class="ic">{icon('phone')}</span><div><small>Call</small><a data-link="tel" href="tel:{B['phone'].replace(' ','')}" data-bind="phone">{esc(B['phone'])}</a></div></li><li><span class="ic">{icon('wa')}</span><div><small>WhatsApp</small><a data-link="wa" href="https://wa.me/{B['whatsapp']}" target="_blank" rel="noopener">Chat with a designer</a></div></li><li><span class="ic">{icon('mail')}</span><div><small>Email</small><a data-link="mailto" href="mailto:{B['email']}" data-bind="email">{esc(B['email'])}</a></div></li><li><span class="ic">{icon('clock')}</span><div><small>Hours</small><span data-bind="hours">Mon–Sat, 9:30 AM – 7:30 PM</span></div></li></ul>
<div class="map" data-map><div class="map-load"><p>Loading map… <a data-link="maps" href="#" target="_blank" rel="noopener">Open in Google Maps</a></p></div></div></div>
</div></section>
'''

ALL_SERVICES=[('home-interior',s[0],s[1]) for s in HOME]+[('office-interior',s[0],s[1]) for s in WORKS]+[('commercial-interior',s[0],s[1]) for s in WORKS]
def contact_form(root,pid):
    opts=''.join(f'<option>{esc(n)} ({g.split("-")[0].title()})</option>' for g,s,n in ALL_SERVICES)
    return f'''<form class="form" data-wa-form novalidate>
<div class="row"><div class="field"><label for="{pid}-name">Your name</label><input id="{pid}-name" name="name" autocomplete="name" required maxlength="80"></div>
<div class="field"><label for="{pid}-phone">Phone number</label><input id="{pid}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="16" pattern="[0-9+ -]{{8,16}}"></div></div>
<div class="row"><div class="field"><label for="{pid}-service">Service needed</label><select id="{pid}-service" name="service"><option value="">Choose a service</option>{opts}</select></div>
<div class="field"><label for="{pid}-date">Preferred visit date</label><input id="{pid}-date" name="date" type="date"></div></div>
<div class="field"><label for="{pid}-loc">Location / area</label><input id="{pid}-loc" name="location" autocomplete="address-level2" maxlength="80"></div>
<div class="field"><label for="{pid}-msg">Tell us about your project</label><textarea id="{pid}-msg" name="message" maxlength="800" placeholder="e.g. 2BHK, new flat, need kitchen and wardrobes"></textarea></div>
<button class="btn btn-wa" type="submit">{icon('wa')}Send enquiry on WhatsApp</button>
<p class="form-note">Your details open in WhatsApp as a message to us. Nothing is stored on this website.</p>
<p class="form-msg" role="status" aria-live="polite"></p></form>'''

# ================= BUILD =================
def build():
    if os.path.exists(OUT+'/index.html'): pass
    reg('home','','Home','Main')
    page('home','','Home',f'{B["name"]} designs modular kitchens, wardrobes, home, office and commercial interiors in {B["city"]}, Tamil Nadu. Book a free design consultation.',home_body,faqs=HOME_FAQ,og_img='living-sunny-tan')

    # ABOUT
    def about(root):
        pid='about'
        vals=[('home','People first','We design around routines, rituals and the way your family uses each room.'),('shield','Honest materials','We specify what goes into your home and write it into the quote.'),('clock','Respect for time','Clear milestones, regular updates and on-site supervision.')]
        v=''.join(f'<li><span class="ic">{icon(i)}</span><div><strong data-e="about.v{n}.t">{t}</strong><p data-e="about.v{n}.d" style="margin:0">{d}</p></div></li>' for n,(i,t,d) in enumerate(vals))
        return page_hero(root,pid,[('About Us','about')],'Designing calm, useful, beautiful spaces','A small, hands-on studio for homes, offices and commercial spaces.','living-neutral-round')+f'''
<section class="section" data-section="about.story"><div class="wrap two-col"><div class="img-frame reveal">{pic('kitchen-oak-island',root,ekey='about.story.img')}</div>
<div>{E('span','about.story.eyebrow','Our story','eyebrow')}{E('h2','about.story.title','A studio built on listening')}{E('p','about.story.p1','<span data-bind="name">'+esc(B['name'])+'</span> is an interior design and execution studio based in <span data-bind="city">'+esc(B['city'])+'</span>. We bring designers, carpenters, electricians and painters together under one plan, so that what you approve in 3D is what you get on site.')}{E('p','about.story.p2','Edit this paragraph from the dashboard to share your founding story, your team and what makes your studio different. Avoid claims you cannot support, such as awards or years in business, unless they are true.')}</div></div></section>
<section class="section sand" data-section="about.values"><div class="wrap"><div class="sec-head">{E('span','about.values.eyebrow','What we value','eyebrow')}{E('h2','about.values.title','Principles behind every project')}</div><ul class="info-list" style="max-width:760px">{v}</ul></div></section>
<section class="section" data-section="about.team"><div class="wrap"><div class="sec-head">{E('span','about.team.eyebrow','Our lead','eyebrow')}{E('h2','about.team.title','Meet the person behind the studio')}</div><div class="card" style="max-width:760px;display:flex;gap:20px;align-items:center;flex-wrap:wrap"><span class="avatar" style="width:84px;height:84px;font-size:1.6rem" data-e-img="about.team.photo">AD</span><div><strong data-bind="owner" style="font-size:1.2rem">[Founder / Lead Designer Name]</strong><p style="margin:4px 0 0" data-e="about.team.bio">Add a short bio, qualifications and design philosophy from the dashboard.</p></div></div></div></section>
'''+cta(root,pid)
    reg('about','about','About Us','Main'); page('about','about','About Us',f'Learn about {B["name"]}, an interior design and execution studio in {B["city"]} for homes, offices and commercial spaces.',about,crumbs=[('About Us','about')])

    # SERVICE HUBS + DETAIL
    for gi,(g,gname,gicon,items,feat) in enumerate(GROUPS):
        ctx = None if g=='home-interior' else (OFFICE_CTX if g=='office-interior' else COM_CTX)
        def hub(root,g=g,gname=gname,items=items,feat=feat,ctx=ctx):
            pid=g
            cards=''
            for i,s in enumerate(items):
                k=pick(s[3],1,i+gi)[0]
                cards+=f'<a class="svc-card reveal" href="{L(root,g+"/"+s[0])}">{pic(k,root)}<div class="b"><h3>{esc(s[1])}</h3><p>{esc(s[4])}</p><span class="link-arrow">View service</span></div></a>'
            intro={'home-interior':'Complete home interiors, room by room or all at once: kitchens, wardrobes, living, bedrooms, bathrooms and the services that tie them together.',
                   'office-interior':'Workspaces that help teams focus and collaborate, delivered turnkey: glazing, ceilings, flooring, lighting, HVAC, security and AV.',
                   'commercial-interior':'Showrooms, cafés, clinics, gyms and retail spaces designed to welcome customers and stand up to daily use.'}[g]
            return page_hero(root,pid,[(gname,g)],gname+' in '+B['city'],intro,GROUP_IMG[g])+f'<section class="section" data-section="{pid}.list"><div class="wrap"><div class="sec-head">{E("span",pid+".list.eyebrow","Services","eyebrow")}{E("h2",pid+".list.title","Everything under one roof")}</div><div class="svc-grid">{cards}</div></div></section>'+cta(root,pid)
        reg(g,g,gname,gname)
        page(g,g,f'{gname} Services in {B["city"]}',{'home-interior':f'Home interior design in {B["city"]}: modular kitchens, wardrobes, TV units, living rooms, bedrooms, bathrooms, painting and more.','office-interior':f'Office interior fit-outs in {B["city"]}: glazing, false ceilings, flooring, CCTV, access control, HVAC, partitions, lighting and AV.','commercial-interior':f'Commercial interiors in {B["city"]} for showrooms, cafés, clinics and retail: ceilings, flooring, glazing, lighting, security and fire safety.'}[g],hub,crumbs=[(gname,g)],og_img=GROUP_IMG[g],hub=g)
        for si,s in enumerate(items):
            slug,name,ic,cats,short,intro,incl=s[:7]
            faqs=s[7] if ctx is None else [(q.replace('?',f' for {ctx["where"].split(",")[0]}?') if i==0 else q,a) for i,(q,a) in enumerate([( f'What does {name} include?',f'Our {name} scope covers '+', '.join(x.lower() for x in incl[:3])+', and more, tailored to your site.')])]+ctx['faqs'][:2]
            path=g+'/'+slug
            imgs=pick(cats,6,si*2+gi)
            def detail(root,g=g,gname=gname,slug=slug,name=name,ic=ic,short=short,intro=intro,incl=incl,faqs=faqs,imgs=imgs,items=items,ctx=ctx,si=si):
                pid=f'{g}.{slug}'
                ctxline='' if ctx is None else f'<p data-e="{pid}.ctx">For {ctx["where"]}, we plan {name} work around how {ctx["who"]} use the space, working hours, safety rules and building guidelines, so the result looks premium and performs every day.</p>'
                inc=''.join(f'<li>{icon("check")}<span data-e="{pid}.inc{i}">{esc(x)}</span></li>' for i,x in enumerate(incl))
                rel_items=[x for x in items if x[0]!=slug][si%5: si%5+6] or [x for x in items if x[0]!=slug][:6]
                rel=''.join(f'<li><a href="{L(root,g+"/"+x[0])}">{icon(x[2])}{esc(x[1])}</a></li>' for x in rel_items)
                proc=[('Site visit','Measurements, photos and a conversation about needs and budget.'),('Design & quote','Drawings, material options and an itemised quote.'),('Execution','Scheduled work with a site supervisor and regular updates.'),('Handover','Quality checks, cleaning and a walkthrough.')]
                pr=''.join(f'<article class="step">{E("h3",f"{pid}.s{i}.t",t)}{E("p",f"{pid}.s{i}.d",d)}</article>' for i,(t,d) in enumerate(proc))
                return page_hero(root,pid,[(gname,g),(name,g+'/'+slug)],name+(' for '+('Offices' if g=='office-interior' else 'Commercial Spaces') if ctx else ''),short,imgs[0])+f'''
<section class="section" data-section="{pid}.intro"><div class="wrap two-col"><div>{E('span',pid+'.intro.eyebrow',gname,'eyebrow')}{E('h2',pid+'.intro.title','About our '+name+' service')}{E('p',pid+'.intro.p',esc(intro),'lead')}{ctxline}<a class="btn btn-primary" href="{L(root,'contact')}#enquiry">Get a quote for {esc(name)}</a></div><div class="img-frame reveal">{pic(imgs[1],root,ekey=pid+'.intro.img')}</div></div></section>
<section class="section sand" data-section="{pid}.includes"><div class="wrap"><div class="sec-head">{E('span',pid+'.inc.eyebrow','Scope','eyebrow')}{E('h2',pid+'.inc.title','What is included')}</div><ul class="incl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))">{inc}</ul></div></section>
<section class="section" data-section="{pid}.gallery"><div class="wrap"><div class="sec-head">{E('span',pid+'.gal.eyebrow','Inspiration','eyebrow')}{E('h2',pid+'.gal.title',esc(name)+' ideas')}</div>{gallery_grid(root,imgs[2:6] if len(set(imgs[2:6]))>1 else imgs,pid,cls_cycle=False)}</div></section>
<section class="section sand" data-section="{pid}.process"><div class="wrap"><div class="sec-head">{E('h2',pid+'.proc.title','How the work happens')}</div><div class="steps">{pr}</div></div></section>
<section class="section" data-section="{pid}.faq"><div class="wrap"><div class="sec-head">{E('h2',pid+'.faq.title',esc(name)+': common questions')}</div>{faq_html(pid,faqs)}</div></section>
<section class="section sand" data-section="{pid}.related"><div class="wrap"><div class="sec-head">{E('h2',pid+'.rel.title','Related services')}</div><ul class="related">{rel}</ul></div></section>
'''+cta(root,pid)
            reg(f'{g}/{slug}',path,name,gname)
            desc=f'{name} {"for homes" if ctx is None else ("for offices" if g=="office-interior" else "for shops, showrooms and clinics")} in {B["city"]} by {B["name"]}. {short}'
            page(f'{g}/{slug}',path,f'{name} {"" if ctx is None else ("– Office " if g=="office-interior" else "– Commercial ")}in {B["city"]}'.replace('  ',' '),desc[:158],detail,crumbs=[(gname,g),(name,path)],faqs=faqs,og_img=imgs[0],hub=g)

    # PROJECTS
    projects=[('Warm contemporary 3BHK','Velachery','living-sunny-tan',['living-sunny-tan','kitchen-oak-island','bed-sage']),('Compact 2BHK makeover','Anna Nagar','living-blue-sofa',['living-blue-sofa','kitchen-compact-l','bed-white-classic']),('Villa with garden views','ECR','ext-tree-house',['ext-tree-house','living-panoramic','bath-freestanding']),('Tech startup office','OMR','office-cafe-floor',['office-cafe-floor','office-huddle','conference-modern']),('Neighbourhood café','Adyar','cafe-seating',['cafe-seating','cafe-counter','cafe-sign']),('Boutique fitness studio','Porur','gym-dark',['gym-dark','gym-bright','gym-dumbbells']),('Family home with pooja room','T. Nagar','pooja-mandap',['pooja-mandap','dining-green-chairs','living-coffered']),('Dental clinic fit-out','Tambaram','clinic-dental',['clinic-dental','office-bright-lobby','floor-marble-doors']),('Apparel showroom','Anna Nagar','shop-apparel',['shop-apparel','pendant-modern','wood-ceiling-hall'])]
    def proj(root):
        pid='projects'
        cards=''
        for i,(t,loc,hero,gal) in enumerate(projects):
            cards+=f'<article class="svc-card reveal"><button class="g-item shield" type="button" data-full="{root}assets/images/{hero}-d.webp" aria-label="View larger: {esc(t)}">{pic(hero,root,ekey=f"projects.p{i}.img")}</button><div class="b"><h3 data-e="projects.p{i}.t">{esc(t)}</h3><p data-e="projects.p{i}.loc">{esc(loc)}, <span data-bind="city">{esc(B["city"])}</span></p></div></article>'
        return page_hero(root,pid,[('Projects','projects')],'Projects','A showcase of the kinds of spaces we design and build.','office-cafe-floor')+f'<section class="section" data-section="projects.list"><div class="wrap"><h2 class="sr-only">Project showcase</h2><p class="notice" style="margin-bottom:24px">Demo showcase: photos are licensed stock images. Replace them with your completed projects from the dashboard.</p><div class="svc-grid" data-gallery>{cards}</div></div></section>'+cta(root,pid)
    reg('projects','projects','Projects','Main'); page('projects','projects','Projects',f'Explore home, office and commercial interior projects by {B["name"]} across {B["city"]}.',proj,crumbs=[('Projects','projects')],og_img='office-cafe-floor')

    # GALLERY
    def gal(root):
        pid='gallery'
        keys=[k for k,_,_,_,_ in CATALOG]
        tabs=[('all','All'),('kitchen','Kitchens'),('living','Living'),('bedroom','Bedrooms'),('pooja','Pooja'),('wardrobe','Wardrobes'),('bathroom','Bathrooms'),('office','Office'),('commercial','Commercial'),('outdoor','Exteriors')]
        tabh=''.join(f'<button class="tab" type="button" data-filter="{k}" aria-pressed="{"true" if k=="all" else "false"}">{n}</button>' for k,n in tabs)
        return page_hero(root,pid,[('Gallery','gallery')],'Gallery','Browse ideas by room and space type. Tap any photo to view it larger.')+f'<section class="section" data-section="gallery.grid" style="padding-top:40px"><div class="wrap"><div class="tabs" role="group" aria-label="Filter gallery">{tabh}</div>{gallery_grid(root,keys,"gallery")}</div></section>'+cta(root,pid)
    reg('gallery','gallery','Gallery','Main'); page('gallery','gallery','Interior Design Gallery',f'Interior design gallery: kitchens, living rooms, bedrooms, pooja units, offices and commercial spaces by {B["name"]}.',gal,crumbs=[('Gallery','gallery')])

    # PORTFOLIO
    def port(root):
        pid='portfolio'
        cards=''.join(f'<a class="svc-card reveal" href="{L(root,"portfolio/"+s)}">{pic(by_cat(*c)[0],root)}<div class="b"><h3>{esc(n)}</h3><p>{len(by_cat(*c))} photos</p><span class="link-arrow">Open</span></div></a>' for s,n,c in PORTFOLIO)
        return page_hero(root,pid,[('Portfolio','portfolio')],'Portfolio','Curated collections by category.','kitchen-marble-island')+f'<section class="section" data-section="portfolio.list"><div class="wrap"><h2 class="sr-only">Portfolio collections</h2><div class="svc-grid">{cards}</div></div></section>'+cta(root,pid)
    reg('portfolio','portfolio','Portfolio','Portfolio'); page('portfolio','portfolio','Portfolio',f'Portfolio of modular kitchens, pooja shelves, wardrobes, living spaces, bedrooms and offices by {B["name"]}.',port,crumbs=[('Portfolio','portfolio')],og_img='kitchen-marble-island')
    for s,n,c in PORTFOLIO:
        def pc(root,s=s,n=n,c=c):
            pid='portfolio.'+s
            keys=by_cat(*c)
            note='' if s!='wardrobes' else '<p class="notice" style="margin-bottom:20px">This collection includes bedroom photos where wardrobes are part of the room design.</p>'
            return page_hero(root,pid,[('Portfolio','portfolio'),(n,'portfolio/'+s)],n,f'{n} designs and ideas. Tap any photo to view it larger.',keys[0])+f'<section class="section" data-section="{pid}.grid"><div class="wrap">{note}{gallery_grid(root,keys,pid)}</div></section>'+cta(root,pid)
        reg('portfolio/'+s,'portfolio/'+s,n,'Portfolio'); page('portfolio/'+s,'portfolio/'+s,f'{n} Portfolio',f'{n} portfolio by {B["name"]}, {B["city"]}: real design ideas with materials and finishes suited to Indian homes and businesses.',pc,crumbs=[('Portfolio','portfolio'),(n,'portfolio/'+s)],og_img=by_cat(*c)[0])

    # PROCESS
    def process(root):
        pid='process'
        st=[('measure','1. Discovery & site visit','We visit, measure, photograph and discuss how you use the space, your style and your budget.'),('plan','2. Space planning','2D layouts with furniture, storage and circulation. We refine until the plan works.'),('cube','3. 3D design & materials','Realistic 3D views with laminates, colours, hardware and lighting. You approve before production.'),('rupee','4. Itemised quote & agreement','A clear quote with brands, sizes and milestones, signed before work begins.'),('factory','5. Production','Modular units are cut, edge-banded and assembled in a factory for precision.'),('tools','6. Site work','Electrical, false ceiling, painting and civil changes, supervised and scheduled.'),('key','7. Installation','Units are installed, aligned and finished. Hardware is tested.'),('check','8. Handover & care','Deep cleaning, a final walkthrough, warranty documents and care tips.')]
        cards=''.join(f'<article class="step reveal"><div class="ic">{icon(i)}</div>{E("h3",f"process.s{n}.t",t)}{E("p",f"process.s{n}.d",d)}</article>' for n,(i,t,d) in enumerate(st))
        return page_hero(root,pid,[('Our Process','process')],'Our process','Eight steps, one accountable team, no surprises.','kitchen-grey-counter')+f'<section class="section" data-section="process.steps"><div class="wrap"><h2 class="sr-only">Process steps</h2><div class="steps">{cards}</div></div></section>'+cta(root,pid)
    reg('process','process','Our Process','Main'); page('process','process','Our Design Process',f'How {B["name"]} delivers interiors: site visit, space planning, 3D design, itemised quote, factory production, installation and handover.',process,crumbs=[('Our Process','process')],og_img='kitchen-grey-counter')

    # TESTIMONIALS
    def testi(root):
        pid='testimonials'
        items=[('Priya & Karthik','3BHK, Velachery','The kitchen layout works exactly the way we cook.'),('Anand R.','Office, Guindy','Planned around our working hours, so there was almost no downtime.'),('Meena S.','2BHK, Anna Nagar','The pooja corner is now the most beautiful part of our home.'),('Farhan M.','Café, Adyar','Customers keep complimenting the lighting and seating.'),('Lakshmi V.','Villa, ECR','Clear quotes and regular updates from start to finish.'),('Dr. Ramesh','Clinic, Tambaram','Easy-to-clean surfaces and a calm waiting area, just what we needed.')]
        c=''.join(f'<article class="t-card"><span class="sample-flag">Sample review</span><blockquote data-e="testimonials.t{n}.q">“{esc(q)}”</blockquote><div class="who"><span class="avatar" data-e-img="testimonials.t{n}.photo">{"".join(w[0] for w in nm.split()[:2])}</span><div><strong data-e="testimonials.t{n}.name">{esc(nm)}</strong><span data-e="testimonials.t{n}.meta">{esc(m)}</span></div></div></article>' for n,(nm,m,q) in enumerate(items))
        return page_hero(root,pid,[('Testimonials','testimonials')],'Client testimonials','Words from the people we have designed for.')+f'<section class="section" data-section="testimonials.list"><div class="wrap"><p class="notice" style="margin-bottom:24px">All testimonials shown are clearly marked samples for this demo. Replace them with genuine client reviews and photos (with permission) from the dashboard.</p><div class="svc-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">{c}</div><div class="reel" style="margin-top:28px" data-yt="{B["youtube_reel"]}">{pic("living-neutral-round",root,ekey="testimonials.video.poster")}<button class="reel-play" type="button" aria-label="Play video testimonial">{icon("play","icon")}</button><span class="reel-note">Video testimonial · demo</span></div></div></section>'+cta(root,pid)
    reg('testimonials','testimonials','Testimonials','Main'); page('testimonials','testimonials','Testimonials',f'Client testimonials for {B["name"]} home, office and commercial interior projects.',testi,crumbs=[('Testimonials','testimonials')])

    # FAQ page
    ALLFAQ=HOME_FAQ+[('Do you offer EMI or staged payments?','Payments are milestone-based. Ask us about any financing options available at the time of booking.'),('Can I supply my own materials?','Yes, though warranty may then cover workmanship only. We will explain the trade-offs.'),('Do you handle civil changes?','Yes, minor civil work like wall openings, tiling and plumbing is coordinated by our team.'),('What happens after handover?','You receive care instructions and warranty documents. Contact us any time for service.')]
    def faqp(root):
        return page_hero(root,'faq',[('FAQ','faq')],'Frequently asked questions','Straight answers about cost, time, materials and process.')+f'<section class="section" data-section="faq.list"><div class="wrap">{faq_html("faq",ALLFAQ)}</div></section>'+cta(root,'faq')
    reg('faq','faq','FAQ','Main'); page('faq','faq','Interior Design FAQ',f'Answers about interior design costs, timelines, materials, warranty and payments with {B["name"]} in {B["city"]}.',faqp,crumbs=[('FAQ','faq')],faqs=ALLFAQ)

    # PRICING
    def pricing(root):
        rows=[('Modular kitchen (L-shape, 10 ft)','₹1.6L onwards'),('Wardrobe with loft (per sq ft)','₹1,450 onwards'),('TV unit with panelling','₹45,000 onwards'),('False ceiling, gypsum (per sq ft)','₹95 onwards'),('Interior painting (per sq ft)','₹18 onwards'),('Pooja unit','₹38,000 onwards')]
        t=''.join(f'<li style="display:flex;justify-content:space-between;gap:12px;padding:16px;border-bottom:1px solid var(--c-line)"><span data-e="pricing.r{i}.n">{n}</span><strong data-e="pricing.r{i}.v">{v}</strong></li>' for i,(n,v) in enumerate(rows))
        return page_hero(root,'pricing',[('Pricing','pricing')],'Pricing & packages','Indicative starting prices to help you plan.')+f'<section class="section" data-section="pricing.table"><div class="wrap"><div class="card" style="max-width:820px"><ul style="list-style:none;padding:0;margin:0">{t}</ul><p class="price-note" style="text-align:left">Indicative prices for planning only. Final pricing depends on size, materials, hardware and site conditions, and is shared as an itemised quote. GST extra.</p></div></div></section>'+cta(root,'pricing')
    reg('pricing','pricing','Pricing','Main'); page('pricing','pricing','Interior Design Pricing',f'Indicative interior design prices in {B["city"]}: modular kitchens, wardrobes, TV units, false ceilings, painting and pooja units.',pricing,crumbs=[('Pricing','pricing')])

    # CONTACT
    def contact(root):
        return page_hero(root,'contact',[('Contact Us','contact')],'Let us talk about your space','Call, WhatsApp, email or send an enquiry. We usually reply within a working day.')+f'''<section class="section" data-section="contact.main" id="enquiry"><div class="wrap contact-grid"><div class="card">{E('h2','contact.form.title','Send an enquiry')}{contact_form(root,'contact')}</div>
<div><ul class="info-list"><li><span class="ic">{icon('pin')}</span><div><small>Studio</small><span data-bind="address">{esc(B['address'])}</span><br><a data-link="maps" href="#" target="_blank" rel="noopener">Get directions</a></div></li><li><span class="ic">{icon('phone')}</span><div><small>Call</small><a data-link="tel" href="tel:{B['phone'].replace(' ','')}" data-bind="phone">{esc(B['phone'])}</a></div></li><li><span class="ic">{icon('wa')}</span><div><small>WhatsApp</small><a data-link="wa" href="https://wa.me/{B['whatsapp']}" target="_blank" rel="noopener">Message us</a></div></li><li><span class="ic">{icon('mail')}</span><div><small>Email</small><a data-link="mailto" href="mailto:{B['email']}" data-bind="email">{esc(B['email'])}</a></div></li><li><span class="ic">{icon('clock')}</span><div><small>Hours</small><span data-bind="hours">Mon–Sat, 9:30 AM – 7:30 PM</span></div></li></ul></div></div></section>'''+map_section(root,'contact')
    reg('contact','contact','Contact Us','Main'); page('contact','contact','Contact Us',f'Contact {B["name"]} in {B["city"]}: call, WhatsApp, email, enquiry form and studio location on Google Maps.',contact,crumbs=[('Contact Us','contact')])

    # LEGAL
    from legal import LEGAL
    for slug,title,desc,sections in LEGAL:
        def lp(root,slug=slug,title=title,sections=sections):
            body=''.join(f'<h2 data-e="{slug}.h{i}">{esc(h)}</h2>'+''.join(f'<p data-e="{slug}.p{i}_{j}">{p}</p>' for j,p in enumerate(ps)) for i,(h,ps) in enumerate(sections))
            return page_hero(root,slug,[(title,slug)],title,'Last updated: [DATE]. Please review this template with a legal professional before publishing.')+f'<section class="section" data-section="{slug}.body"><div class="wrap prose">{body}</div></section>'
        reg(slug,slug,title,'Legal'); page(slug,slug,title,desc,lp,crumbs=[(title,slug)])

    # SITEMAP page
    def smap(root):
        groups={}
        for p in PAGES: groups.setdefault(p['group'],[]).append(p)
        groups.setdefault('Legal',[]).append(dict(id='sitemap',path='sitemap',title='Sitemap',group='Legal'))
        cols=''.join(f'<div><h2 style="font-size:1.3rem">{esc(g)}</h2><ul>'+''.join(f'<li data-page="{p["id"]}"><a href="{L(root,p["path"])}">{esc(p["title"])}</a></li>' for p in ps)+'</ul></div>' for g,ps in groups.items())
        return page_hero(root,'sitemap',[('Sitemap','sitemap')],'Sitemap','Every page on this website.')+f'<section class="section" data-section="sitemap.list"><div class="wrap sitemap-cols">{cols}</div></section>'
    page('sitemap','sitemap','Sitemap',f'Sitemap of {B["name"]}: all home, office and commercial interior service pages, portfolio, projects and policies.',smap,crumbs=[('Sitemap','sitemap')])
    reg('sitemap','sitemap','Sitemap','Legal')

    # 404
    def nf(root):
        return f'<section class="page-hero plain"><div class="wrap"><h1>Page not found</h1><p class="lead">The page you are looking for has moved or does not exist.</p><p><a class="btn btn-primary" href="{L(root,"")}">Back to home</a> <a class="btn btn-ghost" href="{L(root,"sitemap")}">View sitemap</a></p></div></section>'
    page('404','__404tmp','Page not found','This page could not be found.',nf,noindex=True)
    # 404 must sit at root with absolute-ish paths: GitHub Pages serves it at any depth, so use base from config at runtime
    s=open(OUT+'/__404tmp/index.html').read().replace('data-root="../"','data-root="" data-404="1"').replace('="../','="')
    open(OUT+'/404.html','w').write(s); shutil.rmtree(OUT+'/__404tmp')

    # data files
    os.makedirs(OUT+'/data',exist_ok=True)
    json.dump(PAGES,open(OUT+'/data/pages.json','w'),indent=1)
    svc=[dict(group=g,slug=s[0],name=s[1],icon=s[2],summary=s[4],description=s[5],includes=s[6],url=f'{g}/{s[0]}/') for g,_,_,items,_ in GROUPS for s in items]
    json.dump(svc,open(OUT+'/data/services.json','w'),indent=1,ensure_ascii=False)
    # sitemap.xml
    urls=''.join(f'<url><loc>{SITE_URL}{p["path"]+"/" if p["path"] else ""}</loc><changefreq>monthly</changefreq><priority>{"1.0" if p["path"]=="" else "0.7"}</priority></url>' for p in PAGES)
    open(OUT+'/sitemap.xml','w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    open(OUT+'/robots.txt','w').write(f'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /data/\n\n# Ask AI crawlers not to collect content\nUser-agent: GPTBot\nDisallow: /\nUser-agent: CCBot\nDisallow: /\nUser-agent: Google-Extended\nDisallow: /\nUser-agent: anthropic-ai\nDisallow: /\nUser-agent: ClaudeBot\nDisallow: /\nUser-agent: Bytespider\nDisallow: /\nUser-agent: PerplexityBot\nDisallow: /\n\nSitemap: {SITE_URL}sitemap.xml\n')
    open(OUT+'/.nojekyll','w').write('')
    print('pages',len(PAGES))
build()
