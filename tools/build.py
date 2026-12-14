"""에디아 사이트 페이지 만들기.

_src/ 의 본문 조각에 공통 머리글·바닥글을 씌워 각 페이지의 index.html 을 만든다.
메뉴·바닥글·연락처를 고칠 때는 이 파일만 고치고 다시 실행한다.

    python tools/build.py

만든 HTML 파일도 저장소에 함께 올린다(Vercel 은 만들어진 파일을 그대로 보여 준다).
"""
import html
import io
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_src')
SITE_URL = 'https://edia-office-chair.vercel.app'

PHONE = '031-768-2370'
TEL = 'tel:0317682370'
ADDRESS = '경기도 광주시 곤지암읍 광여로 916-33(만선리)'
HOURS = '평일 9:00~18:00'

# 제품 분류 (메뉴 순서). slug 는 주소, includes 는 함께 모은 기존 분류
CATEGORIES = [
    ('office', '사무용의자', '중역의자 · 일반 사무용 · 메쉬의자'),
    ('meeting', '회의용의자', '회의실·교육장에 놓는 의자'),
    ('lounge', '대기·다용도의자', '대기실·로비·다용도 공간'),
    ('education', '학생·교육용의자', '학원·독서실·공부방'),
    ('folding', '접이식·스툴', '접이식 의자 · 스툴'),
    ('sofa', '쇼파', '사무실·대기실 쇼파'),
    ('desk', '책상', '사무용 책상'),
]

# 페이지 목록: (본문 파일, 만들 위치, 메뉴 키, 제목, 설명)
PAGES = [
    ('home.html', '', 'home',
     '에디아 사무용의자 — 회사 단위 견적 요청',
     f'에디아 사무용의자. 회사·기관 구매 담당자를 위한 견적 요청을 받습니다. {ADDRESS} · {PHONE}'),
    ('products.html', 'products/', 'products',
     '제품 — 에디아',
     '에디아의 사무용의자, 회의용의자, 대기·다용도의자, 학생·교육용의자, 접이식·스툴, 쇼파, 책상.'),
    ('guide.html', 'guide/', 'guide',
     '구매 안내 — 에디아',
     '견적 받는 순서, 납기·배송·설치, A/S·보증, 색상·원단 견본, 자주 묻는 질문.'),
    ('about.html', 'about/', 'about',
     '회사 소개 — 에디아',
     f'에디아 회사 정보와 오시는 길. {ADDRESS} · {PHONE} · {HOURS}'),
    ('quote.html', 'quote/', 'quote',
     '견적 요청 — 에디아',
     '이름과 연락처, 받고 싶은 날짜를 남겨 주시면 확인 후 연락드려요.'),
    ('privacy.html', 'privacy/', 'privacy',
     '개인정보 처리방침 — 에디아',
     '에디아 견적 요청 사이트의 개인정보 처리방침.'),
]

ARROW = ('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" '
         'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' "
           "height='32' rx='16' fill='%23111111'/%3E%3Crect x='11' y='6' width='10' height='14' rx='5' "
           "fill='%23f2f2f2'/%3E%3Crect x='8' y='21' width='16' height='3' fill='%23f2f2f2'/%3E%3C/svg%3E")


def cur(active, key):
    return ' aria-current="page"' if active == key else ''


def header(active, sub=None):
    subs = '\n'.join(
        f'            <li><a href="/products/{slug}/"{cur(sub, slug)}>{name}</a></li>'
        for slug, name, _ in CATEGORIES)
    prod_cur = ' aria-current="page"' if active == 'products' and not sub else (' class="is-section"' if sub else '')
    return f'''  <header class="site-header" id="site-header">
    <div class="wrap header-inner">
      <a class="wordmark" href="/"><span class="wm-name">에디아</span><span class="wm-tag">국내 공장 직접 생산</span></a>
      <nav class="nav" id="site-nav" aria-label="주요 메뉴">
        <div class="nav-item has-sub">
          <a href="/products/"{prod_cur}>제품<svg class="caret" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></a>
          <ul class="sub" aria-label="제품 분류">
{subs}
          </ul>
        </div>
        <a href="/guide/"{cur(active, 'guide')}>구매 안내</a>
        <a href="/about/"{cur(active, 'about')}>회사 소개</a>
      </nav>
      <a class="header-phone" href="{TEL}">{PHONE}</a>
      <a class="pill-btn" href="/quote/"{cur(active, 'quote')}>견적 요청</a>
      <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
        <span class="menu-bars" aria-hidden="true"></span><span class="menu-label">메뉴</span>
      </button>
    </div>
  </header>'''


def footer():
    cats = '\n'.join(f'          <li><a href="/products/{s}/">{n}</a></li>' for s, n, _ in CATEGORIES)
    return f'''  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p class="footer-brand">에디아</p>
        <p>회사·기관을 위한 사무용의자 견적을 받습니다.</p>
      </div>
      <div>
        <p class="footer-head">제품</p>
        <ul>
{cats}
        </ul>
      </div>
      <div>
        <p class="footer-head">안내</p>
        <ul>
          <li><a href="/guide/">구매 안내</a></li>
          <li><a href="/about/">회사 소개</a></li>
          <li><a href="/quote/">견적 요청</a></li>
          <li><a href="/privacy/">개인정보 처리방침</a></li>
        </ul>
      </div>
      <div>
        <p class="footer-head">연락처</p>
        <p><a class="footer-phone" href="{TEL}">{PHONE}</a></p>
        <p class="footer-hours">평일 9:00~18:00</p>
        <p class="footer-addr">{ADDRESS}</p>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <p class="footer-biz">상호 에디아 · 대표 전성현 · 사업자등록번호 142-03-20470 · 통신판매업신고번호 2008-5620019-30-2-00064<br>{ADDRESS} · {PHONE}</p>
      <p class="footer-legal"><a href="/privacy/">개인정보 처리방침</a> <span>© <span id="year">2026</span> 에디아</span></p>
    </div>
  </footer>'''


def mobile_bar(active):
    if active == 'quote':
        return ''
    return f'''  <div class="mobile-bar" aria-label="빠른 연락">
    <a href="{TEL}">전화 걸기</a>
    <a class="is-primary" href="/quote/">견적 요청</a>
  </div>'''


def cta():
    return f'''    <section class="cta-band" aria-label="견적 요청 안내">
      <div class="wrap cta-inner">
        <p class="cta-line">필요한 의자와 수량, 받고 싶은 날짜를 알려 주시면 견적을 보내 드려요.</p>
        <div class="cta-actions">
          <a class="btn-solid btn-light" href="/quote/">견적 요청</a>
          <a class="btn-text" href="{TEL}">{PHONE}</a>
        </div>
      </div>
    </section>'''


def cat_list(heading_level='h2'):
    rows = []
    for i, (slug, name, inc) in enumerate(CATEGORIES, 1):
        rows.append(f'''        <li>
          <a class="cat-row" href="/products/{slug}/">
            <span class="cat-no">{i:02d}</span>
            <span class="cat-name">{name}</span>
            <span class="cat-sub">{inc}</span>
            {ARROW}
          </a>
        </li>''')
    return '      <ul class="cat-list">\n' + '\n'.join(rows) + '\n      </ul>'


def page_head(title, lead, crumbs):
    trail = ''.join(f'<a href="{h}">{t}</a><span aria-hidden="true">/</span>' for t, h in crumbs)
    return f'''    <section class="page-head">
      <div class="wrap">
        <nav class="crumbs" aria-label="현재 위치">{trail}<span aria-current="page">{title}</span></nav>
        <h1 class="page-title">{title}</h1>
        <p class="page-lead">{lead}</p>
      </div>
    </section>'''


def fill(body):
    return (body.replace('{{cta}}', cta())
                .replace('{{cat_list}}', cat_list())
                .replace('{{phone}}', PHONE).replace('{{tel}}', TEL)
                .replace('{{address}}', ADDRESS).replace('{{hours}}', HOURS))


def layout(title, desc, path, body, active, sub=None):
    url = SITE_URL + '/' + path
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}">
  <link rel="canonical" href="{url}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta name="theme-color" content="#f2f2f2">
  <link rel="icon" href="{FAVICON}">
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="preconnect" href="https://api.fontshare.com" crossorigin>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=satoshi@500,700&display=swap">
  <link rel="stylesheet" href="/assets/style.css">
  <script>document.documentElement.classList.add('js', 'is-loading');</script>
</head>
<body class="page-{active}">
  <a class="skip" href="#main">본문으로 건너뛰기</a>

{header(active, sub)}

  <main id="main">
{fill(body).rstrip()}
  </main>

{footer()}
{mobile_bar(active)}

  <script src="/assets/main.js" defer></script>
</body>
</html>
'''


def read(name):
    return io.open(os.path.join(SRC, name), encoding='utf-8').read()


def write(path, text):
    out = os.path.join(ROOT, path, 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    io.open(out, 'w', encoding='utf-8', newline='\n').write(text)
    print('  ', os.path.relpath(out, ROOT))


def main():
    urls = []
    for src, path, active, title, desc in PAGES:
        body = read(src)
        if src == 'home.html':
            body = read('_hero.html') + body
        write(path, layout(title, desc, path, body, active))
        urls.append(path)

    # 제품 분류 페이지: 공통 틀 + 분류별 본문(_src/cat-<slug>.html, 없으면 기본 안내)
    default = read('cat-default.html')
    for slug, name, inc in CATEGORIES:
        path = f'products/{slug}/'
        own = os.path.join(SRC, f'cat-{slug}.html')
        body = read(f'cat-{slug}.html') if os.path.exists(own) else default
        head = page_head(name, inc, [('처음', '/'), ('제품', '/products/')])
        others = '\n'.join(
            f'          <li><a href="/products/{s}/"{cur(slug, s)}>{n}</a></li>' for s, n, _ in CATEGORIES)
        side = f'''    <nav class="cat-tabs" aria-label="다른 제품 분류">
      <ul class="wrap">
{others}
      </ul>
    </nav>'''
        body = head + '\n' + side + '\n' + body.replace('{{name}}', name)
        write(path, layout(f'{name} — 에디아', f'에디아 {name}: {inc}. 수량과 날짜를 알려 주시면 견적을 보내 드려요.',
                           path, body, 'products', slug))
        urls.append(path)

    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap += [f'  <url><loc>{SITE_URL}/{p}</loc></url>' for p in urls]
    sitemap.append('</urlset>')
    io.open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n').write('\n'.join(sitemap) + '\n')
    io.open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8', newline='\n').write(
        f'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: {SITE_URL}/sitemap.xml\n')
    print('   sitemap.xml, robots.txt')


if __name__ == '__main__':
    main()
