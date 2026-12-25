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
    'Update · 16 December 2026': '업데이트 · 2026년 12월 16일',
    "What's new in K-BOOTH": 'K-BOOTH 새 소식',
    'Five new things to make your booth faster and easier to share.': '더 빠르고 쉽게 나눌 수 있는 다섯 가지 새 기능이에요.',
    'Opens without a signal': '신호 없이도 열려요',
    'K-BOOTH now loads from your device, so the page still opens when the network drops.':
      'K-BOOTH가 이제 기기에 저장되어, 네트워크가 끊겨도 페이지가 열려요.',
    'Invite with a QR code': 'QR 코드로 초대하기',
    'Show a QR code on the waiting screen. Your partner scans it with a phone camera to open your invitation.':
      '대기 화면에서 QR 코드를 보여 주세요. 파트너가 휴대폰 카메라로 스캔하면 초대가 열려요.',
    'Share on KakaoTalk': '카카오톡으로 공유하기',
    'Send your invitation link through KakaoTalk, right from the waiting screen.':
      '대기 화면에서 바로 카카오톡으로 초대 링크를 보내세요.',
    'Know when your partner finishes': '파트너가 완성하면 알려 드려요',
    'Turn on browser alerts and get a notice when your partner adds their photo.':
      '브라우저 알림을 켜 두면 파트너가 사진을 더할 때 알려 드려요.',
    'Your recent strips on the home page': '홈 화면에서 최근 스트립 보기',
    'See the strips you finished on this device, right on the landing page.':
      '이 기기에서 완성한 스트립을 첫 화면에서 바로 볼 수 있어요.',
    'Got it': '확인',
    'This note shows once for each update.': '이 안내는 업데이트마다 한 번만 보여요.',
    'Close update notes': '업데이트 안내 닫기',
    "What's new": '새 소식',
    'Update · 18 December 2026': '업데이트 · 2026년 12월 18일',
    'Five improvements for a faster, safer booth.': '더 빠르고 안전해진 부스를 위한 다섯 가지 개선이에요.',
    'Faster first load': '더 빠른 첫 화면',
    'Large unused icons are gone from the site, and the big template file waits until the landing page is ready.':
      '쓰지 않는 큰 아이콘을 사이트에서 뺐고, 큰 템플릿 파일은 첫 화면이 뜬 뒤에 불러와요.',
    'Korean memory cards': '한국어 추억 카드',
    'Your saved memory cards, buttons and dates now follow the Korean switch.':
      '저장한 추억 카드와 버튼, 날짜가 이제 한국어 설정을 따라요.',
    'Tighter shared booth access': '더 안전해진 함께 찍는 부스',
    'Database functions are now locked down, so only the actions each partner needs are open.':
      '데이터베이스 함수를 더 잠갔어요. 이제 각 파트너에게 필요한 기능만 열려 있어요.',
    'Clearer error messages': '더 분명한 오류 안내',
    'When something fails, you now get a plain next step instead of a technical database message.':
      '문제가 생기면 기술적인 데이터베이스 문구 대신 다음에 할 일을 쉽게 알려 드려요.',
    'Private counts page': '비공개 통계 페이지',
    'The funnel page now asks for a passphrase before it shows any visitor counts.':
      '이제 통계 페이지는 방문 횟수를 보여 주기 전에 비밀 문구를 확인해요.',
    'Update · 20 December 2026': '업데이트 · 2026년 12월 20일',
    'Your shared booths now wait for you on this device, and the phone layout is cleaner.':
      '함께 찍는 부스가 이 기기에 저장되고, 휴대폰 화면도 더 깔끔해졌어요.',
    'My sessions on this device': '이 기기에 내 세션 저장',
    'Every shared booth you start or join is saved in this browser. Open “My sessions” to return to an invitation, check a booth, or open a finished strip.':
      '시작하거나 참여한 함께 찍는 부스가 이 브라우저에 저장돼요. “내 세션”을 열면 초대로 돌아가거나, 부스 상태를 보거나, 완성한 스트립을 열 수 있어요.',
    'Better on phones': '휴대폰에서 더 편하게',
    'The phone menu lines up, the page stays still behind the menu, buttons are easier to tap, and the shared template list scrolls inside a small box.':
      '휴대폰 메뉴가 가지런히 정렬되고, 메뉴 뒤 화면이 움직이지 않으며, 버튼을 누르기 쉬워졌어요. 함께 찍는 부스의 템플릿 목록은 작은 상자 안에서 스크롤돼요.',
    'Update · 25 December 2026': '업데이트 · 2026년 12월 25일',
    'Three new Christmas templates are ready for your shared booth.':
      '함께 찍는 부스에 크리스마스 템플릿 세 가지가 새로 추가됐어요.',
    'A premium Christmas set': '고급스러운 크리스마스 세트',
    'Noel Noir, Crimson Velvet and First Snow bring gold details and a warm holiday mood. Find them under Seasonal in the shared booth.':
      '노엘 누아, 크림슨 벨벳, 퍼스트 스노우가 금빛 디테일과 따뜻한 연말 분위기를 담았어요. 함께 찍는 부스의 Seasonal에서 찾을 수 있어요.',

    /* messages from the shared booth database */
    'This session does not belong to you.': '이 세션은 내 것이 아니에요.',
    'Choose a template first.': '먼저 템플릿을 골라 주세요.',
    'This invitation link is not valid.': '초대 링크가 올바르지 않아요.',
    'This booth is not ready yet. Ask your partner to save their photo first.':
      '아직 부스가 준비되지 않았어요. 파트너에게 먼저 사진을 저장해 달라고 해 주세요.',
    'Only JPEG, PNG or WebP photos are accepted.': 'JPEG, PNG, WebP 사진만 사용할 수 있어요.',
    'The photo must be between 1 KB and 8 MB.': '사진 크기는 1KB 이상 8MB 이하여야 해요.',
    'The photo path is not valid for this session.': '이 세션에 맞지 않는 사진 경로예요.',
    'Session not found.': '세션을 찾을 수 없어요.',
    'Your photo is already saved. Use the invitation link to share it.':
      '사진이 이미 저장됐어요. 초대 링크로 공유해 보세요.',
    'Your photo is already saved.': '사진이 이미 저장됐어요.',
    'This link does not belong to the booth.': '이 링크는 이 부스의 것이 아니에요.',
    'Could not make a session id. Try again.': '세션 번호를 만들지 못했어요. 다시 시도해 주세요.',

    /* memories */
    'Our strip': '우리 스트립',
    'Delete': '삭제',
    'Remove this strip from this device?': '이 스트립을 이 기기에서 지울까요?',
    'shared booth': '함께 찍는 부스',
    'solo booth': '혼자 찍는 부스',
    '{title} from {date}': '{title} · {date}',
    'Open {title} in your memories': '추억에서 {title} 열기',
    'Finished K-BOOTH strip: {title}': '완성한 K-BOOTH 스트립: {title}',

    /* sessions on this device */
    'My sessions': '내 세션',
    'Shared booths you started or joined here. Open one to see its link, status or finished strip.':
      '이 기기에서 시작했거나 참여한 함께 찍는 부스예요. 열어서 링크, 상태, 완성한 스트립을 확인하세요.',
    'No sessions yet. Create or join a shared booth and it will appear here.':
      '아직 세션이 없어요. 함께 찍는 부스를 만들거나 참여하면 여기에 나타나요.',
    'Sessions are saved in this browser only. Clearing your browser data removes them. A booth still expires 14 days after it is made.':
      '세션은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 함께 사라져요. 부스는 여전히 만든 날부터 14일 뒤에 만료돼요.',
    'See finished strips in Memories →': '완성한 스트립은 추억에서 보기 →',
    'See sessions on this device →': '이 기기의 세션 보기 →',
    'Open session': '세션 열기',
    'Remove': '기기에서 지우기',
    'Remove this session from this device? The photos are not deleted.':
      '이 세션을 이 기기에서 지울까요? 사진은 삭제되지 않아요.',
    'Session removed from this device.': '이 기기에서 세션을 지웠어요.',
    'This session is gone. It was removed from this device.':
      '이 세션이 없어졌어요. 이 기기에서도 지웠어요.',
    'Complete': '완성',
    'Expired': '만료됨',
    'Open to check': '열어서 확인',
    'Waiting for your partner': '파트너를 기다리는 중',
    'Waiting for your photo': '내 사진을 기다리는 중',
    'You started this booth.': '내가 시작한 부스예요.',
    'You were invited to this booth.': '초대받아 참여한 부스예요.',
    '{template} · Session {id} · {date}': '{template} · 세션 {id} · {date}',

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

    /* shared booth · status and dynamic text */
    'Waiting for you to save your photo.': '사진을 저장해 주세요.',
    'This session has expired.': '이 세션은 만료됐어요.',
    'Waiting.': '기다리는 중.',
    'Waiting since {when} · {since}.': '대기 시작 {when} · {since}.',
    'just now': '방금 전',
    '{n} min ago': '{n}분 전',
    '{n} h ago': '{n}시간 전',
    '{n} d ago': '{n}일 전',
    'This booth and both photos are deleted on {date}.': '이 부스와 두 사진은 {date}에 삭제돼요.',
    'Please add your photo before {date}. After that this link and both photos are deleted.': '{date} 전까지 사진을 더해 주세요. 그 뒤에는 이 링크와 두 사진이 삭제돼요.',
    'This session expired': '세션이 만료됐어요',
    '{name} already saved a photo. Add yours to complete the frame.': '{name} 님이 사진을 저장했어요. 내 사진을 더해 프레임을 완성하세요.',
    'Add your name first.': '먼저 이름을 입력해 주세요.',
    'Saving your name…': '이름을 저장하는 중…',
    'Making your booth…': '부스를 만드는 중…',
    'You have an open booth ({id}). Open it to see the invitation link and status.': '열려 있는 부스({id})가 있어요. 열어서 초대 링크와 상태를 확인하세요.',
    'This photo is saved for your partner to complete.': '이 사진은 파트너가 완성할 수 있도록 저장돼요.',
    'Your partner already saved theirs. Add yours to finish the strip.': '파트너가 이미 사진을 저장했어요. 내 사진을 더해 스트립을 완성하세요.',
    '{name} & you · shared booth': '{name} & 나 · 함께 찍는 부스',
    'Template: {name} · Session {id}': '템플릿: {name} · 세션 {id}',
    'Uploading your photo… {pct}%': '사진을 올리는 중… {pct}%',
    'Saving it to your session…': '세션에 저장하는 중…',
    'Saved.': '저장됐어요.',
    'Your K-BOOTH strip is ready ♡': 'K-BOOTH 스트립이 완성됐어요 ♡',
    '{name} finished the frame. Tap to open it.': '{name} 님이 프레임을 완성했어요. 눌러서 열어 보세요.',
    'Your partner': '파트너',
    'Complete our K-BOOTH strip': '우리 K-BOOTH 스트립 완성하기',
    'I saved my photo. Add yours and our photobooth is ready ♡': '내 사진을 저장했어요. 네 사진을 더하면 우리 포토부스가 완성돼요 ♡',
    'Finish our K-BOOTH strip': '우리 K-BOOTH 스트립 마무리하기',
    'I saved my photo for our K-BOOTH strip ♡ Add yours to finish it: {url}': '우리 K-BOOTH 스트립에 내 사진을 저장했어요 ♡ 네 사진을 더해 완성해 주세요: {url}',
    'Keep this link private. Open my own link to return to my K-BOOTH booth:': '이 링크는 다른 사람에게 보여 주지 마세요. 내 링크를 열면 내 K-BOOTH 부스로 돌아올 수 있어요:',
    'Invitation link for my partner:': '파트너 초대 링크:',
    '(not available here)': '(여기서는 사용할 수 없어요)',
    'Booth {id}': '부스 {id}',
    'K-BOOTH · my booth link ({id})': 'K-BOOTH · 내 부스 링크 ({id})',
    'Delete this booth and both photos now? This cannot be undone.': '이 부스와 두 사진을 지금 삭제할까요? 되돌릴 수 없어요.',
    '{device} · {cam}': '{device} · {cam}',
    'camera ready': '카메라 준비됨',
    'no camera': '카메라 없음',
    'Shared template': '공유 템플릿',
    '{name} · session {id} · saved {date}': '{name} · 세션 {id} · 저장 {date}',
    'Our K-BOOTH strip': '우리 K-BOOTH 스트립',
    'One frame, two places ♡': '한 프레임, 두 곳 ♡',

    /* shared booth · messages and errors */
    'The upload failed.': '업로드에 실패했어요.',
    'No connection while uploading. Try again.': '업로드 중 연결이 끊겼어요. 다시 시도해 주세요.',
    'The upload took too long. Try again.': '업로드 시간이 너무 오래 걸렸어요. 다시 시도해 주세요.',
    'A saved photo could not be loaded.': '저장된 사진을 불러오지 못했어요.',
    'The camera is blocked. Allow camera access for this site in the address bar, then press “Try again”.': '카메라가 차단됐어요. 주소창에서 이 사이트의 카메라 접근을 허용한 뒤 “다시 시도”를 눌러 주세요.',
    'No camera was found on this device.': '이 기기에서 카메라를 찾지 못했어요.',
    'Another app is using the camera. Close it, then try again.': '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 시도해 주세요.',
    'The camera could not start. Try again.': '카메라를 시작하지 못했어요. 다시 시도해 주세요.',
    'The camera is not ready yet.': '카메라가 아직 준비되지 않았어요.',
    'The photo could not be made. Try again.': '사진을 만들지 못했어요. 다시 시도해 주세요.',
    'That file is not an image. Choose a JPEG or PNG.': '이미지 파일이 아니에요. JPEG 또는 PNG를 골라 주세요.',
    'This photo could not be prepared. Try another file.': '이 사진을 준비하지 못했어요. 다른 파일을 골라 주세요.',
    'This photo could not be opened. Try a JPEG or PNG file.': '이 사진을 열지 못했어요. JPEG 또는 PNG 파일을 골라 주세요.',
    'This browser does not give the page a camera.': '이 브라우저는 페이지에 카메라를 제공하지 않아요.',
    'The camera needs HTTPS (or localhost). Open the site with https:// and try again.': '카메라를 쓰려면 HTTPS(또는 localhost)가 필요해요. https:// 주소로 사이트를 열고 다시 시도하세요.',
    'This device has one camera.': '이 기기에는 카메라가 하나뿐이에요.',
    'The other camera could not start. The first one still works.': '다른 카메라를 시작하지 못했어요. 첫 번째 카메라는 계속 작동해요.',
    'This browser cannot send alerts. Keep this page open to see when your partner finishes.': '이 브라우저는 알림을 보낼 수 없어요. 파트너가 완성하는지 보려면 이 페이지를 열어 두세요.',
    'Alerts are blocked in your browser settings. Keep this page open to see when your partner finishes.': '브라우저 설정에서 알림이 차단돼 있어요. 파트너가 완성하는지 보려면 이 페이지를 열어 두세요.',
    'We will alert you when your partner finishes. Keep this tab open.': '파트너가 완성하면 알려 드릴게요. 이 탭을 열어 두세요.',
    'Alerts are off. Keep this page open to see when your partner finishes.': '알림이 꺼져 있어요. 파트너가 완성하는지 보려면 이 페이지를 열어 두세요.',
    'No invitation link on this device. Start a new booth.': '이 기기에 초대 링크가 없어요. 새 부스를 시작하세요.',
    'No booth link on this device. Start a new booth.': '이 기기에 부스 링크가 없어요. 새 부스를 시작하세요.',
    'Copy the link by hand.': '링크를 직접 복사해 주세요.',
    'Invitation link copied.': '초대 링크를 복사했어요.',
    'Your own link is copied. Keep it private too.': '내 링크를 복사했어요. 이 링크도 다른 사람에게 보여 주지 마세요.',
    'Link copied. Paste it in a message to your partner.': '링크를 복사했어요. 파트너에게 보낼 메시지에 붙여 넣으세요.',
    'Message copied. Paste it in KakaoTalk.': '메시지를 복사했어요. 카카오톡에 붙여 넣으세요.',
    'The QR code could not load. Use Copy link instead.': 'QR 코드를 불러오지 못했어요. 대신 링크 복사를 사용하세요.',
    'Your booth and both photos are deleted.': '부스와 두 사진을 삭제했어요.',
    'This device lost the invitation key. Start a new booth to get a new link.': '이 기기에서 초대 키를 잃어버렸어요. 새 부스를 시작해 새 링크를 받으세요.',
    'This session expired before your partner added a photo. Start a new booth to make a strip.': '파트너가 사진을 더하기 전에 세션이 만료됐어요. 새 부스를 시작해 스트립을 만드세요.',
    'The link is missing its private key. Ask your partner to copy the full link again.': '링크에 비공개 키가 빠져 있어요. 파트너에게 링크 전체를 다시 복사해 달라고 하세요.',
    'This invitation is too old. Ask your partner to start a new booth.': '이 초대는 너무 오래됐어요. 파트너에게 새 부스를 시작해 달라고 하세요.',
    'The saved photo could not be shown. Reload the page.': '저장된 사진을 보여 주지 못했어요. 페이지를 새로고침하세요.',
    'Both photos are not saved yet. Come back to this link later.': '아직 두 사진이 모두 저장되지 않았어요. 나중에 이 링크로 다시 오세요.',
    'The strip is not ready yet.': '스트립이 아직 준비되지 않았어요.',
    'The file could not be made. Try again.': '파일을 만들지 못했어요. 다시 시도해 주세요.',
    'Preparing 3 sizes…': '3가지 크기를 준비하는 중…',
    'Sharing images is not available here. Use Download PNG.': '여기서는 이미지 공유를 쓸 수 없어요. PNG 다운로드를 사용하세요.',
    'Sharing images is not available here. The file was downloaded.': '여기서는 이미지 공유를 쓸 수 없어요. 파일을 내려받았어요.',
    'That link is not complete. Copy the whole invitation link from your partner.': '링크가 완전하지 않아요. 파트너에게 받은 초대 링크 전체를 복사하세요.',
    'The photo uploaded but the session did not save it. Press “Save my photo” again to retry.': '사진은 올라갔지만 세션에 저장되지 않았어요. “사진 저장”을 다시 눌러 재시도하세요.',
    'Anonymous sign-in is off. Turn on Authentication → Sign In / Providers → Anonymous sign-ins in Supabase, then reload.': '익명 로그인이 꺼져 있어요. Supabase의 Authentication → Sign In / Providers → Anonymous sign-ins를 켠 뒤 새로고침하세요.',
    'The Supabase URL or anon key in config.js is not correct.': 'config.js의 Supabase URL 또는 anon 키가 올바르지 않아요.',
    'The database refused this change. Check that supabase/schema.sql was run completely.': '데이터베이스가 이 변경을 거부했어요. supabase/schema.sql을 끝까지 실행했는지 확인하세요.',
    'The photo bucket is missing. Run supabase/schema.sql in Supabase.': '사진 버킷이 없어요. Supabase에서 supabase/schema.sql을 실행하세요.',
    'No connection to the server. Check your internet and try again.': '서버에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 시도하세요.',
    'You made several booths in the last hour. Wait a little and try again.': '지난 한 시간 동안 부스를 여러 개 만들었어요. 조금 기다렸다가 다시 시도하세요.',
    'This action is not switched on for this project yet. Run the latest supabase/schema.sql.': '이 기능은 아직 이 프로젝트에서 켜지지 않았어요. 최신 supabase/schema.sql을 실행하세요.',
    'Something went wrong. Try again.': '문제가 생겼어요. 다시 시도해 주세요.',
    'The shared booth needs its backend. Add the Supabase URL and anon key to config.js and run supabase/schema.sql. See SUPABASE-SETUP.md.': '함께 찍는 부스에는 백엔드가 필요해요. config.js에 Supabase URL과 anon 키를 넣고 supabase/schema.sql을 실행하세요. SUPABASE-SETUP.md를 참고하세요.',
    'Flip': '전환',
    'Back camera': '후면 카메라',
    'Front camera': '전면 카메라',
    'Camera': '카메라',

    /* landing + booth screens · static text */
    'Memories': '추억',
    'Our memories': '우리의 추억',
    'No strips yet. Finish a booth and it will appear here.': '아직 스트립이 없어요. 부스를 완성하면 여기에 나타나요.',
    'Finished strips you made here. They stay in this browser, even after the shared booth ends.': '이곳에서 만든 스트립이에요. 함께 찍는 부스가 끝난 뒤에도 이 브라우저에 남아요.',
    'This gallery is private to this device. Clearing your browser data removes it.': '이 갤러리는 이 기기에만 보관돼요. 브라우저 데이터를 지우면 함께 사라져요.',
    'Preparing your little memories...': '작은 추억을 준비하는 중...',
    'Created by Enzo Acidal': '만든 사람: Enzo Acidal',
    'Nudge my partner': '파트너에게 알리기',
    'Keep looking': '계속 둘러보기',
    'You have an open booth.': '열려 있는 부스가 있어요.',
    'Delete our photos now': '우리 사진 지금 삭제',
    'Use a photo instead': '대신 사진 파일 사용',
    'All 3 sizes': '3가지 크기 모두',
    'Story': '스토리',
    'Print': '인쇄',
    'Square': '정사각형',
    'Share story': '스토리 공유',
    'Share square': '정사각형 공유',
    'Share sizes': '크기별 공유',
    'Share image': '이미지 공유',
    'Download all 3 sizes': '3가지 크기 모두 다운로드',
    'Download high resolution (2×)': '고해상도 다운로드 (2×)',
    'Download strip (PNG)': '스트립 다운로드 (PNG)',
    'Print the strip': '스트립 인쇄',
    'Single photos': '개별 사진',
    'Photo strip': '포토 스트립',
    'Save your strip': '스트립 저장',
    'Save photos': '사진 저장',
    'Start a new session': '새 세션 시작',
    'Start a new LDR strip': '새 LDR 스트립 시작',
    '← Home': '← 홈',
    '← Photos': '← 사진',
    '← Setup': '← 설정',
    '← Templates': '← 템플릿',
    '← Partner photos': '← 파트너 사진',
    '← Back to editing': '← 편집으로 돌아가기',
    '↺ Retake all': '↺ 모두 다시 찍기',
    '♡ Favourites': '♡ 즐겨찾기',
    'Stop capture': '촬영 중지',
    'Get ready': '준비하세요',
    'Waiting for camera…': '카메라를 기다리는 중…',
    'Smile for the camera': '카메라를 향해 웃어 보세요',
    'Check your light, fix your hair, then press the shutter.': '빛을 확인하고 머리를 정리한 뒤 셔터를 눌러 주세요.',
    'Your pretty photos': '예쁜 사진들',
    'Choose a filter, or retake a single photo if you want a better one.': '필터를 고르거나, 더 마음에 드는 사진이 필요하면 한 장만 다시 찍어 보세요.',
    'Decorate strip': '스트립 꾸미기',
    'Pick a frame, add a few words, and tap stickers onto the strip.': '프레임을 고르고, 문구를 넣고, 스티커를 스트립에 올려 보세요.',
    'Tap a sticker on the strip to move, resize, turn or remove it.': '스트립의 스티커를 누르면 옮기거나, 크기를 바꾸거나, 돌리거나, 지울 수 있어요.',
    'Tap to add. Drag on the strip to move.': '눌러서 추가하세요. 스트립에서 끌어서 옮길 수 있어요.',
    'Download the finished strip, print it, or keep the single photos.': '완성한 스트립을 내려받거나 인쇄하거나, 개별 사진을 보관하세요.',
    'Saved as PNG, with the filter, frame, stickers, caption and date included.': '필터, 프레임, 스티커, 문구, 날짜를 모두 담아 PNG로 저장돼요.',
    'Send the file straight to Instagram, Messages or any other app on your phone.': '파일을 휴대폰의 Instagram, 메시지 등 다른 앱으로 바로 보내세요.',
    'Story, 4 × 6 print and square. Each file holds the full strip.': '스토리, 4 × 6 인쇄, 정사각형 크기예요. 각 파일에 스트립 전체가 담겨요.',
    'Step 2 of 6': '2/6 단계',
    'Step 3 of 6': '3/6 단계',
    'Step 4 of 6': '4/6 단계',
    'Step 5 of 6': '5/6 단계',
    'Step 6 of 6': '6/6 단계',
    'Layout': '레이아웃',
    'Countdown': '카운트다운',
    'Number of photos': '사진 수',
    'Choose a layout and a countdown. We remember your choices on this device.': '레이아웃과 카운트다운을 고르세요. 선택한 값은 이 기기에 기억돼요.',
    'The layout sets the number of photos. You can mix a 4-cut with the 2×2 grid.': '레이아웃에 따라 사진 수가 정해져요. 4컷과 2×2 그리드를 섞어 쓸 수 있어요.',
    'Each photo gets its own countdown. After the countdown, the booth takes the photo automatically.': '사진마다 카운트다운이 따로 있어요. 카운트다운이 끝나면 부스가 자동으로 사진을 찍어요.',
    'Your browser will ask for camera access. Nothing is uploaded.': '브라우저가 카메라 접근을 요청해요. 아무것도 업로드되지 않아요.',
    'Camera access needs HTTPS or localhost. If you blocked the camera, allow it in the address bar and press “Try again”.': '카메라를 쓰려면 HTTPS 또는 localhost가 필요해요. 카메라를 차단했다면 주소창에서 허용한 뒤 “다시 시도”를 누르세요.',
    'Open camera': '카메라 열기',
    '2 shots': '2장',
    '3 shots': '3장',
    '4 shots': '4장',
    '3 sec': '3초',
    '5 sec': '5초',
    '10 sec': '10초',
    '2-cut': '2컷',
    '3-cut': '3컷',
    '4-cut': '4컷',
    '2×2 grid': '2×2 그리드',
    'Classic 4-cut': '클래식 4컷',
    'Square · four moments': '정사각형 · 네 순간',
    'Vertical · balanced': '세로 · 균형',
    'Vertical · brand header': '세로 · 브랜드 헤더',
    'Vertical · roomy frames': '세로 · 넉넉한 프레임',
    'Vertical · slim strip': '세로 · 슬림 스트립',
    'Style': '스타일',
    'Frame': '프레임',
    'Stickers': '스티커',
    'Words': '문구',
    'Filter': '필터',
    'Background': '배경',
    'Border color': '테두리 색',
    'Border thickness': '테두리 두께',
    'Caption': '캡션',
    'Studio name': '스튜디오 이름',
    'Show the date stamp': '날짜 표시',
    'Pick your strip': '스트립 고르기',
    'Pick a look to start. You can change any color after.': '시작할 느낌을 고르세요. 색은 나중에 바꿀 수 있어요.',
    'Make it cute': '귀엽게 꾸미기',
    'Done': '완료',
    'Finish': '완성',
    'Add': '추가',
    'Clear': '지우기',
    'Leave': '나가기',
    'Mirror': '거울 모드',
    'Camera check': '카메라 확인',
    'Check your camera': '카메라 확인하기',
    'A quick test before the booth. Each partner can use a different phone or computer.': '부스 전에 빠르게 확인해 보세요. 파트너는 각자 다른 휴대폰이나 컴퓨터를 써도 돼요.',
    'This device': '이 기기',
    'Each partner\'s camera is set up on their own device. Nothing is uploaded.': '파트너마다 자기 기기에서 카메라를 설정해요. 아무것도 업로드되지 않아요.',
    'Portrait': '세로',
    'Romantic': '로맨틱',
    'Pink Romance': '핑크 로맨스',
    'Template: Pink Romance': '템플릿: 핑크 로맨스',
    '0 / 1 photos': '0 / 1장',
    '1 photo from each partner': '파트너당 1장',
    'LDR studio': 'LDR 스튜디오',
    'LDR studio · step 1 of 2': 'LDR 스튜디오 · 1/2',
    'LDR studio · step 2 of 2': 'LDR 스튜디오 · 2/2',
    'Pick a template for two': '둘을 위한 템플릿 고르기',
    'Every template holds both partners. Choose a mood, preview it, then add both sides.': '모든 템플릿에 두 사람이 들어가요. 분위기를 고르고 미리 본 뒤 양쪽 사진을 더하세요.',
    'Selected template': '선택한 템플릿',
    'Select this template': '이 템플릿 선택',
    'Selected': '선택됨',
    'Add partner photos →': '파트너 사진 추가 →',
    'Two sides, one strip': '두 사람, 한 장의 스트립',
    'Add the photos for each partner. Take them here one partner at a time, or add a photo file.': '파트너별 사진을 더하세요. 한 사람씩 여기서 찍거나 사진 파일을 추가해요.',
    'Change template': '템플릿 변경',
    'Partner A': '파트너 A',
    'Partner B': '파트너 B',
    'Open partner A camera': '파트너 A 카메라 열기',
    'Open partner B camera': '파트너 B 카메라 열기',
    'Add photo files': '사진 파일 추가',
    'Compose our strip →': '우리 스트립 만들기 →',
    'This studio works on one device.': '이 스튜디오는 한 기기에서 작동해요.',
    'Both camera passes happen here, with either photo file. For two phones at different times, use': '두 사람의 촬영이 모두 여기서 이뤄져요. 사진 파일을 써도 돼요. 서로 다른 휴대폰으로 다른 시간에 찍으려면',
    'on the home page: you save one photo, your partner opens your link later, and K-BOOTH makes the strip for you.': '홈 화면의 기능을 쓰세요. 내 사진 한 장을 저장하면 파트너가 나중에 링크를 열고, K-BOOTH가 스트립을 만들어요.',
    'Make it yours': '나만의 것으로',
    'Names, date, caption, cities and the crop of each photo. The preview updates as you type.': '이름, 날짜, 캡션, 도시, 사진 자르기를 정하세요. 입력하는 대로 미리보기가 바뀌어요.',
    'High-resolution PNG · both partners included': '고해상도 PNG · 두 사람 모두 포함',
    'You two': '두 사람',
    'Partner A name': '파트너 A 이름',
    'Partner B name': '파트너 B 이름',
    'Relationship date': '만난 날짜',
    'Partner A city': '파트너 A 도시',
    'Partner B city': '파트너 B 도시',
    'Extra decorations': '추가 장식',
    'Photo crop': '사진 자르기',
    'Zoom': '확대',
    'Move across': '좌우 이동',
    'Move up / down': '위아래 이동',
    'Reset crop': '자르기 초기화',
    'The PNG includes the template, both photos, crop, names, date, caption and cities.': 'PNG에는 템플릿, 두 사진, 자르기, 이름, 날짜, 캡션, 도시가 모두 들어가요.',
    'A little moment, just for the two of you ♡': '두 사람만을 위한 작은 순간 ♡',
    'Two places. One beautiful memory.': '두 곳, 하나의 아름다운 추억.',
    'one heart': '한 마음',
    'one strip': '한 장의 스트립',
    'same strip': '같은 스트립',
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
