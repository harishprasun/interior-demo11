import hashlib, json, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from catalog import CATALOG
OUT=sys.argv[1]
cols=['slug','active','expires_on','business_name','tagline','owner','phone','whatsapp','email','address','city','state','areas','hours','maps_url','maps_query','facebook','instagram','youtube','pinterest','linkedin','showreel_youtube_id','primary_color','accent_color','dark_color','background_color','sand_color','ink_color','font_heading','font_body','visible_pages','hidden_sections','stat_1_value','stat_1_label','stat_2_value','stat_2_label','stat_3_value','stat_3_label','stat_4_value','stat_4_label','plan_images','plan_videos','plan_storage_mb','admin_password_sha256','notes']
def hp(slug,pw): return hashlib.sha256(f'{slug}:{pw}'.encode()).hexdigest()
T=[
 dict(slug='aaranya-demo',pw='Aaranya@2026',active='yes',expires_on='',business_name='Aaranya Interiors',tagline='Interiors shaped around how you live',owner='[Founder / Lead Designer Name]',phone='+91 90000 00000',whatsapp='919000000000',email='hello@example.com',address='[Your street address], Chennai, Tamil Nadu 600001',city='Chennai',state='Tamil Nadu',areas='Anna Nagar, Velachery, Adyar, T. Nagar, OMR, Porur, Tambaram, ECR',hours='Mon–Sat, 9:30 AM – 7:30 PM',maps_url='https://www.google.com/maps/search/?api=1&query=Chennai+Tamil+Nadu',maps_query='Chennai, Tamil Nadu',facebook='https://www.facebook.com/',instagram='https://www.instagram.com/',youtube='https://www.youtube.com/',pinterest='https://www.pinterest.com/',linkedin='https://www.linkedin.com/',showreel_youtube_id='3vsHNdE2LH0',primary_color='#c8642a',accent_color='#b08d57',dark_color='#1b1915',background_color='#faf7f2',sand_color='#f1ebe2',ink_color='#1e1b18',font_heading='Playfair Display',font_body='Poppins',visible_pages='all',hidden_sections='',plan_images=200,plan_videos=30,plan_storage_mb=1024,notes='Default demo. SAMPLE contact details.'),
 dict(slug='greenleaf-k7p2',pw='Greenleaf@2026',active='yes',expires_on='2027-12-31',business_name='Greenleaf Interiors',tagline='Calm, natural interiors for modern families',owner='[Owner Name]',phone='+91 90000 11111',whatsapp='919000011111',email='studio@example.com',address='[Street address], R.S. Puram, Coimbatore, Tamil Nadu 641002',city='Coimbatore',state='Tamil Nadu',areas='R.S. Puram, Peelamedu, Saibaba Colony, Gandhipuram, Saravanampatti, Vadavalli',hours='Mon–Sat, 10 AM – 7 PM',maps_url='https://www.google.com/maps/search/?api=1&query=RS+Puram+Coimbatore',maps_query='R.S. Puram, Coimbatore',facebook='https://www.facebook.com/',instagram='https://www.instagram.com/',youtube='',pinterest='',linkedin='',showreel_youtube_id='',primary_color='#1f6f6b',accent_color='#c9a46a',dark_color='#102624',background_color='#f7f5f0',sand_color='#ece6da',ink_color='#14201f',font_heading='Cormorant Garamond',font_body='Manrope',visible_pages='all',hidden_sections='',stat_1_value='Free',stat_1_label='Site visit',stat_2_value='10 yr',stat_2_label='Hardware warranty*',plan_images=200,plan_videos=30,plan_storage_mb=1024,notes='SAMPLE customer for multi-tenant demo.'),
 dict(slug='vastu-homes-m4x9',pw='VastuHomes@2026',active='yes',expires_on='',business_name='Vastu Homes & Interiors',tagline='Traditional warmth, modern comfort',owner='[Owner Name]',phone='+91 90000 22222',whatsapp='919000022222',email='contact@example.com',address='[Street address], Anna Nagar, Madurai, Tamil Nadu 625020',city='Madurai',state='Tamil Nadu',areas='Anna Nagar, K.K. Nagar, Tallakulam, Thirunagar, Pasumalai',hours='All days, 9 AM – 8 PM',maps_url='https://www.google.com/maps/search/?api=1&query=Anna+Nagar+Madurai',maps_query='Anna Nagar, Madurai',facebook='https://www.facebook.com/',instagram='https://www.instagram.com/',youtube='https://www.youtube.com/',pinterest='',linkedin='',showreel_youtube_id='',primary_color='#7a1f2b',accent_color='#c8a24a',dark_color='#1d1012',background_color='#fbf7f2',sand_color='#f2e8dc',ink_color='#221416',font_heading='Marcellus',font_body='Jost',visible_pages='about, home-interior, home-interior/modular-kitchen-design, home-interior/wardrobes-and-loft, home-interior/tv-unit, home-interior/bed-room-interior, projects, gallery, contact',hidden_sections='home.pricing',plan_images=200,plan_videos=30,plan_storage_mb=1024,notes='SAMPLE: shows demo menu control (only some pages in the menu) and a hidden section.'),
 dict(slug='paused-demo-x1',pw='Paused@2026',active='no',business_name='Paused Demo',city='Trichy',state='Tamil Nadu',notes='SAMPLE: active=no shows the "paused" screen.'),
]
wb=Workbook(); ws=wb.active; ws.title='Customers'
ws.append(cols)
for c in ws[1]: c.font=Font(bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor='1B1915'); c.alignment=Alignment(wrap_text=True,vertical='top')
for t in T:
    t=dict(t); pw=t.pop('pw'); t['admin_password_sha256']=hp(t['slug'],pw)
    ws.append([t.get(c,'') for c in cols])
ws.freeze_panes='B2'
for i,c in enumerate(cols): ws.column_dimensions[ws.cell(1,i+1).column_letter].width=max(14,min(40,len(c)+4))
dv=DataValidation(type='list',formula1='"yes,no"',allow_blank=True); ws.add_data_validation(dv); dv.add('B2:B500')
# Pages sheet
ps=wb.create_sheet('Pages'); ps.append(['page id (use in visible_pages)','title','group'])
for p in json.load(open(OUT+'/data/pages.json')): ps.append([p['id'],p['title'],p['group']])
ps.column_dimensions['A'].width=55; ps.column_dimensions['B'].width=40; ps.column_dimensions['C'].width=22
for c in ps[1]: c.font=Font(bold=True)
# Sections sheet
import re,glob
secs=set()
for f in glob.glob(OUT+'/**/index.html',recursive=True):
    secs.update(re.findall(r'data-section="([^"]+)"',open(f).read()))
ss=wb.create_sheet('Sections'); ss.append(['section id (use in hidden_sections)'])
for s in sorted(secs): ss.append([s])
ss.column_dimensions['A'].width=70
# Instructions
ins=wb.create_sheet('How to use',0)
lines=['HOW THIS SHEET WORKS','','One row = one customer website. The customer\'s demo link is:  https://<your-github-username>.github.io/<repo>/?c=<slug>','','slug: unique ID in the link. Lowercase letters, numbers and hyphens only. Add random letters (e.g. greenleaf-k7p2) so links cannot be guessed.','active: yes = live, no = shows "This website preview is currently unavailable".','expires_on: optional date (YYYY-MM-DD). After it, the demo shows "expired".','business_name … linkedin: contact and social details. Leave social links blank to hide that icon.','primary_color … ink_color: hex colours like #c8642a.','font_heading / font_body: any Google Font name (e.g. Playfair Display, Poppins).','visible_pages: "all", or a comma list of page ids from the Pages tab. Writing a group (e.g. home-interior) shows the group and all its services; listing specific services shows only those.','hidden_sections: comma list of section ids from the Sections tab, hidden by default for this customer.','stat_1_value … stat_4_label: optional trust-strip numbers. Only enter facts you can support.','plan_images / plan_videos / plan_storage_mb: media allowance for the dashboard (default 200 / 30 / 1024).','admin_password_sha256: SHA-256 of  slug:password  (see README: tools/hash-password.html). Never store plain passwords here.','','After editing: save as .xlsx (keep the name customers.xlsx), upload to data/ in the GitHub repo and commit. Changes go live in about a minute.','Changes customers make in the dashboard are stored separately in data/sites/<slug>.json and override this sheet.']
for l in lines: ins.append([l])
ins.column_dimensions['A'].width=140; ins['A1'].font=Font(bold=True,size=14)
wb.save(OUT+'/data/customers.xlsx')
os.makedirs(OUT+'/data/sites',exist_ok=True)
for t in T:
    p=OUT+f'/data/sites/{t["slug"]}.json'
    if not os.path.exists(p): json.dump({"business":{},"theme":{},"content":{},"images":{},"links":{},"lists":{},"sections":{},"menu":[],"media":[],"history":{}},open(p,'w'),indent=1)
# image manifest
man=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'manifest_raw.json')))
svc_map={'kitchen':['home-interior/modular-kitchen-design','portfolio/modular-kitchen'],'pooja':['portfolio/pooja-shelves'],'wardrobe':['home-interior/wardrobes-and-loft','portfolio/wardrobes'],'bedroom':['home-interior/bed-room-interior','portfolio/bedrooms','portfolio/wardrobes (closest match: bedrooms with wardrobes)'],'living':['home-interior/living-room-interior','portfolio/living-spaces'],'tv':['home-interior/tv-unit'],'crockery':['home-interior/crockery-unit'],'dining':['home-interior/dining-room-interior'],'bathroom':['home-interior/bathroom-interior'],'outdoor':['home-interior/outdoor-utility-area-space-planning'],'indoor':['home-interior/indoor-space-planning'],'style':['home-interior/interior-style'],'wall':['home-interior/wallpaper-design (closest match: feature walls)','*/wall-designs'],'painting':['home-interior/home-painting-services'],'electrical':['home-interior/electrical-and-plumbing-work'],'glazing':['*/glazing-cladding'],'cladding':['*/glazing-cladding'],'ceiling':['*/false-ceiling'],'flooring':['*/flooring-designs'],'cctv':['*/cctv'],'access':['*/access-control-system'],'hvac':['*/havc-works'],'door':['*/door-system'],'partition':['*/cabin-and-partitions'],'fire':['*/fire-and-safety'],'lights':['*/lights-works'],'network':['*/network-control'],'vc':['*/video-conferencing-works'],'office':['office-interior','portfolio/offices'],'commercial':['commercial-interior'],'cafe':['commercial-interior'],'gym':['commercial-interior'],'health':['commercial-interior'],'retail':['commercial-interior']}
for m in man:
    m['used_for']=sorted({u for c in m['categories'] for u in svc_map.get(c,[])})
json.dump({"note":"All photos are free-licensed stock images (Unsplash License / Pexels License), downloaded and cropped into 3 sizes: d=1600x1000 (laptop/desktop, 16:10), t=1024x768 (tablet, 4:3), m=720x900 (mobile, 4:5). '*/' means both office-interior and commercial-interior. No exact photo existed for wallpaper design and wardrobes in some cases; the closest relevant images are used and marked.","images":man},open(OUT+'/data/image-manifest.json','w'),indent=1,ensure_ascii=False)
# credits
with open(OUT+'/IMAGE-CREDITS.md','w') as f:
    f.write('# Image credits\n\nAll photographs are free-licensed stock images. Attribution is not required by the licences but is listed here for transparency. Replace them with your own project photos where possible.\n\n| File prefix | Source | Licence | Original |\n|---|---|---|---|\n')
    for m in man: f.write(f"| {m['key']} | {m['source']} | {m['license']} | {m['source_url']} |\n")
print('ok')
