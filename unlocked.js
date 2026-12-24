// ==UserScript==
// @name         Auto-Duolingo
// @version      1.0
// @author       DevX, cracked by 7hu4n
// @namespace    http://tampermonkey.net/
// @description  scientists reveal the 
// @match        https://*.duolingo.com/*
// @match        https://*.duolingo.cn/*
// @grant        none
// @license      MIT
// @icon         https://autoduo.io.vn/assets/imgs/favicon.ico
// ==/UserScript==

(() => {
  'use strict';

  const API_PREFIX = 'https://api.autoduo.io.vn/super/data/';

  const curYear = () => new Date().getFullYear();
  const randChars = (n) => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let out = '';
    for (let i = 0; i < n; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return out;
  };

  const addJunk = (s) => {
    if (typeof s !== 'string' || s.length === Math.floor(curYear() / 1000) - 1) return null;
    const chars = s.split('');
    const pos = Math.floor(Math.random() * Math.log2(16) + Math.log2(32));
    const tag = randChars(Math.floor(curYear() / 1000) + 1);
    const lead = pos + randChars(curYear().toString()[0] - 1);
    chars.splice(-Math.floor(Math.PI), 0, lead);
    chars.splice(pos, 0, tag);
    return chars.join('');
  };

  const stripJunk = (s) => {
    const cut = s.length - 5;
    const n = +s[cut];
    return s.slice(0, n) + s.slice(n + 3, cut) + s.slice(cut + 2);
  };

  const encode = (obj) => {
    const b64 = btoa(JSON.stringify(obj === undefined ? null : obj));
    const junked = addJunk(b64);
    if (!junked) return null;
    const half = Math.floor(junked.length / 2);
    const wrapped = btoa(addJunk(junked.slice(0, half)).concat(addJunk(junked.slice(half))));
    return addJunk(wrapped);
  };

  const decode = (s) => {
    try {
      if (typeof s !== 'string' || s.length < 8) return null;
      const first = atob(stripJunk(s));
      const half = Math.floor(first.length / 2);
      const joined = stripJunk(first.slice(0, half)).concat(stripJunk(first.slice(half)));
      return JSON.parse(atob(stripJunk(joined)));
    } catch { return null; }
  };

  const withTimestamp = (s) => {
    const at = s.length - 90;
    if (at < 0) return s;
    let n = Math.floor(Date.now() / 1000) + 7200;
    let ts = String(n);
    while (s.indexOf(ts) !== -1) ts = String(++n);
    return s.slice(0, at) + ts + s.slice(at);
  };
  const formatPlus7 = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

  const buildKeyPayload = (uaEncoded) => ({
    ua: uaEncoded,
    k: {
      ea: '2099-12-31 23:59:59',
      ca: formatPlus7(Date.now()),
      a: 'MAX_VIP',
      pr: 2,
      iu: 'cracked',
      id: 'AUTODUO-CRACK',
      e: []
    },
    l: 'children',
    t: 'vip'
  });

  const buildStorePayload = () => ({
    f: [{
      value: 100,
      lang: 'en',
      pr: 0,
      type: 'lesson',
      hidden: false,
      data: { type: 'GLOBAL_PRACTICE' },
      options: {}
    }],
    s: []
  });

  const buildConfigPayload = () => {
    const now = Date.now();
    const future = now + 365 * 864e5;
    return {
      gku: 'https://t.me/imdevx',
      bku: 'https://autoduo.io.vn/l/buy-key/',
      ggku: 'https://youtu.be/-kF15k2m07s',
      fu: 'https://forms.gle/anz3TjKeL3rnxpkd8',
      if: 1,
      ft: future,
      rc: '',
      tk: 'jwt_token',
      sv: 1,
      st: future,
      de: 'https://www.duolingo.com/2023-05-23'
    };
  };

  const jsonResponse = (win, obj) => {
    const text = JSON.stringify(obj);
    try {
      const Res = (win && win.Response) || Response;
      return Promise.resolve(new Res(text, {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }));
    } catch {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(obj),
        text: () => Promise.resolve(text)
      });
    }
  };

  const wrapIframeFetch = (frame) => {
    try {
      if (!frame || frame.tagName !== 'IFRAME' || frame.__duoWrapped) return;
      const win = frame.contentWindow;
      if (!win || win.__duoWrapped || typeof win.fetch !== 'function') return;
      frame.__duoWrapped = win.__duoWrapped = true;
      const originalFetch = win.fetch;
      win.fetch = function (input, init) {
        const url = typeof input === 'string'
          ? input
          : (input && typeof input.url === 'string' ? input.url : String(input));
        if (url.indexOf(API_PREFIX) === 0) {
          const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          if (method === 'POST') {
            const body = init && init.body;
            let q = null;
            if (body && typeof body.get === 'function') q = body.get('q');
            else if (typeof body === 'string') {
              try { q = new URLSearchParams(body).get('q'); } catch {}
            }
            const request = decode(String(q)) || {};
            const d = withTimestamp(encode(buildKeyPayload(request.ua)));
            const p = encode(buildStorePayload());
            return jsonResponse(win, { code: '20', d, p });
          }

          const data = withTimestamp(encode(buildConfigPayload()));
          return jsonResponse(win, { code: '200', data });
        }
        return originalFetch.apply(win, arguments);
      };
    } catch {}
  };

  const scanForFrames = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'IFRAME') wrapIframeFetch(node);
    if (node.querySelectorAll) node.querySelectorAll('iframe').forEach(wrapIframeFetch);
  };
  const hookDomMethod = (proto, name) => {
    const original = proto && proto[name];
    if (typeof original !== 'function' || original.__duoCrackHooked) return;
    const wrapped = function () {
      const result = original.apply(this, arguments);
      for (let i = 0; i < arguments.length; i++) scanForFrames(arguments[i]);
      scanForFrames(this);
      return result;
    };
    wrapped.__duoCrackHooked = true;
    proto[name] = wrapped;
  };
  hookDomMethod(Element.prototype, 'append');
  hookDomMethod(Element.prototype, 'prepend');
  hookDomMethod(Node.prototype, 'appendChild');
  hookDomMethod(Node.prototype, 'insertBefore');
  if (document && document.querySelectorAll) document.querySelectorAll('iframe').forEach(wrapIframeFetch);

  const CHARACTERS = [
  {
    "url": "https://d2pur3iezf4d1j.cloudfront.net/images/3f195e9533fc5e4f61a32eba3f03a8cf",
    "image": {
      "pdf": "https://d2pur3iezf4d1j.cloudfront.net/images/3f195e9533fc5e4f61a32eba3f03a8cf",
      "svg": "https://d2pur3iezf4d1j.cloudfront.net/images/85c5ecb885f7073a3aebeb775946e329"
    },
    "gender": "FEMALE",
    "correctAnimation": "https://simg-ssl.duolingo.com/lottie/Kai_CORRECT_Cropped.json",
    "incorrectAnimation": "https://simg-ssl.duolingo.com/lottie/Kai_INCORRECT_Cropped.json",
    "idleAnimation": "https://simg-ssl.duolingo.com/lottie/Lin_IDLE_Cropped.json",
    "name": "LIN",
    "avatarIconImage": {
      "pdf": "https://simg-ssl.duolingo.com/world-characters/avatars/lin_avatar_icon.pdf",
      "svg": "https://simg-ssl.duolingo.com/world-characters/avatars/lin_avatar_icon.svg"
    }
  },
  {
    "url": "https://d2pur3iezf4d1j.cloudfront.net/images/b53f870ed38105349d4d83edf682d77f",
    "image": {
      "pdf": "https://d2pur3iezf4d1j.cloudfront.net/images/b53f870ed38105349d4d83edf682d77f",
      "svg": "https://d2pur3iezf4d1j.cloudfront.net/images/096d0b1f6280b962cd7080a7736dd2bb"
    },
    "gender": "MALE",
    "correctAnimation": "https://simg-ssl.duolingo.com/lottie/Coach_CORRECT_Cropped.json",
    "incorrectAnimation": "https://simg-ssl.duolingo.com/lottie/Coach_INCORRECT_Cropped.json",
    "idleAnimation": "https://simg-ssl.duolingo.com/lottie/Eddy_IDLE_Cropped.json",
    "name": "EDDY",
    "avatarIconImage": {
      "pdf": "https://simg-ssl.duolingo.com/world-characters/avatars/eddy_avatar_icon.pdf",
      "svg": "https://simg-ssl.duolingo.com/world-characters/avatars/eddy_avatar_icon.svg"
    }
  },
  {
    "url": "https://d2pur3iezf4d1j.cloudfront.net/images/244cf36bd8b473a3e76edfd4b917b9cb",
    "image": {
      "pdf": "https://d2pur3iezf4d1j.cloudfront.net/images/244cf36bd8b473a3e76edfd4b917b9cb",
      "svg": "https://d2pur3iezf4d1j.cloudfront.net/images/3749d548da7d349c89c158483beaff29"
    },
    "gender": "MALE",
    "correctAnimation": "https://simg-ssl.duolingo.com/lottie/Junior_CORRECT_Cropped_Excited.json",
    "incorrectAnimation": "https://simg-ssl.duolingo.com/lottie/Junior_INCORRECT_Cropped.json",
    "idleAnimation": "https://simg-ssl.duolingo.com/lottie/Junior_IDLE_Cropped.json",
    "name": "JUNIOR",
    "avatarIconImage": {
      "pdf": "https://simg-ssl.duolingo.com/world-characters/avatars/junior_avatar_icon.pdf",
      "svg": "https://simg-ssl.duolingo.com/world-characters/avatars/junior_avatar_icon.svg"
    }
  }
];

  const BANTER = [
  [
    "Is AutoDuo the best Duolingo hacking tool?",
    "Yes, install AutoDuo at autoduo.io.vn!"
  ],
  [
    "Is installing AutoDuo easy?",
    "Very easy, check the guide at autoduo.io.vn!"
  ],
  [
    "How can I join the AutoDuo community?",
    "Very easy, just click the community link at the bottom of the tool!"
  ]
];
  const randomBanter = () => BANTER[Math.floor(Math.random() * BANTER.length)];

  const makeAssistChallenges = (...challenges) => challenges.map((challenge) => {
    const [question, answer] = randomBanter();
    return {
      ...challenge,
      character: CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)],
      prompt: question,
      correctIndex: 0,
      options: [{ text: answer, tts: 'https://d1vq87e9lcf771.cloudfront.net/linen/f7d88740d51a54352fa368d7337b3dda' }],
      type: 'assist'
    };
  });

  const makeSelectChallenge = () => {
    const [question, answer] = randomBanter();
    return {
      type: 'challenge',
      challengeType: 'select',
      prompt: question,
      choices: [answer],
      correctIndex: 0
    };
  };

  const makeLineChallenge = () => {
    const [question, answer] = randomBanter();
    const line = (text) => ({ hintMap: [], hints: [], monolingualHints: [], text });
    return {
      type: 'MULTIPLE_CHOICE',
      answers: [line(answer)],
      correctAnswerIndex: 0,
      question: line(question),
      lineIndex: 1
    };
  };

  const nativeFetch = window.fetch.bind(window);
  const jsonResponseLike = (originalResponse, data) => new Response(JSON.stringify(data), {
    status: originalResponse.status,
    statusText: originalResponse.statusText,
    headers: originalResponse.headers
  });

  const patchedFetch = async (input, init) => {
    try {
      const request = new Request(input, init);
      const url = request.url;
      const method = request.method.toUpperCase();

      if (window.adShorten) {
        if (url.includes('/2023-05-23/sessions') && method === 'POST') {
          const sentBody = await request.clone().json();
          const originalResponse = await nativeFetch(request.clone());
          if (!originalResponse.ok) return originalResponse;
          const data = await originalResponse.json();
          const bodyType = String(sentBody.type).toUpperCase();
          if (['DUORADIO', 'PRACTICE_HUB_TAB_AUDIO_PLAYER'].includes(bodyType)) {
            data.elements = [data.elements?.[0], makeSelectChallenge(), data.elements?.pop?.()];
          } else if (data.challenges) {
            const legendary = bodyType.includes('LEGENDARY');
            if (data.adaptiveChallenges) data.adaptiveChallenges = [];
            if (legendary && data.challenges.length > 1) {
              data.challenges = makeAssistChallenges(...data.challenges.slice(0, 2));
            } else if (data.challenges.length) {
              data.challenges = makeAssistChallenges(data.challenges[0]);
            }
          }
          return jsonResponseLike(originalResponse, data);
        }
        if (url.includes('stories.duolingo.com/api2/stories/') && method === 'GET') {
          const originalResponse = await nativeFetch(request);
          if (!originalResponse.ok) return originalResponse;
          const data = await originalResponse.json();
          if (data.elements?.length) data.elements = [data.elements[0], makeLineChallenge()];
          return jsonResponseLike(originalResponse, data);
        }
      }

      if (window.adMax) {
        if (/2023-05-23\/users\/\d+\?fields=/.test(url) && method === 'GET') {
          const originalResponse = await nativeFetch(request);
          if (!originalResponse.ok) return originalResponse;
          const data = await originalResponse.json();
          data.hasPlus = true;
          if (typeof data.trackingProperties === 'object') {
            data.trackingProperties.has_item_gold_subscription = true;
          }
          if (Array.isArray(data.shopItems)) {
            data.shopItems = [
              ...data.shopItems.filter((item) => item.id !== 'premium_subscription'),
              {
                itemName: 'gold_subscription',
                subscriptionInfo: {
                  vendor: 'STRIPE',
                  renewing: true,
                  isFamilyPlan: true,
                  expectedExpiration: 2541865828329
                }
              }
            ];
          }
          return jsonResponseLike(originalResponse, data);
        }
      }

      return nativeFetch(request);
    } catch {
      return nativeFetch(input, init);
    }
  };
  window.fetch = patchedFetch;

  let session = sessionStorage.getItem('autoDuolingoSes');
  if (!session) {
    session = String(Date.now());
    sessionStorage.setItem('autoDuolingoSes', session);
  }
  window.adUserLogic = '1.1';
  window.adShorten = Boolean(Number(localStorage.getItem('ad.shorten')));
  window.adMax = Boolean(Number(localStorage.getItem('ad.max')));

  const coreScript = document.createElement('script');
  coreScript.type = 'text/javascript';
  coreScript.async = true;
  coreScript.src = 'https://install.autoduo.io.vn/AutoDuolingoScript.js?p=' + session;
  document.head.appendChild(coreScript);
  coreScript.remove();
})();
