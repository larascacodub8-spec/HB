/* ===== 1. Мобильное бургер-меню ===== */
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

function closeMenu() {
  if (!burger || !nav) return;
  nav.classList.remove("is-open");
  burger.classList.remove("is-open");
  burger.setAttribute("aria-expanded", "false");
}

if (burger && nav) {
  burger.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    burger.classList.toggle("is-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && !burger.contains(e.target)) {
      closeMenu();
    }
  });
}

/* ===== 2. Фон: мерцающие и падающие звёзды ===== */
const skyCanvas = document.getElementById("sky-canvas");
const skyCtx = skyCanvas ? skyCanvas.getContext("2d") : null;
let bgStars = [];
let shootingStars = [];

function initSky() {
  if (!skyCanvas || !skyCtx) return;
  skyCanvas.width = window.innerWidth;
  skyCanvas.height = window.innerHeight;
  const count = Math.min(180, Math.floor((skyCanvas.width * skyCanvas.height) / 9000));
  bgStars = Array.from({ length: count }, () => ({
    x: Math.random() * skyCanvas.width,
    y: Math.random() * skyCanvas.height,
    r: 0.5 + Math.random() * 1.4,
    alpha: 0.25 + Math.random() * 0.75,
    speed: 0.005 + Math.random() * 0.02,
    phase: Math.random() * Math.PI * 2,
    tint: Math.random() > 0.78 ? "247, 213, 139" : "245, 224, 255"
  }));
}

function spawnShootingStar() {
  if (!skyCanvas || Math.random() > 0.022 || shootingStars.length > 2) return;
  shootingStars.push({
    x: Math.random() * skyCanvas.width * 0.85,
    y: Math.random() * skyCanvas.height * 0.45,
    len: 80 + Math.random() * 90,
    speed: 8 + Math.random() * 6,
    angle: Math.PI / 5 + Math.random() * 0.15,
    life: 1
  });
}

function renderSky() {
  if (!skyCanvas || !skyCtx) return;
  skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);

  bgStars.forEach((s) => {
    s.phase += s.speed;
    const a = s.alpha * (0.55 + 0.45 * Math.sin(s.phase));
    skyCtx.beginPath();
    skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    skyCtx.fillStyle = `rgba(${s.tint}, ${a.toFixed(2)})`;
    skyCtx.fill();
  });

  spawnShootingStar();
  shootingStars = shootingStars.filter((st) => st.life > 0);
  shootingStars.forEach((st) => {
    const dx = Math.cos(st.angle) * st.len;
    const dy = Math.sin(st.angle) * st.len;
    const grad = skyCtx.createLinearGradient(st.x, st.y, st.x - dx, st.y - dy);
    grad.addColorStop(0, `rgba(255, 214, 240, ${st.life})`);
    grad.addColorStop(1, "rgba(168, 85, 247, 0)");
    skyCtx.beginPath();
    skyCtx.moveTo(st.x, st.y);
    skyCtx.lineTo(st.x - dx, st.y - dy);
    skyCtx.strokeStyle = grad;
    skyCtx.lineWidth = 1.6;
    skyCtx.stroke();

    st.x += Math.cos(st.angle) * st.speed;
    st.y += Math.sin(st.angle) * st.speed;
    st.life -= 0.018;
  });

  requestAnimationFrame(renderSky);
}

window.addEventListener("resize", initSky);
initSky();
renderSky();

/* ===== 3. Интерактивная надпись из звёзд + режим созвездия ===== */
const stCanvas = document.getElementById("star-text-canvas");
const stCtx = stCanvas ? stCanvas.getContext("2d") : null;
let starParticles = [];
let pointer = { x: -9999, y: -9999, active: false };
let constellationMode = false;

function buildStarText(scatter = true) {
  if (!stCanvas || !stCtx || !stCanvas.parentElement) return;
  const rect = stCanvas.parentElement.getBoundingClientRect();
  stCanvas.width = rect.width;
  stCanvas.height = rect.height;

  const off = document.createElement("canvas");
  off.width = stCanvas.width;
  off.height = stCanvas.height;
  const octx = off.getContext("2d");

  const isMobile = stCanvas.width < 640;
  const fontSize = isMobile
    ? Math.max(36, Math.min(56, Math.floor(stCanvas.width / 8.5)))
    : Math.max(52, Math.min(92, Math.floor(stCanvas.width / 11)));

  octx.fillStyle = "#fff";
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.font = `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;

  const centerY = stCanvas.height * 0.43;
  octx.fillText("Happy Birthday", stCanvas.width / 2, centerY - fontSize * 0.55);
  octx.fillText("My Love", stCanvas.width / 2, centerY + fontSize * 0.55);

  const data = octx.getImageData(0, 0, off.width, off.height).data;
  const step = isMobile ? 5 : 6;
  const nextParticles = [];

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = data[(y * off.width + x) * 4 + 3];
      if (alpha > 140) {
        const roll = Math.random();
        const color = roll > 0.72 ? "#f7d58b" : roll > 0.35 ? "#ff4db8" : "#c084fc";
        nextParticles.push({
          tx: x,
          ty: y,
          x: scatter ? Math.random() * stCanvas.width : x,
          y: scatter ? Math.random() * stCanvas.height : y,
          vx: 0,
          vy: 0,
          size: isMobile ? 1.15 + Math.random() * 1.1 : 1.3 + Math.random() * 1.4,
          color
        });
      }
    }
  }

  starParticles = nextParticles;
}

function animateStarText() {
  if (!stCanvas || !stCtx) return;
  stCtx.clearRect(0, 0, stCanvas.width, stCanvas.height);

  if (constellationMode) {
    stCtx.strokeStyle = "rgba(255, 77, 184, 0.16)";
    stCtx.lineWidth = 0.7;
    const stride = Math.max(1, Math.floor(starParticles.length / 260));
    for (let i = 0; i < starParticles.length; i += stride) {
      const a = starParticles[i];
      const b = starParticles[Math.min(starParticles.length - 1, i + stride)];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 42) {
        stCtx.beginPath();
        stCtx.moveTo(a.x, a.y);
        stCtx.lineTo(b.x, b.y);
        stCtx.stroke();
      }
    }
  }

  starParticles.forEach((p) => {
    p.vx += (p.tx - p.x) * 0.045;
    p.vy += (p.ty - p.y) * 0.045;

    if (pointer.active) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      const radius = 85;
      if (dist < radius && dist > 0) {
        const force = (radius - dist) / radius;
        p.vx += (dx / dist) * force * 6;
        p.vy += (dy / dist) * force * 6;
      }
    }

    p.vx *= 0.84;
    p.vy *= 0.84;
    p.x += p.vx;
    p.y += p.vy;

    stCtx.beginPath();
    stCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    stCtx.fillStyle = p.color;
    stCtx.fill();
  });

  requestAnimationFrame(animateStarText);
}

function updatePointer(clientX, clientY) {
  if (!stCanvas) return;
  const rect = stCanvas.getBoundingClientRect();
  pointer.x = clientX - rect.left;
  pointer.y = clientY - rect.top;
  pointer.active = true;
}

if (stCanvas) {
  stCanvas.addEventListener("mousemove", (e) => updatePointer(e.clientX, e.clientY));
  stCanvas.addEventListener("mouseleave", () => (pointer.active = false));
  stCanvas.addEventListener("touchstart", (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  stCanvas.addEventListener("touchmove", (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  stCanvas.addEventListener("touchend", () => (pointer.active = false));
}

const reassembleBtn = document.getElementById("reassemble-btn");
if (reassembleBtn && stCanvas) {
  reassembleBtn.addEventListener("click", () => {
    starParticles.forEach((p) => {
      p.x = Math.random() * stCanvas.width;
      p.y = Math.random() * stCanvas.height;
      p.vx = (Math.random() - 0.5) * 8;
      p.vy = (Math.random() - 0.5) * 8;
    });
  });
}

const constellationBtn = document.getElementById("constellation-btn");
if (constellationBtn) {
  constellationBtn.addEventListener("click", () => {
    constellationMode = !constellationMode;
    constellationBtn.textContent = constellationMode ? "Созвездие: вкл ✦" : "Созвездие: выкл";
  });
}

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => buildStarText(false), 180);
});

buildStarText(true);
animateStarText();

/* ===== 4. Генератор причин ===== */
const reasonsList = [
  "Ты супер милый котеночек я бы тебя обнимала и целовала целый день.",
  "Мне нравится, что ты такой умный и красивый, добрый и заботливый, и что ты всегда стараешься сделать всё правильно.",
  "С тобой никогда не скучно — ты умеешь удивлять и радовать.",
  "Ты даришь мне уверенность, что всё будет хорошо, и я знаю: с тобой я могу чувствовать себя спокойно и счастливо.",
  "Ты моя радость и я хочу, чтобы ты всегда был счастлив.",
  "Ты очень эрудированный и интересный человек, и я люблю узнавать что-то новое вместе с тобой.",
  "Хочу быть с тобой всю свою жизнь и встретиться с тобой во всех следующих жизнях"
];
let reasonIndex = 0;
const reasonTextEl = document.getElementById("reason-text");
const nextReasonBtn = document.getElementById("next-reason-btn");
if (reasonTextEl && nextReasonBtn) {
  nextReasonBtn.addEventListener("click", () => {
    reasonTextEl.textContent = reasonsList[reasonIndex % reasonsList.length];
    reasonIndex += 1;
  });
}

/* ===== 5. Подарочные коробки ===== */
const giftBoxesData = [
  {
    title: "Коробка 1",
    wish: "Ты достоин всего самого лучшего. Пусть у тебя всегда будут силы, вдохновение и крутые возможности."
  },
  {
    title: "Коробка 2",
    wish: "Всё, о чём ты мечтаешь, обязательно сбудется. Я в тебя верю и всегда буду рядом."
  },
  {
    title: "Коробка 3",
    wish: "Пусть на дорогах — и в жизни, и на байке — тебе всегда горит зелёный свет. Береги себя."
  },
  {
    title: "Коробка 4",
    wish: "Пусть каждый твой день проходит так, как ты этого желаешь. Никогда не грусти и знай, что ты моё солнышко и я всегда хочу быть рядом с тобой. ✨"
  }
];

const boxesContainer = document.getElementById("gift-boxes");
const boxesProgressEl = document.getElementById("boxes-progress");
const boxesFinaleEl = document.getElementById("boxes-finale");

if (boxesContainer) {
  giftBoxesData.forEach((box, idx) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "gift-box glass";
    el.innerHTML = `
      <span class="gift-box__emoji">🎁</span>
      <span class="gift-box__label">${box.title}</span>
    `;
    el.addEventListener("click", () => {
      if (!el.classList.contains("is-open")) {
        el.classList.add("is-open");
        el.innerHTML = `
          <span class="gift-box__emoji">✦</span>
          <p class="gift-box__wish">${box.wish}</p>
        `;
        const openedCount = boxesContainer.querySelectorAll(".gift-box.is-open").length;
        if (boxesProgressEl) {
          boxesProgressEl.textContent = `Открыто ${openedCount} из ${giftBoxesData.length} коробок`;
        }
        if (openedCount === giftBoxesData.length) {
          if (boxesFinaleEl) boxesFinaleEl.hidden = false;
          launchConfetti(100);
        } else {
          launchConfetti(55 + idx * 8);
        }
      }
    });
    boxesContainer.appendChild(el);
  });
}

/* ===== 6. Купоны желаний ===== */
const couponsData = [
  {
    title: "Вечер без споров",
    desc: "Ты сам выбираешь фильм, сериал или чем мы займёмся."
  },
  {
    title: "Расслабляющий массаж",
    desc: "В любой день, когда устанешь или просто захочется."
  },
  {
    title: "Вкусный ужин / вкусняшка",
    desc: "Твоя любимая еда по первому запросу."
  },
  {
    title: "День обнимашек и внимания",
    desc: "Максимум нежности, ноль лишних дел."
  }
];

const couponsContainer = document.getElementById("coupons-list");
if (couponsContainer) {
  couponsData.forEach((item) => {
    const el = document.createElement("div");
    el.className = "coupon glass";
    el.innerHTML = `
      <div>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </div>
      <span class="coupon__status">Активировать</span>
    `;
    el.addEventListener("click", () => {
      el.classList.toggle("is-claimed");
      const status = el.querySelector(".coupon__status");
      const claimed = el.classList.contains("is-claimed");
      if (status) status.textContent = claimed ? "Активирован ✓" : "Активировать";
      if (claimed) launchConfetti(40);
    });
    couponsContainer.appendChild(el);
  });
}

/* ===== 7. Большой мини-квиз (6 вопросов) ===== */
const quizQuestions = [
  {
    q: "Кто самый красивый, замечательный мужчина во всём мире?",
    options: ["Естественно ты", "Твоё отражение в зеркале", "Николай Николаевич", "Николаша"],
    correct: [0, 1, 2, 3],
    correctReply: (opt) => `100% попадание! «${opt}» — вне конкуренции ✦`,
    wrongReply: () => "Не-а, мимо."
  },
  {
    q: "Что случилось, когда ты пришла к нему на вождение?",
    options: [
      "Теория «все ученицы — крокодайлы» рухнула — к тебе пришла я",
      "Ты сразу выписал мне штраф за красоту",
      "Забыл, как включается поворотник",
      "Ничего, просто провёл урок"
    ],
    correct: [0, 1, 2],
    correctReply: () => "Верно! Из всех вариантов ты выбрал меня.",
    wrongReply: () => "Мимо! «Ничего, просто провёл урок» — точно не наш сценарий."
  },
  {
    q: "Главный суперскилл Николая на двух колёсах и в жизни?",
    options: [
      "10+ лет опыта на дороге",
      "Ездить только по прямой",
      "Искать инструкцию на светофоре",
      "Пугать прохожих звуком мотора"
    ],
    correct: [0, 2, 3],
    correctReply: () => "В точку: профи, инструктор, мастер на все руки и бывший кикбоксёр.",
    wrongReply: () => "Не угадал."
  },
  {
    q: "Как Николай относится к «мулям»?",
    options: [
      "Ненавидит их лютой ненавистью",
      "Коллекционирует на удачу",
      "Вообще не замечает",
      "Материт и засирает"
    ],
    correct: [3],
    correctReply: () => "Абсолютно верно: именно так и никак иначе.",
    wrongReply: () => "Неправильно"
  },
  {
    q: "Разница в 8 лет и главные приоритеты — это про что?",
    options: [
      "Он выбрал меня, потому что детям — всё самое лучшее",
      "Слишком много математики",
      "Лучше не считать",
      "Главное — чтобы был полный бак"
    ],
    correct: [0, 1, 2, 3],
    correctReply: () => "Однозначно: выбор сделан в нашу пользу, и всё самое лучшее — нам ✦",
    wrongReply: () => "Мимо."
  },
  {
    q: "Какой самый опасный формат поздравления с цветами?",
    options: [
      "Букет в правой, нож в левой",
      "Просто оставить у двери",
      "Отправить стикер в мессенджере",
      "Забыть про цветы"
    ],
    correct: [3],
    correctReply: () => "Засчитано!",
    wrongReply: () => "Подумай ещё раз, какой самый опасный вариант для тебя"
  }
];

let currentQ = 0;
let score = 0;
const answeredMap = new Map();

const quizQuestionEl = document.getElementById("quiz-question");
const quizOptionsEl = document.getElementById("quiz-options");
const quizResultEl = document.getElementById("quiz-result");
const quizProgressEl = document.getElementById("quiz-progress");
const quizNextBtn = document.getElementById("quiz-next-btn");
const quizRestartBtn = document.getElementById("quiz-restart-btn");

function renderQuestion() {
  if (!quizQuestionEl || !quizOptionsEl || !quizResultEl || !quizProgressEl || !quizNextBtn || !quizRestartBtn) {
    return;
  }
  const item = quizQuestions[currentQ];
  quizProgressEl.textContent = `Вопрос ${currentQ + 1} из ${quizQuestions.length}`;
  quizQuestionEl.textContent = item.q;
  quizOptionsEl.innerHTML = "";
  quizResultEl.textContent = "";
  quizNextBtn.hidden = true;
  quizRestartBtn.hidden = true;

  item.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-btn";
    btn.textContent = opt;

    btn.addEventListener("click", () => {
      const isCorrect = item.correct.includes(idx);

      quizOptionsEl.querySelectorAll(".quiz-btn").forEach((b, bIdx) => {
        const bIsCorrect = item.correct.includes(bIdx);
        if (bIdx === idx) {
          b.style.borderColor = isCorrect ? "#34d399" : "#fb7185";
          b.style.background = isCorrect ? "rgba(52, 211, 153, 0.2)" : "rgba(251, 113, 133, 0.2)";
        } else if (bIsCorrect) {
          b.style.borderColor = "#ff4db8";
          b.style.background = "rgba(255, 77, 184, 0.14)";
        } else {
          b.style.opacity = "0.55";
        }
      });

      if (!answeredMap.has(currentQ)) {
        answeredMap.set(currentQ, isCorrect);
        if (isCorrect) score += 1;
      } else if (answeredMap.get(currentQ) !== isCorrect) {
        score += isCorrect ? 1 : -1;
        answeredMap.set(currentQ, isCorrect);
      }

      if (isCorrect) {
        quizResultEl.textContent = item.correctReply(opt);
        launchConfetti(45);
      } else {
        quizResultEl.textContent = item.wrongReply(opt);
      }

      if (currentQ < quizQuestions.length - 1) {
        quizNextBtn.hidden = false;
      } else {
        quizRestartBtn.hidden = false;
        quizProgressEl.textContent = `Итог: ${score} из ${quizQuestions.length} верно`;
      }
    });

    quizOptionsEl.appendChild(btn);
  });
}

if (quizNextBtn) {
  quizNextBtn.addEventListener("click", () => {
    currentQ += 1;
    renderQuestion();
  });
}

if (quizRestartBtn) {
  quizRestartBtn.addEventListener("click", () => {
    currentQ = 0;
    score = 0;
    answeredMap.clear();
    renderQuestion();
  });
}

renderQuestion();

/* ===== 8. Письмо ===== */
const letterText =
  "С днем рождения, любимкинс. Я просто хочу, чтобы ты знал, как сильно я тебя люблю. " +
  "Ты правда очень классный — добрый, заботливый, внимательный, и ты всегда всё делаешь для нас. " +
  "Я вижу, какой ты молодец, как ты упорно идёшь к своим целям, как классно разбираешься в том, что любишь, " +
  "и как уверенно ведёшь себя по жизни. Ты достоин самого лучшего, что только есть в этом мире, " +
  "и я уверена: всё, о чём ты мечтаешь, обязательно сбудется. Спасибо, что ты есть у меня. " +
  "Ты моя любовь, моя радость и самое большое сокровище. С днём рождения!";

const openLetterBtn = document.getElementById("open-letter-btn");
const letterPaper = document.getElementById("letter-paper");
const typewriterEl = document.getElementById("typewriter-text");
let typingStarted = false;

if (openLetterBtn && letterPaper && typewriterEl) {
  openLetterBtn.addEventListener("click", () => {
    letterPaper.hidden = false;
    openLetterBtn.disabled = true;
    openLetterBtn.textContent = "Письмо открыто ✦";
    launchConfetti(60);

    if (typingStarted) return;
    typingStarted = true;
    let i = 0;
    const timer = setInterval(() => {
      typewriterEl.textContent += letterText[i];
      i += 1;
      if (i >= letterText.length) clearInterval(timer);
    }, 24);
  });
}

/* ===== 9. Лайтбокс ===== */
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxClose = document.getElementById("lightbox-close");

document.querySelectorAll(".photo-card").forEach((card) => {
  card.addEventListener("click", () => {
    const img = card.querySelector("img");
    if (!lightbox || !lightboxImg || !img) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    if (lightboxCaption) lightboxCaption.textContent = card.dataset.caption || "";
    lightbox.hidden = false;
  });
});

function closeLightbox() {
  if (lightbox) lightbox.hidden = true;
}

if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
if (lightbox) {
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (lightbox && !lightbox.hidden) closeLightbox();
    closeMenu();
  }
});

/* ===== 10. Плавное появление секций ===== */
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

/* ===== 11. Конфетти ===== */
const cCanvas = document.getElementById("confetti-canvas");
const cCtx = cCanvas ? cCanvas.getContext("2d") : null;
let particles = [];

function resizeConfetti() {
  if (!cCanvas) return;
  cCanvas.width = window.innerWidth;
  cCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeConfetti);
resizeConfetti();

function launchConfetti(count = 60) {
  if (!cCanvas) return;
  const colors = ["#ff4db8", "#a855f7", "#c084fc", "#f7d58b", "#ffd6f0"];
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: Math.random() * cCanvas.width,
      y: -20 - Math.random() * 80,
      size: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2
    });
  }
}

function renderConfetti() {
  if (!cCanvas || !cCtx) return;
  cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
  particles = particles.filter((p) => p.y < cCanvas.height + 30);
  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    cCtx.save();
    cCtx.translate(p.x, p.y);
    cCtx.rotate(p.rot);
    cCtx.fillStyle = p.color;
    cCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    cCtx.restore();
  });
  requestAnimationFrame(renderConfetti);
}
renderConfetti();
