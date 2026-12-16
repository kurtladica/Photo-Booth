/* K-BOOTH — Korean / English switch.
 *
 * Every visible sentence of the landing page and the shared booth has a Korean
 * version here. The switch replaces text nodes that match an English sentence,
 * so no markup is touched and a missing entry simply stays in English.
 * The choice is saved in localStorage and applied before the first paint of the
 * content, and moving between pages reloads once with the saved choice.
 */
(() => {
  'use strict';

  const KEY = 'k-booth-lang';
  const KO = {
    /* top bar */
    'Welcome': '환영',
    'Set up': '설정',
    'Shoot': '촬영',
    'Photos': '사진',
    'Decorate': '꾸미기',
    'Save': '저장',
    'Start over': '처음부터',
    'Skip to content': '본문으로 이동',

    /* landing navigation */
    'Home': '홈',
    'How It Works': '이용 방법',
    'Templates': '템플릿',
    'About': '소개',
    'Join a Session': '초대 열기',
    'Create Session': '부스 만들기',

    /* hero */
    'Your virtual couple photobooth': '우리 둘만의 버추얼 포토부스',
    'Even miles apart,': '멀리 떨어져 있어도,',
    'we’re still in': '우리는 같은',
    'the same frame.': '프레임 안에.',
    'Turn the distance between you into beautiful memories. Take photos with your own camera, share them, and make one Korean-style photobooth strip together.':
      '둘 사이의 거리를 예쁜 추억으로 바꿔 보세요. 각자 카메라로 사진을 찍고, 링크 하나를 나누면 한국식 포토부스 스트립 한 장이 완성돼요.',
    'Create Our Booth': '우리 부스 만들기',
    'Two places, two cameras, one strip. Take your photo now — your partner adds theirs later.':
      '두 곳, 두 카메라, 한 장의 스트립. 지금 사진을 찍으면 파트너는 나중에 사진을 더해요.',
    'Prefer a solo booth? Start here': '혼자 찍고 싶다면? 여기서 시작',

    /* how it works */
    'How it works': '이용 방법',
    'Distance is just a number.': '거리는 숫자일 뿐이에요.',
    'Creating memories together has never been this easy.': '함께 추억을 만드는 일, 이렇게 쉬울 수 없어요.',
    'Create': '만들기',
    'Pick a Korean frame and save one photo of yourself.': '한국식 프레임을 고르고 내 사진 한 장을 저장해요.',
    'Invite': '초대',
    'Share one private link. No account, no call needed.': '비공개 링크 하나만 보내요. 가입도, 통화도 필요 없어요.',
    'Capture': '촬영',
    'Your partner opens the link later and adds their photo.': '파트너가 나중에 링크를 열고 자기 사진을 더해요.',
    'Keep': '간직',
    'The strip is made the moment the second photo arrives.': '두 번째 사진이 도착하는 순간 스트립이 완성돼요.',
    'No need to be online together.': '동시에 접속할 필요가 없어요.',
    'Partner 1 saves a photo and gets one private link. Partner 2 can open it minutes or days later, on a phone or a laptop. The strip is finished when the second photo arrives, and both of you can download it.':
      '한 사람이 사진을 저장하면 비공개 링크 하나를 받아요. 다른 한 사람은 몇 분 뒤에, 또는 며칠 뒤에 휴대폰이나 노트북으로 링크를 열면 돼요. 두 번째 사진이 도착하면 스트립이 완성되고, 두 사람 모두 내려받을 수 있어요.',

    /* templates */
    'Find your perfect frame.': '나에게 맞는 프레임을 찾아보세요.',
    'Every memory deserves its own aesthetic.': '모든 추억에는 어울리는 분위기가 있으니까요.',
    'Explore All Templates': '모든 템플릿 보기',

    /* feature */
    'Made for two places': '두 곳을 위해 만들었어요',
    'Two devices. Two locations. One memory.': '두 기기, 두 도시, 하나의 추억.',
    'He saves a photo on his laptop in Seoul. Days later, she opens his link on her phone in Toronto and adds hers. K-BOOTH keeps both faces and both cities in one Korean photo strip, made from two different moments.':
      '한 사람은 서울에서 노트북으로 사진을 저장해요. 며칠 뒤 다른 사람이 토론토에서 휴대폰으로 링크를 열고 자기 사진을 더해요. K-BOOTH는 서로 다른 두 순간의 얼굴과 도시를 한국식 스트립 한 장에 담아요.',
    'Separate camera support': '각자 다른 카메라 지원',
    'Automatic device detection': '기기 자동 인식',
    'Different days, different devices': '다른 날, 다른 기기',
    'One private invitation link': '비공개 초대 링크 하나',
    'Both sides in one strip': '두 사람이 한 장에',
    'High-quality photo downloads': '고화질 사진 다운로드',
    'No live call is needed. Your first photo waits in the session until your partner opens the link and adds theirs. Then the strip is ready.':
      '실시간 통화는 필요 없어요. 첫 사진은 파트너가 링크를 열고 자기 사진을 더할 때까지 세션에 기다려요. 그다음 스트립이 완성돼요.',
    'Join Your Partner': '파트너 초대 열기',

    /* about + cta */
    'About K-BOOTH': 'K-BOOTH 소개',
    'Some moments deserve to be kept forever.': '영원히 간직하고 싶은 순간이 있어요.',
    'Even if you cannot hold their hand right now, you can still create something together. A picture, a smile, and a memory that belongs to both of you.':
      '지금 손을 잡을 수 없어도 함께 무언가를 만들 수 있어요. 사진 한 장, 미소 하나, 그리고 두 사람의 추억.',
    'K-BOOTH is a small Korean-style studio for people who measure love in time zones. No sign-up, no uploads, just one frame that holds two places.':
      'K-BOOTH는 사랑을 시간대로 재는 사람들을 위한 작은 한국식 스튜디오예요. 가입도, 번거로운 절차도 없이 두 곳을 담는 프레임 하나.',
    'Ready to make a memory?': '추억을 만들 준비가 됐나요?',
    'Your favorite person is one photo strip away.': '소중한 사람과 사진 한 장이면 충분해요.',
    'Create Your Booth': '내 부스 만들기',
    'You do not need to be online at the same time. One link, two photos, one strip.':
      '동시에 접속하지 않아도 돼요. 링크 하나, 사진 두 장, 스트립 한 장.',

    /* footer */
    'A virtual Korean photobooth for couples in two places. Take your photo, share one private link, and your partner adds theirs later.':
      '두 곳에 있는 연인을 위한 버추얼 한국 포토부스. 내 사진을 찍고 비공개 링크 하나를 보내면, 파트너가 나중에 사진을 더해요.',
    'Privacy Policy': '개인정보 처리방침',
    'Terms of Service': '이용약관',
    'Made with love, across every distance.': '모든 거리 너머, 사랑을 담아.',
    'K-BOOTH · a tiny Korean photo studio': 'K-BOOTH · 작은 한국식 사진관',
    'Made for cameras and soft light · no account needed': '카메라와 부드러운 빛을 위해 · 가입 없이 이용',

    /* update notes popup */
    'Update · December 2026': '업데이트 · 2026년 12월',
    "What's new in K-BOOTH": 'K-BOOTH 새 소식',
    'Six new things to help you finish your strip together.': '두 사람이 함께 스트립을 완성하는 데 도움이 될 여섯 가지 새 기능이에요.',
    'Nudge your partner': '파트너에게 알림 보내기',
    'Send a gentle reminder from the waiting screen. Works with WhatsApp, SMS or a copied link.':
      '대기 화면에서 부드럽게 알려 주세요. WhatsApp, 문자, 링크 복사로 보낼 수 있어요.',
    'No camera? Upload a photo': '카메라가 없나요? 사진 올리기',
    'Choose a photo file from your phone instead of using the camera.':
      '카메라 대신 휴대폰에 있는 사진 파일을 골라 주세요.',
    'Search and save templates': '템플릿 검색과 즐겨찾기',
    'Find a frame fast, and keep your favourites in one place.':
      '프레임을 빠르게 찾고, 즐겨찾기는 한곳에 모아 두세요.',
    'Your best strips, kept close': '가장 좋은 스트립은 가까이에',
    'Finished strips are saved on your own device, so you can come back to them.':
      '완성된 스트립은 내 기기에 저장돼 언제든 다시 볼 수 있어요.',
    'Three sizes for your shared strip': '함께 만든 스트립, 세 가지 크기',
    'Download it for a story, a 4×6 print or a square post.':
      '스토리, 4×6 인화, 정사각형 게시물로 내려받으세요.',
    'Delete any time': '언제든 삭제',
    'Remove your booth and both photos from the privacy page.':
      '개인정보 처리방침 화면에서 부스와 두 사람의 사진을 지울 수 있어요.',
    'Got it': '확인',
    'This note shows once for each update.': '이 안내는 업데이트마다 한 번만 보여요.',
    'Close update notes': '업데이트 안내 닫기',
    "What's new": '새 소식',

    /* landing: your recent strips */
    'On this device': '이 기기에서',
    'Your recent strips.': '최근에 만든 스트립.',
    'Real strips you finished here. They stay private to this browser.': '이곳에서 완성한 진짜 스트립이에요. 이 브라우저에만 보관돼요.',
    'See all memories': '모든 추억 보기',

    /* shared booth · create */
    'Shared booth · step 1 of 2': '함께 찍는 부스 · 1/2',
    'Start a shared booth': '함께 찍는 부스 시작',
    'Take your photo now. Your partner adds theirs later, on their own phone. You do not need to be online together.':
      '지금 내 사진을 찍어 두세요. 파트너는 나중에 자기 휴대폰으로 사진을 더하면 돼요. 동시에 접속할 필요는 없어요.',
    'Your name': '이름',
    'This name is printed on the strip.': '이 이름이 스트립에 인쇄돼요.',
    'Template': '템플릿',
    'Selected:': '선택:',
    'Open my camera →': '내 카메라 열기 →',
    '← Back': '← 뒤로',
    'How it works': '이용 순서',
    'You take one photo.': '내 사진을 한 장 찍어요.',
    'It is saved to a private session.': '비공개 세션에 저장돼요.',
    'You get a private link.': '비공개 링크를 받아요.',
    'Only your partner should open it.': '파트너에게만 보내세요.',
    'They open it later.': '파트너가 나중에 열어요.',
    'Any day, any device. They add their photo.': '아무 날, 아무 기기에서 자기 사진을 더해요.',
    'K-BOOTH finishes the strip.': 'K-BOOTH가 스트립을 완성해요.',
    'Both photos join in your template.': '두 사진이 고른 템플릿에서 만나요.',
    'Resume my booth': '내 부스 이어가기',
    'Photos go to your own Supabase project. They are not public.': '사진은 내 Supabase 프로젝트에 저장되고 공개되지 않아요.',
    'Prefer one device? Use the photo studio →': '한 기기로 찍고 싶다면? 사진 스튜디오 →',

    /* shared booth · camera */
    'Shared booth': '함께 찍는 부스',
    'Your photo': '내 사진',
    'Check your light, then press the shutter.': '빛을 확인하고 셔터를 눌러 주세요.',
    'Waking up the camera…': '카메라를 켜는 중…',
    'Camera not available': '카메라를 쓸 수 없어요',
    'We could not open a camera.': '카메라를 열지 못했어요.',
    'Try again': '다시 시도',
    'Switch': '전환',
    'Retake': '다시 찍기',
    'Save my photo': '사진 저장',
    'Uploading your photo…': '사진을 올리는 중…',
    'Leave camera': '카메라 나가기',
    'Camera access needs HTTPS. Nothing is uploaded until you press “Save my photo”.':
      '카메라를 쓰려면 HTTPS 연결이 필요해요. “사진 저장”을 누르기 전에는 아무것도 올라가지 않아요.',

    /* shared booth · invite */
    'Shared booth · step 2 of 2': '함께 찍는 부스 · 2/2',
    'Your first memory is saved!': '첫 사진이 저장됐어요!',
    'Invite your special someone to complete the frame.': '소중한 사람을 초대해 프레임을 완성하세요.',
    'Waiting for your partner to complete the photo strip.': '파트너가 스트립을 완성하기를 기다리는 중이에요.',
    'Invitation link': '초대 링크',
    'Copy link': '링크 복사',
    'Share': '공유',
    'This link is the only key to the session. Keep it private.': '이 링크가 세션의 유일한 열쇠예요. 다른 사람에게 보여 주지 마세요.',
    'Your own link': '내 링크',
    'Copy my link': '내 링크 복사',
    'Email my link': '내 링크 이메일로 보내기',
    'Open this link on another device to return to this booth. It does not need your browser history.':
      '다른 기기에서 이 링크를 열면 이 부스로 돌아올 수 있어요. 브라우저 기록이 없어도 괜찮아요.',
    'Show QR code': 'QR 코드 보기',
    'Hide QR code': 'QR 코드 숨기기',
    'Scan this code with a phone camera to open the invitation.': '휴대폰 카메라로 이 코드를 찍으면 초대 링크가 열려요.',
    'Send on WhatsApp': 'WhatsApp으로 보내기',
    'Send on KakaoTalk': '카카오톡으로 보내기',
    'Send by Messages': '문자로 보내기',
    'Tell me when they finish': '파트너가 완성하면 알려 주세요',
    'Alerts are on': '알림 켜짐',
    'Alerts are off': '알림 꺼짐',
    '“Your memories are together! Your photobooth is ready.”': '“우리의 추억이 모였어요! 포토부스가 준비됐어요.”',
    'Open our strip →': '우리 스트립 열기 →',

    /* shared booth · join */
    'You are invited': '초대를 받았어요',
    'Your partner saved a photo. Add yours to complete the frame.': '파트너가 사진을 저장했어요. 내 사진을 더해 프레임을 완성하세요.',
    "Partner 1's saved photo": '파트너가 저장한 사진',
    'Template:': '템플릿:',
    'Add your photo to complete the frame.': '내 사진을 더해 프레임을 완성하세요.',
    'Turn on my camera →': '내 카메라 켜기 →',
    'Open an invitation': '초대 링크 열기',
    'Paste the whole link your partner sent you.': '파트너가 보낸 링크 전체를 붙여 넣으세요.',
    'Open invitation': '초대 열기',

    /* shared booth · final */
    'Your shared strip': '함께 만든 스트립',
    'Your memories are together!': '우리의 추억이 모였어요!',
    'Both photos are saved in one session. This strip belongs to both of you.':
      '두 사진이 한 세션에 저장됐어요. 이 스트립은 두 사람의 것이에요.',
    'Your memories are together! Your photobooth is ready.': '우리의 추억이 모였어요! 포토부스가 준비됐어요.',
    'Download PNG': 'PNG 다운로드',
    'Share the strip': '스트립 공유',
  };

  const APPLY_TARGETS = ['placeholder', 'aria-label', 'title'];

  function saved() {
    try { return localStorage.getItem(KEY); } catch { return null; }
  }

  function initial() {
    const pick = saved();
    if (pick === 'ko' || pick === 'en') return pick;
    return (navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en';
  }

  function setText(node, text) {
    const lead = /^\s*/.exec(node.nodeValue)[0];
    const tail = /\s*$/.exec(node.nodeValue)[0];
    node.nodeValue = lead + text + tail;
  }

  function translateStatic(lang) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const raw = node.nodeValue.replace(/\s+/g, ' ').trim();
      if (!raw) return;
      const ko = KO[raw];
      if (!ko) return;
      if (node.__kEn === undefined) node.__kEn = raw;
      setText(node, lang === 'ko' ? ko : node.__kEn);
    });
    document.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
      APPLY_TARGETS.forEach((attr) => {
        const raw = el.getAttribute(attr);
        if (!raw || !KO[raw]) return;
        const store = `k${attr.slice(0, 1).toUpperCase()}${attr.slice(1).replace(/-/g, '')}`;
        if (!el.dataset[store]) el.dataset[store] = raw;
        el.setAttribute(attr, lang === 'ko' ? KO[raw] : el.dataset[store]);
      });
    });
  }

  let lang = initial();
  document.documentElement.lang = lang;

  window.KBOOTH_TR = (text) => (lang === 'ko' ? (KO[text] || text) : text);

  function paintButton() {
    document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
      btn.textContent = lang === 'ko' ? 'English' : '한국어';
      btn.setAttribute('aria-label', lang === 'ko' ? 'Switch to English' : '한국어로 보기');
    });
  }

  function apply() {
    document.documentElement.lang = lang;
    translateStatic(lang);
    paintButton();
  }

  function toggle() {
    lang = lang === 'ko' ? 'en' : 'ko';
    try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
    // Reload so every static and dynamic string is drawn in the new language.
    location.reload();
  }

  function makeButton(className) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('data-lang-switch', '1');
    btn.addEventListener('click', toggle);
    return btn;
  }

  // One switch in the landing menu, one in the top bar of the booth screens.
  function addButton() {
    if (document.querySelector('[data-lang-switch]')) return;
    const menu = document.querySelector('.land-nav-actions');
    if (menu) menu.appendChild(makeButton('land-btn ghost'));
    const bar = document.querySelector('.topbar');
    const anchor = document.getElementById('startOverTop');
    if (bar) bar.insertBefore(makeButton('ghost-btn'), anchor);
    paintButton();
  }

  function start() {
    apply();
    addButton();
  }

  // Run after every other script on the page has filled its text in (for
  // example updates.js), so the popup text is translated too. Deferred
  // scripts still run before DOMContentLoaded, so this works for both cases.
  if (document.readyState === 'complete') start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
