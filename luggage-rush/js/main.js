(function () {
      "use strict";

      /* =====================================================================
         1. WEB AUDIO API SYNTHESIZER (NO EXTERNAL AUDIO FILES)
      ===================================================================== */
      const SFX = {
        ctx: null,
        muted: false,
        init() {
          if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
          }
          if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        },
        toggle() { this.muted = !this.muted; return this.muted; },
        tone(freq, dur, type = "sine", vol = 0.13, delay = 0, slideTo = null) {
          if (this.muted) return;
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime + delay;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.025);
        },
        click() { this.tone(540, 0.05, "triangle", 0.09, 0, 680); },
        bagThud(heavyLevel) {
          // 0 = light, 1 = medium, 2 = heavy (diegetic weight cue!)
          if (heavyLevel === 0) {
            this.tone(360, 0.08, "sine", 0.09, 0, 260);
          } else if (heavyLevel === 1) {
            this.tone(210, 0.12, "triangle", 0.13, 0, 125);
          } else {
            this.tone(118, 0.19, "sawtooth", 0.16, 0, 52);
            this.tone(86, 0.22, "triangle", 0.18, 0.02, 42);
          }
        },
        unpack() { this.tone(420, 0.08, "sine", 0.08, 0, 560); },
        laneSwitch() { this.tone(260, 0.08, "sine", 0.06, 0, 400); },
        hornBump() {
          this.tone(130, 0.18, "sawtooth", 0.16, 0, 58);
          this.tone(415, 0.15, "sawtooth", 0.10, 0.03, 395);
          this.tone(523, 0.15, "sawtooth", 0.09, 0.04, 495);
        },
        boost() {
          [587, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.13, "triangle", 0.12, i * 0.045));
        },
        cartRoll() {
          this.tone(180, 0.09, "triangle", 0.08, 0, 220);
          this.tone(240, 0.09, "triangle", 0.08, 0.09, 280);
        },
        fidsChime() {
          // Classic airport PA chime
          this.tone(523.25, 0.22, "sine", 0.12, 0);
          this.tone(659.25, 0.22, "sine", 0.12, 0.16);
          this.tone(783.99, 0.34, "sine", 0.13, 0.32);
        },
        scalePass() {
          [523.25, 659.25, 1046.5].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.14, i * 0.07));
        },
        scaleFail() {
          this.tone(180, 0.24, "sawtooth", 0.15, 0, 155);
          this.tone(160, 0.30, "sawtooth", 0.16, 0.22, 125);
        },
        printer() {
          for (let i = 0; i < 6; i++) this.tone(720 + (i % 2) * 140, 0.04, "square", 0.05, i * 0.055);
          this.tone(987.77, 0.2, "sine", 0.12, 0.36);
        },
        scannerBeep(pass) {
          if (pass) {
            this.tone(880, 0.14, "sine", 0.13, 0);
            this.tone(1174.66, 0.22, "triangle", 0.14, 0.12);
          } else {
            this.tone(980, 0.16, "square", 0.13, 0);
            this.tone(980, 0.16, "square", 0.13, 0.2);
            this.tone(980, 0.22, "square", 0.14, 0.4);
          }
        },
        tick() { this.tone(880, 0.045, "sine", 0.06, 0, 680); },
        victory() {
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => this.tone(f, 0.26, "triangle", 0.14, i * 0.08));
        },
        gameOver() {
          this.tone(330, 0.22, "sawtooth", 0.11, 0, 270);
          this.tone(245, 0.26, "sawtooth", 0.11, 0.24, 195);
          this.tone(175, 0.42, "sawtooth", 0.12, 0.5, 120);
        }
      };

      /* =====================================================================
         2. CONFETTI PARTICLE SYSTEM
      ===================================================================== */
      const confettiCanvas = document.getElementById("confetti-canvas");
      const cCtx = confettiCanvas.getContext("2d");
      let confetti = [];

      function burstConfetti(count = 65) {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
        const colors = ["#ee5d45", "#f2a922", "#158a80", "#2563eb", "#22c55e", "#ec4899"];
        for (let i = 0; i < count; i++) {
          confetti.push({
            x: window.innerWidth * (0.2 + Math.random() * 0.6),
            y: window.innerHeight * 0.3,
            vx: (Math.random() - 0.5) * 420,
            vy: -180 - Math.random() * 280,
            size: 6 + Math.random() * 6,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 10,
            color: colors[i % colors.length],
            life: 2.2 + Math.random() * 0.8
          });
        }
      }

      function updateConfetti(dt) {
        if (!confetti.length) return;
        cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        confetti.forEach(p => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 560 * dt;
          p.rot += p.vr * dt;
          p.life -= dt;
          cCtx.save();
          cCtx.translate(p.x, p.y);
          cCtx.rotate(p.rot);
          cCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
          cCtx.fillStyle = p.color;
          cCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          cCtx.restore();
        });
        confetti = confetti.filter(p => p.life > 0);
      }

      /* =====================================================================
         3. LEVEL 1 CATALOG (HIDDEN WEIGHTS — NEVER DISPLAYED IN L1 OR L2!)
      ===================================================================== */
      const AIRLINE_LIMIT_KG = 20.0;
      const TOTAL_RUSH_SECONDS = 130; // 2:10 continuous overall timer
      const L1_SUITCASE_REQ_COUNT = 5;

      const SWEATER_SVG = `<svg class="neck-pillow-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M22 10 L10 18 L4 36 L14 40 L18 26 L18 54 L46 54 L46 26 L50 40 L60 36 L54 18 L42 10 Q32 17 22 10 Z" fill="#ef4444" stroke="#991b1b" stroke-width="3.2" stroke-linejoin="round"/><path d="M22 10 Q32 17 42 10" fill="none" stroke="#fef2f2" stroke-width="3.5" stroke-linecap="round"/><line x1="18" y1="30" x2="46" y2="30" stroke="#fde047" stroke-width="4"/><line x1="18" y1="39" x2="46" y2="39" stroke="#fef2f2" stroke-width="3" stroke-dasharray="5 4"/><rect x="18" y="48" width="28" height="6" rx="2" fill="#b91c1c"/></svg>`;
      const NECK_PILLOW_SVG = `<svg class="neck-pillow-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 48 C10 34 12 12 32 12 C52 12 54 34 50 48 C48 54 41 55 38 49 C36 44 40 37 40 31 C40 24 36 22 32 22 C28 22 24 24 24 31 C24 37 28 44 26 49 C23 55 16 54 14 48 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="4" stroke-linejoin="round"/><path d="M22 18 Q32 14 42 18" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/></svg>`;

      const FLIGHT_ROUTES = [
        { code: "VR-408",  dest: "BALI",       gate: "G14" },
        { code: "SKY-219", dest: "PARIS",      gate: "G08" },
        { code: "AZ-704",  dest: "TOKYO",      gate: "G03" },
        { code: "OA-881",  dest: "SYDNEY",     gate: "G21" },
        { code: "SUN-512", dest: "MALDIVES",   gate: "G11" },
        { code: "JET-615", dest: "DUBAI",      gate: "G05" },
        { code: "PAC-142", dest: "HAWAII",     gate: "G19" },
        { code: "MED-908", dest: "SANTORINI",  gate: "G07" },
        { code: "ALP-330", dest: "ZURICH",     gate: "G12" },
        { code: "AUR-477", dest: "REYKJAVIK",  gate: "G16" }
      ];

      // 30 distinct items: Mandatory Handbag items + Electronic decoys + Suitcase items (clothes, shoes, jackets, flip-flops, heels, sweaters, foods, snacks & decoys)
      const BAG_COLOR_PALETTE = [
        { id: "red",    name: "Red",    hex: "#ef4444", dark: "#991b1b", idx: 0 },
        { id: "blue",   name: "Blue",   hex: "#3b82f6", dark: "#1e40af", idx: 1 },
        { id: "green",  name: "Green",  hex: "#10b981", dark: "#065f46", idx: 2 },
        { id: "amber",  name: "Yellow", hex: "#f59e0b", dark: "#92400e", idx: 3 },
        { id: "purple", name: "Purple", hex: "#8b5cf6", dark: "#5b21b6", idx: 4 }
      ];

      function makeSuitcaseSVG(color) {
        return `<svg viewBox="0 0 96 96" width="84" height="84" aria-hidden="true">
          <rect x="34" y="10" width="28" height="14" rx="5" fill="none" stroke="#1e293b" stroke-width="5"/>
          <rect x="18" y="22" width="60" height="60" rx="12" fill="${color.hex}" stroke="${color.dark}" stroke-width="4"/>
          <line x1="33" y1="28" x2="33" y2="76" stroke="rgba(255,255,255,0.45)" stroke-width="4" stroke-linecap="round"/>
          <line x1="48" y1="28" x2="48" y2="76" stroke="rgba(255,255,255,0.45)" stroke-width="4" stroke-linecap="round"/>
          <line x1="63" y1="28" x2="63" y2="76" stroke="rgba(255,255,255,0.45)" stroke-width="4" stroke-linecap="round"/>
          <circle cx="28" cy="86" r="5" fill="#1e293b"/><circle cx="68" cy="86" r="5" fill="#1e293b"/>
        </svg>`;
      }

      function makeHandbagSVG(color) {
        return `<svg viewBox="0 0 96 96" width="84" height="84" aria-hidden="true">
          <path d="M32 34 C32 16 64 16 64 34" fill="none" stroke="${color.dark}" stroke-width="6" stroke-linecap="round"/>
          <path d="M16 36 L80 36 L74 80 C73 84 69 86 65 86 L31 86 C27 86 23 84 22 80 Z" fill="${color.hex}" stroke="${color.dark}" stroke-width="4" stroke-linejoin="round"/>
          <rect x="41" y="48" width="14" height="10" rx="3" fill="#fde047" stroke="${color.dark}" stroke-width="2.5"/>
        </svg>`;
      }

      const L1_ELECTRONIC_REQ_COUNT = 5;

      const PACK_ITEMS = [
        // Mandatory Handbag Items (5)
        { id: "mobile",     name: "Mobile",        emoji: "📱",            bag: "handbag",  pts: 220, hiddenKg: 0.3, size: "sm", heavy: 0 },
        { id: "camera",     name: "Camera",        emoji: "📷",            bag: "handbag",  pts: 260, hiddenKg: 1.1, size: "md", heavy: 1 },
        { id: "powerbank",  name: "Power Bank",    emoji: "🔋",            bag: "handbag",  pts: 200, hiddenKg: 0.6, size: "sm", heavy: 1 },
        { id: "charger",    name: "Charger Cable", emoji: "🔌",            bag: "handbag",  pts: 180, hiddenKg: 0.3, size: "sm", heavy: 0 },
        { id: "neckpillow", name: "Neck Pillow",   emoji: NECK_PILLOW_SVG, bag: "suitcase", pts: 200, hiddenKg: 0.5, size: "md", heavy: 0 },
        // Extra Handbag Electronics / Cabin Decoys (7)
        { id: "laptop",     name: "Laptop",        emoji: "💻",            bag: "handbag",  pts: 300, hiddenKg: 1.8, size: "md", heavy: 2 },
        { id: "headphones", name: "Headphones",    emoji: "🎧",            bag: "handbag",  pts: 190, hiddenKg: 0.4, size: "sm", heavy: 0 },
        { id: "passport",   name: "Passport",      emoji: "📘",            bag: "suitcase", pts: 180, hiddenKg: 0.2, size: "sm", heavy: 0 },
        { id: "watch",      name: "Watch",         emoji: "⌚",            bag: "handbag",  pts: 170, hiddenKg: 0.2, size: "sm", heavy: 0 },
        { id: "flashlight", name: "Flashlight",    emoji: "🔦",            bag: "handbag",  pts: 160, hiddenKg: 0.5, size: "sm", heavy: 1 },
        { id: "keys",       name: "Keys",          emoji: "🔑",            bag: "suitcase", pts: 150, hiddenKg: 0.2, size: "sm", heavy: 0 },
        { id: "medicine",   name: "Medicine",      emoji: "💊",            bag: "suitcase", pts: 170, hiddenKg: 0.3, size: "sm", heavy: 0 },
        // Suitcase Items (18 — clothes, shoes, jacket, flip-flops, heels, sweater, foods, snacks & decoys)
        { id: "clothes",    name: "Clothes",       emoji: "👕",            bag: "suitcase", pts: 220, hiddenKg: 3.4, size: "lg", heavy: 1 },
        { id: "shoes",      name: "Shoes",         emoji: "👟",            bag: "suitcase", pts: 200, hiddenKg: 2.5, size: "md", heavy: 1 },
        { id: "jacket",     name: "Jacket",        emoji: "🧥",            bag: "suitcase", pts: 230, hiddenKg: 2.8, size: "lg", heavy: 1 },
        { id: "flipflops",  name: "Flip-Flops",    emoji: "🩴",            bag: "suitcase", pts: 160, hiddenKg: 1.0, size: "sm", heavy: 0 },
        { id: "heels",      name: "Heels",         emoji: "👠",            bag: "suitcase", pts: 210, hiddenKg: 2.2, size: "md", heavy: 1 },
        { id: "sweater",    name: "Sweater",       emoji: SWEATER_SVG,     bag: "suitcase", pts: 200, hiddenKg: 2.4, size: "lg", heavy: 1 },
        { id: "food",       name: "Travel Food",   emoji: "🍱",            bag: "suitcase", pts: 190, hiddenKg: 2.1, size: "md", heavy: 1 },
        { id: "snacks",     name: "Snacks",        emoji: "🥨",            bag: "suitcase", pts: 170, hiddenKg: 1.2, size: "sm", heavy: 0 },
        { id: "toiletries", name: "Toiletries",    emoji: "🧴",            bag: "suitcase", pts: 180, hiddenKg: 2.0, size: "md", heavy: 1 },
        { id: "sunglasses", name: "Sunglasses",    emoji: "🕶️",            bag: "suitcase", pts: 150, hiddenKg: 0.5, size: "sm", heavy: 0 },
        { id: "gifts",      name: "Gifts",         emoji: "🎁",            bag: "suitcase", pts: 340, hiddenKg: 3.8, size: "lg", heavy: 2 },
        { id: "boots",      name: "Boots",         emoji: "🥾",            bag: "suitcase", pts: 260, hiddenKg: 3.5, size: "lg", heavy: 2 },
        { id: "umbrella",   name: "Umbrella",      emoji: "☂️",            bag: "suitcase", pts: 160, hiddenKg: 1.4, size: "md", heavy: 0 },
        { id: "hat",        name: "Sun Hat",       emoji: "👒",            bag: "suitcase", pts: 150, hiddenKg: 0.7, size: "sm", heavy: 0 },
        { id: "swimwear",   name: "Swimwear",      emoji: "🩳",            bag: "suitcase", pts: 170, hiddenKg: 0.9, size: "sm", heavy: 0 },
        { id: "scarf",      name: "Scarf",         emoji: "🧣",            bag: "suitcase", pts: 160, hiddenKg: 0.8, size: "sm", heavy: 0 },
        { id: "dress",      name: "Dress",         emoji: "👗",            bag: "suitcase", pts: 210, hiddenKg: 2.0, size: "md", heavy: 1 },
        { id: "socks",      name: "Socks",         emoji: "🧦",            bag: "suitcase", pts: 150, hiddenKg: 0.7, size: "sm", heavy: 0 }
      ];

      const ITEM_RIDDLES = {
        mobile:     "I fit in your pocket, ring when friends call, and let you text from anywhere.",
        camera:     "I have a lens that blinks with a flash to freeze your vacation memories.",
        powerbank:  "I am a pocket-sized backup battery that revives dead gadgets on the go.",
        charger:    "I have a plug and a cord that feeds power from the wall to your device.",
        neckpillow: "I am U-shaped and soft, hugging your shoulders so you can nap on a flight.",
        laptop:     "I fold open like a book with a keyboard and screen for work or movies.",
        headphones: "I sit over your ears so only you can hear your music on the plane.",
        passport:   "I am a small official booklet stamped at borders to let you fly abroad.",
        watch:      "I have a face and tick all day while strapped around your wrist.",
        flashlight: "Press my button in the dark and I shine a bright beam ahead.",
        keys:       "I have metal teeth that unlock doors and suitcases.",
        medicine:   "I come in capsules to help you feel better when you're unwell.",
        clothes:    "I'm an everyday tee you wear on your upper body.",
        shoes:      "I'm a sporty laced pair built for walking and running through terminals.",
        jacket:     "I'm a zip-up outer layer you throw on when the weather turns chilly.",
        flipflops:  "I'm open-toed beach footwear that slaps lightly with every step.",
        heels:      "I'm dressy party footwear that lifts you taller off the ground.",
        sweater:    "I'm a cozy knitted pullover that keeps your torso warm.",
        food:       "I'm a packed meal box meant to fill you up on a long journey.",
        snacks:     "I'm a salty, twisted crunchy treat you nibble between meals.",
        toiletries: "I'm a travel bottle of lotion or soap for freshening up.",
        sunglasses: "I have dark tinted lenses that shield your eyes from bright sunshine.",
        gifts:      "I'm wrapped in a box with a ribbon bow, meant to surprise someone.",
        boots:      "I'm sturdy ankle-high footwear built for rugged trails and cold weather.",
        umbrella:   "I open up like a mini roof to keep rain off your head.",
        hat:        "I have a wide brim and sit on your head to shade you from the sun.",
        swimwear:   "I'm quick-dry shorts made for diving into the pool or ocean.",
        scarf:      "I'm a long cozy strip of fabric you wrap around your neck.",
        dress:      "I'm a one-piece flowing outfit worn from shoulders to knees.",
        socks:      "I'm a soft knit pair you slip onto your feet before putting on shoes."
      };


      function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      }

      const LB_KEY = "valr_recent_lb_v1";
      const USER_KEY = "valr_last_user_v1";

      function loadLeaderboard() {
        try {
          const raw = localStorage.getItem(LB_KEY);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.slice(0, 3) : [];
        } catch (_) {
          return [];
        }
      }

      function recordLeaderboard(name, score, won) {
        const cleanName = (name || "").trim().slice(0, 18) || "Traveler";
        const prev = loadLeaderboard();
        const next = [{ name: cleanName, score: Math.round(score), won: Boolean(won) }, ...prev].slice(0, 3);
        try {
          localStorage.setItem(LB_KEY, JSON.stringify(next));
          localStorage.setItem(USER_KEY, cleanName);
        } catch (_) {}
        renderLeaderboards();
      }

      function renderLeaderboards() {
        const entries = loadLeaderboard();
        const html = entries.length
          ? entries.map((e, idx) => `
              <div class="lb-row">
                <span class="lb-name"><span>#${idx + 1}</span><span>${e.won ? "🛫" : "⏱️"}</span><span>${e.name.replace(/[<>&"]/g, "")}</span></span>
                <span class="lb-score">${e.score} pts</span>
              </div>
            `).join("")
          : `<div style="font-size:0.78rem;color:var(--muted);padding:4px 2px;">No flights logged yet — be the first traveler!</div>`;
        const sEl = document.getElementById("start-leaderboard");
        const eEl = document.getElementById("end-leaderboard");
        const topEl = document.getElementById("hud-prev-scores");
        if (sEl) sEl.innerHTML = html;
        if (eEl) eEl.innerHTML = html;
        if (topEl) {
          const prev2 = entries.slice(0, 2);
          topEl.textContent = prev2.length
            ? "🏅 " + prev2.map(e => `${e.name.replace(/[<>&"]/g, "")}: ${e.score}`).join(" · ")
            : "🏅 Last 2: —";
        }
      }

      /* =====================================================================
         4. GLOBAL GAME STATE
      ===================================================================== */
      const game = {
        level: 0, // 0 = menu, 1 = packing, 2 = cab, 3 = terminal
        paused: false,
        ended: false,
        score: 0,
        budget: 250,
        stress: 0,
        feesPaid: 0,
        playerName: "Traveler",
        timeLeft: TOTAL_RUSH_SECONDS,
        lastWholeSec: TOTAL_RUSH_SECONDS,
        l2CarryBonusSec: 0,

        // Dynamic Flight & Destination (changes every game start)
        flight: FLIGHT_ROUTES[0],
        suitcaseColor: BAG_COLOR_PALETTE[1],
        handbagColor: BAG_COLOR_PALETTE[0],

        // Level 1 State (Two Bags: Suitcase + Mandatory Handbag)
        activeBag: "suitcase", // "suitcase" | "handbag"
        l1SuitcaseReqIds: new Set(),
        l1HandbagReqIds: new Set(),
        l1RequiredIds: new Set(),
        l1ShelfOrder: [],
        packedIds: new Set(),  // Checked Suitcase items
        handbagIds: new Set(), // Mandatory Handbag items
        initialPackedWeightKg: 0,
        currentWeightKg: 0,
        smartPackerAwarded: false,

        // Level 2 State
        l2: {
          distKm: 5.5,
          lane: 1,
          lanePos: 1,
          tilt: 0,
          speed: 92,
          boostTimer: 0,
          slowTimer: 0,
          shakeTimer: 0,
          roadOffset: 0,
          roadCurve: 0,
          targetCurve: 0,
          curveTimer: 2.0,
          bridgeElev: 0,
          zone: "city",
          spawnT: 0.75,
          powerT: 2.0,
          obstacles: [],
          powerups: [],
          popups: [],
          shortcutsGrabbed: 0
        },

        // Level 3 State (9 Checkpoints)
        l3: {
          step: 1, // 1..9
          playerX: 115,
          playerY: 360,
          targetX: null,
          targetY: null,
          hasCart: false,
          bagsToRetrieve: [],
          bagsRetrieved: [],
          bagsLoaded: [],
          balancePos: 50,
          balanceDir: 1,
          assignedFlight: null,
          assignedCounter: "B",
          fidsFlights: [],
          scaleRevealed: false,
          scaleCleared: false,
          boardingPassCollected: false,
          bagCheckedIn: false,
          secItems: [],
          secMissedIds: new Set(),
          travelers: [],
          keys: {}
        }
      };

      /* =====================================================================
         5. DOM REFERENCES
      ===================================================================== */
      const elLevelPill = document.getElementById("hud-level-pill");
      const elTimerPill = document.getElementById("hud-timer-pill");
      const elTimerLabel = document.getElementById("hud-timer-label");
      const elTimerVal = document.getElementById("hud-timer-val");
      const elScore = document.getElementById("hud-score");
      const elBudgetPill = document.getElementById("hud-budget-pill");
      const elBudget = document.getElementById("hud-budget");
      const elStressPill = document.getElementById("hud-stress-pill");
      const elStress = document.getElementById("hud-stress");
      const elSubHud = document.getElementById("sub-hud");

      const screenL1 = document.getElementById("screen-l1");
      const screenL2 = document.getElementById("screen-l2");
      const screenL3 = document.getElementById("screen-l3");

      const elL1SuitcaseShell = document.getElementById("l1-suitcase-shell");
      const elL1SuitcaseDrop = document.getElementById("l1-suitcase-drop");
      const elL1HandbagShell = document.getElementById("l1-handbag-shell");
      const elL1HandbagDrop = document.getElementById("l1-handbag-drop");
      const elL1HandbagTag = document.getElementById("l1-handbag-tag");
      const btnBagSuitcase = document.getElementById("btn-bag-suitcase");
      const btnBagHandbag = document.getElementById("btn-bag-handbag");
      const elL1BedroomTray = document.getElementById("l1-bedroom-tray");
      const elL1PackedCount = document.getElementById("l1-packed-count");
      const elL1StrainTag = document.getElementById("l1-strain-tag");
      const elL1MultBadge = document.getElementById("l1-mult-badge");
      const elL1HintText = document.getElementById("l1-hint-text");
      const btnL1Finish = document.getElementById("btn-l1-finish");
      const btnL1Conclude = document.getElementById("btn-l1-conclude");
      const elDragGhost = document.getElementById("drag-ghost");

      const elL2CanvasBox = document.getElementById("l2-canvas-box");
      const l2Canvas = document.getElementById("l2-canvas");
      const l2Ctx = l2Canvas.getContext("2d");
      const elL2Toast = document.getElementById("l2-toast");
      const elL2DistVal = document.getElementById("l2-dist-val");
      const elL2DistFill = document.getElementById("l2-dist-fill");
      const elL2SpeedVal = document.getElementById("l2-speed-val");
      const elL2ZoneVal = document.getElementById("l2-zone-val");

      const elL3CanvasBox = document.getElementById("l3-canvas-box");
      const l3Canvas = document.getElementById("l3-canvas");
      const l3Ctx = l3Canvas.getContext("2d");
      const elL3Toast = document.getElementById("l3-toast");
      const elL3StationTitle = document.getElementById("l3-station-title");
      const elL3StepTag = document.getElementById("l3-step-tag");
      const elL3StationBody = document.getElementById("l3-station-body");
      const elL3ZoneBox = document.getElementById("l3-zone-action-box");

      const startModal = document.getElementById("start-modal");
      const transModal = document.getElementById("transition-modal");
      const pauseModal = document.getElementById("pause-modal");
      const endModal = document.getElementById("end-modal");

      const btnPause = document.getElementById("btn-pause");
      const btnSound = document.getElementById("btn-sound");
      const btnRestart = document.getElementById("btn-restart");

      /* =====================================================================
         6. UTILITIES & HUD SYNC
      ===================================================================== */
      function fmtClock(sec) {
        const s = Math.max(0, Math.ceil(sec));
        return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      }

      function getPackItem(id) { return PACK_ITEMS.find(i => i.id === id); }

      function computeHiddenWeight() {
        let kg = 0;
        game.packedIds.forEach(id => {
          const it = getPackItem(id);
          if (it) kg += it.hiddenKg;
        });
        return Math.round(kg * 10) / 10;
      }

      function computePackMultiplier() {
        const extraS = Array.from(game.packedIds).filter(id => !game.l1SuitcaseReqIds.has(id)).length;
        const extraH = Array.from(game.handbagIds).filter(id => !game.l1HandbagReqIds.has(id)).length;
        return +(1 + (extraS + extraH) * 0.2).toFixed(1);
      }

      function updateGlobalHUD() {
        elScore.textContent = String(Math.round(game.score));
        elTimerVal.textContent = fmtClock(game.timeLeft);
        elTimerPill.classList.toggle("urgent", game.timeLeft <= 15 && game.level > 0);
        elBudget.textContent = String(Math.max(0, Math.round(game.budget)));
        elStress.textContent = String(Math.min(100, Math.round(game.stress)));
        elStressPill.classList.toggle("stress-high", game.stress >= 70);
      }

      function showScreen(lvl) {
        screenL1.classList.toggle("active", lvl === 1);
        screenL2.classList.toggle("active", lvl === 2);
        screenL3.classList.toggle("active", lvl === 3);

        elLevelPill.classList.remove("l2", "l3");
        elBudgetPill.style.display = lvl === 3 ? "" : "none";
        elStressPill.style.display = lvl === 3 ? "" : "none";

        if (lvl === 1) {
          elLevelPill.textContent = "Level 1 · Packing Rush";
          elTimerLabel.textContent = "Total Rush";
        } else if (lvl === 2) {
          elLevelPill.textContent = "Level 2 · Rush to Terminal 1";
          elLevelPill.classList.add("l2");
          elTimerLabel.textContent = "Total Rush";
        } else if (lvl === 3) {
          elLevelPill.textContent = "Level 3 · Terminal 1 Hustle";
          elLevelPill.classList.add("l3");
          elTimerLabel.textContent = "Total Rush";
        }
        renderSubHUD();
        setTimeout(resizeCanvases, 30);
      }

      const L3_STEP_LABELS = [
        "1. Drop-off", "2. Trunk Bags", "3. Find Cart", "4. Load Cart",
        "5. FIDS Board", "6. Weigh Scale", "7. Boarding Pass", "8. Check-in Belt",
        "9. Security Tote", "10. Re-Wear & Pack", "11. Boarding Gate"
      ];

      function renderSubHUD() {
        if (game.level === 1) {
          // Single unified packing list (10 shuffled items) — player decides Suitcase vs. Handbag!
          const reqs = Array.from(game.l1RequiredIds).map(getPackItem).filter(Boolean);
          const hit = reqs.filter(i => game.packedIds.has(i.id) || game.handbagIds.has(i.id)).length;
          elSubHud.innerHTML = `<span style="font-size:0.72rem;font-weight:900;color:var(--coral-dark);text-transform:uppercase;">Pack List (${hit}/${reqs.length}):</span>` +
            reqs.map(i => {
              const ok = game.packedIds.has(i.id) || game.handbagIds.has(i.id);
              return `<span class="check-chip ${ok ? "done" : ""}">${i.emoji} <span class="txt">${i.name}</span> ${ok ? "✓" : ""}</span>`;
            }).join("");
        } else if (game.level === 2) {
          elSubHud.innerHTML = `<span class="check-chip">🚕 Dodge Traffic</span><span class="check-chip done">🟢 Green-Light Shortcuts = Speed + Distance Cut</span><span class="check-chip">⏱️ Time Clocks = +4s Carryover</span>`;
        } else if (game.level === 3) {
          elSubHud.innerHTML = L3_STEP_LABELS.map((lbl, idx) => {
            const s = idx + 1;
            const cls = s < game.l3.step ? "done" : s === game.l3.step ? "active" : "";
            return `<span class="step-chip ${cls}">${s < game.l3.step ? "✓ " : ""}${lbl}</span>`;
          }).join("");
        } else {
          elSubHud.innerHTML = "";
        }
      }

      function resizeCanvases() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (game.level === 2) {
          const r = elL2CanvasBox.getBoundingClientRect();
          if (r.width > 10 && r.height > 10) {
            l2Canvas.width = Math.round(r.width * dpr);
            l2Canvas.height = Math.round(r.height * dpr);
            l2Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
        }
        if (game.level === 3) {
          const r = elL3CanvasBox.getBoundingClientRect();
          if (r.width > 10 && r.height > 10) {
            l3Canvas.width = Math.round(r.width * dpr);
            l3Canvas.height = Math.round(r.height * dpr);
            l3Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
          requestAnimationFrame(positionL3ActionBox);
        }
      }

      /* =====================================================================
         7. LEVEL 1: PACKING RUSH (HIDDEN WEIGHT RISK-REWARD)
      ===================================================================== */
      function pickRandomFlight() {
        const idx = Math.floor(Math.random() * FLIGHT_ROUTES.length);
        game.flight = FLIGHT_ROUTES[idx];
        const eb = document.getElementById("start-flight-eyebrow");
        if (eb) eb.textContent = `✈️ Flight ${game.flight.code} → ${game.flight.dest} · Boarding Soon`;
      }

      function pickRandomBagColors() {
        const cols = shuffleArray(BAG_COLOR_PALETTE);
        game.suitcaseColor = cols[0];
        game.handbagColor = cols[1];
        applyBagColorsToUI();
      }

      function applyBagColorsToUI() {
        if (elL1SuitcaseShell) {
          elL1SuitcaseShell.style.background = `repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 14px, rgba(0,0,0,0.08) 14px 28px), linear-gradient(145deg, ${game.suitcaseColor.hex}, ${game.suitcaseColor.dark})`;
          elL1SuitcaseShell.style.borderColor = game.suitcaseColor.dark;
        }
        if (elL1HandbagShell) {
          elL1HandbagShell.style.background = `linear-gradient(145deg, ${game.handbagColor.hex}, ${game.handbagColor.dark})`;
          elL1HandbagShell.style.borderColor = game.handbagColor.dark;
        }
        const bagVis = document.getElementById("l3-bag-visuals");
        if (bagVis) {
          bagVis.innerHTML = `
            <div class="l3-bag-mini-chip">
              ${makeSuitcaseSVG(game.suitcaseColor)}
              <span>Suitcase</span>
              <span class="bag-color-pill" style="background:${game.suitcaseColor.hex};">${game.suitcaseColor.name}</span>
            </div>
            <div class="l3-bag-mini-chip">
              ${makeHandbagSVG(game.handbagColor)}
              <span>Handbag</span>
              <span class="bag-color-pill" style="background:${game.handbagColor.hex};">${game.handbagColor.name}</span>
            </div>
          `;
        }
      }

      function setActiveBag(bagName) {
        game.activeBag = bagName === "handbag" ? "handbag" : "suitcase";
        btnBagSuitcase.classList.toggle("active-suitcase", game.activeBag === "suitcase");
        btnBagHandbag.classList.toggle("active-handbag", game.activeBag === "handbag");
        elL1SuitcaseShell.classList.toggle("bag-selected", game.activeBag === "suitcase");
        elL1HandbagShell.classList.toggle("bag-selected", game.activeBag === "handbag");
      }

      function startLevel1() {
        const nameInput = document.getElementById("player-name-input");
        const typedName = nameInput ? nameInput.value.trim() : "";
        game.playerName = typedName || game.playerName || "Traveler";
        try { localStorage.setItem(USER_KEY, game.playerName); } catch (_) {}

        pickRandomFlight();
        pickRandomBagColors();

        game.level = 1;
        game.paused = false;
        game.ended = false;
        game.score = 0;
        game.budget = 250;
        game.stress = 0;
        game.feesPaid = 0;
        game.timeLeft = TOTAL_RUSH_SECONDS;
        game.lastWholeSec = TOTAL_RUSH_SECONDS;

        // Fresh shuffled targets every run: 5 random suitcase items + 5 random electronic items (always includes charger cable or random mix!)
        const suitcasePool = PACK_ITEMS.filter(i => i.bag === "suitcase");
        const electronicPool = PACK_ITEMS.filter(i => i.bag === "handbag");
        const pickedSuitcase = shuffleArray(suitcasePool).slice(0, L1_SUITCASE_REQ_COUNT);
        const pickedElectronics = shuffleArray(electronicPool).slice(0, L1_ELECTRONIC_REQ_COUNT);
        game.l1SuitcaseReqIds = new Set(pickedSuitcase.map(i => i.id));
        game.l1HandbagReqIds = new Set(pickedElectronics.map(i => i.id));
        game.l1RequiredIds = new Set(shuffleArray([...game.l1SuitcaseReqIds, ...game.l1HandbagReqIds]));
        game.l1ShelfOrder = shuffleArray(PACK_ITEMS).map(i => i.id);
        game.packedIds = new Set();
        game.handbagIds = new Set();
        setActiveBag("suitcase");

        game.initialPackedWeightKg = 0;
        game.currentWeightKg = 0;
        game.smartPackerAwarded = false;

        startModal.classList.remove("open");
        transModal.classList.remove("open");
        pauseModal.classList.remove("open");
        endModal.classList.remove("open");

        showScreen(1);
        renderLevel1();
        updateGlobalHUD();
      }

      function renderLevel1() {
        if (!game.l1SuitcaseReqIds.size) {
          const suitcasePool = PACK_ITEMS.filter(i => i.bag === "suitcase");
          const electronicPool = PACK_ITEMS.filter(i => i.bag === "handbag");
          game.l1SuitcaseReqIds = new Set(shuffleArray(suitcasePool).slice(0, L1_SUITCASE_REQ_COUNT).map(i => i.id));
          game.l1HandbagReqIds = new Set(shuffleArray(electronicPool).slice(0, L1_ELECTRONIC_REQ_COUNT).map(i => i.id));
          game.l1RequiredIds = new Set(shuffleArray([...game.l1SuitcaseReqIds, ...game.l1HandbagReqIds]));
          game.l1ShelfOrder = shuffleArray(PACK_ITEMS).map(i => i.id);
        }

        const hiddenKg = computeHiddenWeight();
        const mult = computePackMultiplier();
        const allReqs = Array.from(game.l1RequiredIds);
        const reqPackedCount = allReqs.filter(id => game.packedIds.has(id) || game.handbagIds.has(id)).length;
        const allReqPacked = allReqs.length > 0 && reqPackedCount === allReqs.length;

        elL1MultBadge.textContent = `Score Multiplier: x${mult.toFixed(1)}`;
        elL1PackedCount.textContent = `🧳 ${game.packedIds.size} in suitcase · 👜 ${game.handbagIds.size} in handbag`;
        btnL1Finish.disabled = !allReqPacked;
        btnL1Conclude.disabled = !allReqPacked;
        btnL1Conclude.className = allReqPacked ? "btn green" : "btn primary";
        btnL1Conclude.textContent = allReqPacked
          ? `✅ Conclude Packing — Flight ${game.flight.code} to ${game.flight.dest} Ready!`
          : `🔒 Pack All Checklist Items First (${reqPackedCount}/${allReqs.length})`;

        // Diegetic tightness cues ONLY for checked Suitcase — NEVER show kg/lb numbers!
        elL1SuitcaseShell.classList.remove("packed-snug", "packed-bulging");
        if (hiddenKg >= 20.5) {
          elL1SuitcaseShell.classList.add("packed-bulging");
          elL1StrainTag.textContent = "😬 Zipper Straining & Bulging!";
        } else if (hiddenKg >= 16.5) {
          elL1SuitcaseShell.classList.add("packed-snug");
          elL1StrainTag.textContent = "🧳 Snug & Hefty Feel";
        } else if (hiddenKg >= 10) {
          elL1StrainTag.textContent = "👍 Feeling Balanced";
        } else {
          elL1StrainTag.textContent = "🪶 Roomy & Light";
        }

        elL1HandbagTag.textContent = `👜 Cabin Handbag (${game.handbagIds.size} items)`;

        elL1HintText.textContent = allReqPacked
          ? `All ${allReqs.length} items packed for ${game.flight.code} (${game.flight.dest})! Conclude now or add extra items!`
          : `Pack all ${allReqs.length} items listed above into your 🧳 Suitcase or 👜 Handbag—choose wisely for airport security!`;

        // Render Suitcase Contents (icons only)
        const sPacked = Array.from(game.packedIds).map(getPackItem).filter(Boolean);
        elL1SuitcaseDrop.innerHTML = sPacked.length
          ? sPacked.map(it => `<div class="pack-card in-case" data-pack-id="${it.id}" data-in-bag="suitcase"><div class="pack-emoji">${it.emoji}</div></div>`).join("")
          : `<div class="l1-empty-bag-visual" style="margin:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;">${makeSuitcaseSVG(game.suitcaseColor)}<span style="color:#475569;font-size:0.74rem;font-weight:800;">Checked Suitcase</span></div>`;

        // Render Mandatory Handbag Contents (icons only)
        const hPacked = Array.from(game.handbagIds).map(getPackItem).filter(Boolean);
        elL1HandbagDrop.innerHTML = hPacked.length
          ? hPacked.map(it => `<div class="pack-card in-case" data-pack-id="${it.id}" data-in-bag="handbag"><div class="pack-emoji">${it.emoji}</div></div>`).join("")
          : `<div class="l1-empty-bag-visual" style="margin:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;">${makeHandbagSVG(game.handbagColor)}<span style="color:#9d174d;font-size:0.74rem;font-weight:800;">Cabin Handbag</span></div>`;

        // Render Shuffled 30-Item Shelf (icons only — no name, no points, no badges)
        const unpacked = game.l1ShelfOrder
          .filter(id => !game.packedIds.has(id) && !game.handbagIds.has(id))
          .map(getPackItem)
          .filter(Boolean);
        elL1BedroomTray.innerHTML = unpacked.length
          ? unpacked.map(it => `<div class="pack-card size-${it.size}" data-pack-id="${it.id}" data-in-bag="shelf"><div class="pack-emoji">${it.emoji}</div></div>`).join("")
          : `<div style="grid-column:1/-1;text-align:center;padding:16px;color:var(--muted);font-weight:700;">All 30 items packed!</div>`;

        renderSubHUD();
        attachL1DragHandlers();
      }

      function packIntoBag(itemId, targetBag) {
        if (game.level !== 1 || game.paused || game.ended) return;
        const item = getPackItem(itemId);
        if (!item) return;

        if (targetBag === "shelf") {
          const removed = game.packedIds.delete(itemId) || game.handbagIds.delete(itemId);
          if (removed) {
            game.l1ShelfOrder = shuffleArray(game.l1ShelfOrder);
            SFX.unpack();
            renderLevel1();
          }
          return;
        }

        // Player can pack any item in either bag — mistakes in Checked Suitcase are caught at Airport Baggage Drop!

        game.packedIds.delete(itemId);
        game.handbagIds.delete(itemId);
        if (targetBag === "suitcase") {
          game.packedIds.add(itemId);
          SFX.bagThud(item.heavy);
          elL1SuitcaseShell.classList.remove("thud-light", "thud-heavy");
          void elL1SuitcaseShell.offsetWidth;
          elL1SuitcaseShell.classList.add(item.heavy >= 2 ? "thud-heavy" : "thud-light");
        } else {
          game.handbagIds.add(itemId);
          SFX.bagThud(0);
        }
        game.l1ShelfOrder = shuffleArray(game.l1ShelfOrder);
        renderLevel1();
      }

      let dragL1 = null;
      function attachL1DragHandlers() {
        document.querySelectorAll(".pack-card[data-pack-id]").forEach(card => {
          card.addEventListener("pointerdown", (e) => {
            if (game.level !== 1 || game.paused || game.ended) return;
            const id = card.getAttribute("data-pack-id");
            const inBag = card.getAttribute("data-in-bag");
            const item = getPackItem(id);
            if (!item) return;
            SFX.init();
            dragL1 = { id, inBag, item, startX: e.clientX, startY: e.clientY, dragging: false, card };
            const onMove = (ev) => {
              if (!dragL1) return;
              if (!dragL1.dragging && Math.hypot(ev.clientX - dragL1.startX, ev.clientY - dragL1.startY) > 6) {
                dragL1.dragging = true;
                elDragGhost.innerHTML = `<div class="pack-emoji">${item.emoji}</div>`;
                elDragGhost.style.display = "flex";
                card.style.opacity = "0.35";
              }
              if (dragL1.dragging) {
                const sagY = item.heavy * 6;
                elDragGhost.style.left = `${ev.clientX}px`;
                elDragGhost.style.top = `${ev.clientY + sagY}px`;
                const rs = elL1SuitcaseShell.getBoundingClientRect();
                const rh = elL1HandbagShell.getBoundingClientRect();
                const overS = ev.clientX >= rs.left && ev.clientX <= rs.right && ev.clientY >= rs.top && ev.clientY <= rs.bottom;
                const overH = ev.clientX >= rh.left && ev.clientX <= rh.right && ev.clientY >= rh.top && ev.clientY <= rh.bottom;
                elL1SuitcaseShell.classList.toggle("drag-over", overS);
                elL1HandbagShell.classList.toggle("drag-over", overH);
              }
            };
            const onUp = (ev) => {
              window.removeEventListener("pointermove", onMove);
              window.removeEventListener("pointerup", onUp);
              window.removeEventListener("pointercancel", onUp);
              if (!dragL1) return;
              const { id: itemId, inBag: fromBag, dragging } = dragL1;
              dragL1 = null;
              elDragGhost.style.display = "none";
              elL1SuitcaseShell.classList.remove("drag-over");
              elL1HandbagShell.classList.remove("drag-over");
              card.style.opacity = "1";
              if (!dragging) {
                if (fromBag === "shelf") packIntoBag(itemId, game.activeBag);
                else packIntoBag(itemId, "shelf");
              } else {
                const rs = elL1SuitcaseShell.getBoundingClientRect();
                const rh = elL1HandbagShell.getBoundingClientRect();
                const overS = ev.clientX >= rs.left && ev.clientX <= rs.right && ev.clientY >= rs.top && ev.clientY <= rs.bottom;
                const overH = ev.clientX >= rh.left && ev.clientX <= rh.right && ev.clientY >= rh.top && ev.clientY <= rh.bottom;
                if (overS) packIntoBag(itemId, "suitcase");
                else if (overH) packIntoBag(itemId, "handbag");
                else if (fromBag !== "shelf") packIntoBag(itemId, "shelf");
              }
            };
            window.addEventListener("pointermove", onMove);
            window.addEventListener("pointerup", onUp);
            window.addEventListener("pointercancel", onUp);
          });
        });
      }

      function finishLevel1() {
        const reqList = Array.from(game.l1RequiredIds);
        const allOk = reqList.length > 0 && reqList.every(id => game.packedIds.has(id) || game.handbagIds.has(id));
        if (!allOk) {
          SFX.scaleFail();
          elL1HintText.textContent = "Pack ALL items from the checklist above before heading to the cab!";
          return;
        }
        const mult = computePackMultiplier();
        let rawPts = 0;
        game.packedIds.forEach(id => { rawPts += getPackItem(id)?.pts || 0; });
        game.handbagIds.forEach(id => { rawPts += getPackItem(id)?.pts || 0; });
        const essentialsBonus = 450;
        const timeBonus = Math.round(game.timeLeft * 12);
        const l1Score = Math.round(rawPts * mult) + timeBonus + essentialsBonus;
        game.score += l1Score;
        game.initialPackedWeightKg = computeHiddenWeight();
        game.currentWeightKg = game.initialPackedWeightKg;

        SFX.victory();
        burstConfetti(45);
        showTransition({
          eyebrow: `Level 1 Complete · Flight ${game.flight.code} (${game.flight.dest})`,
          title: "Suitcase & Handbag Ready!",
          icon: "🚕",
          note: `You packed ${game.packedIds.size} suitcase items and ${game.handbagIds.size} cabin handbag items (x${mult.toFixed(1)} multiplier)! Your suitcase weight stays hidden until Terminal 1.`,
          stats: [
            { val: `+${l1Score}`, lbl: "Level 1 Score" },
            { val: `🧳 ${game.packedIds.size} · 👜 ${game.handbagIds.size}`, lbl: "Packed (Weight Hidden!)" }
          ],
          btnText: "🚕 Start Level 2: Cab Rush →",
          onNext: () => startLevel2()
        });
      }

      /* =====================================================================
         8. LEVEL 2: RUSH TO TERMINAL 1 (FAST CAB COMMUTE)
      ===================================================================== */
      function startLevel2(fromQuickJump = false) {
        if (fromQuickJump && game.packedIds.size === 0) {
          // Give a realistic default packed suitcase (slightly over or near limit for fun!)
          ["passport", "clothes", "shoes", "toiletries", "sunglasses", "powerbank", "camera", "laptop", "gifts"].forEach(id => game.packedIds.add(id));
          game.initialPackedWeightKg = computeHiddenWeight();
          game.currentWeightKg = game.initialPackedWeightKg;
          game.score = 1850;
        }
        game.level = 2;
        game.paused = false;
        game.ended = false;
        if (game.timeLeft <= 0) game.timeLeft = TOTAL_RUSH_SECONDS;
        game.lastWholeSec = Math.ceil(game.timeLeft);

        const r = game.l2;
        r.distKm = 5.5;
        r.lane = 1;
        r.lanePos = 1;
        r.tilt = 0;
        r.speed = 94;
        r.boostTimer = 0;
        r.slowTimer = 0;
        r.shakeTimer = 0;
        r.roadOffset = 0;
        r.roadCurve = 0;
        r.targetCurve = 0;
        r.curveTimer = 1.8;
        r.bridgeElev = 0;
        r.zone = "city";
        r.spawnT = 0.4;
        r.powerT = 1.8;
        r.obstacles = [];
        r.powerups = [];
        r.popups = [];
        r.shortcutsGrabbed = 0;

        startModal.classList.remove("open");
        transModal.classList.remove("open");
        pauseModal.classList.remove("open");
        endModal.classList.remove("open");

        showScreen(2);
        updateGlobalHUD();
      }

      function setL2Lane(next) {
        if (game.level !== 2 || game.paused || game.ended) return;
        const clamped = Math.max(0, Math.min(2, next));
        if (clamped !== game.l2.lane) {
          game.l2.tilt = (clamped - game.l2.lane) * 0.24;
          game.l2.lane = clamped;
          SFX.laneSwitch();
        }
      }

      function updateLevel2(dt) {
        const r = game.l2;
        if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);
        if (r.slowTimer > 0) r.slowTimer = Math.max(0, r.slowTimer - dt);
        if (r.shakeTimer > 0) r.shakeTimer = Math.max(0, r.shakeTimer - dt);

        const targetSpd = r.slowTimer > 0 ? 48 : r.boostTimer > 0 ? 150 : 98;
        r.speed += (targetSpd - r.speed) * Math.min(1, dt * 5.2);
        r.lanePos += (r.lane - r.lanePos) * Math.min(1, dt * 12);
        r.tilt *= Math.pow(0.08, dt);

        // Dynamic Road Curves & Sharp Turns
        r.curveTimer -= dt;
        if (r.curveTimer <= 0) {
          if (r.distKm < 0.45) {
            r.targetCurve = 0;
            r.curveTimer = 2.0;
          } else {
            const pick = Math.random();
            r.targetCurve = pick < 0.25 ? 0 : (pick < 0.62 ? -1 : 1) * (0.65 + Math.random() * 0.42);
            r.curveTimer = 2.2 + Math.random() * 1.4;
          }
        }
        r.roadCurve += (r.targetCurve - r.roadCurve) * Math.min(1, dt * 1.9);

        // Elevated Flyover Bridge sections across the 5.5 km airport route
        const onBridge = (r.distKm < 4.75 && r.distKm > 3.95) || (r.distKm < 3.05 && r.distKm > 2.20) || (r.distKm < 1.45 && r.distKm > 0.70);
        r.zone = onBridge ? "bridge" : "city";
        r.bridgeElev += ((onBridge ? 1 : 0) - r.bridgeElev) * Math.min(1, dt * 2.5);

        const kmStep = (r.speed / 98) * 0.125 * dt;
        r.distKm = Math.max(0, r.distKm - kmStep);
        r.roadOffset = (r.roadOffset + dt * (r.speed / 36)) % 1;

        // Spawn heavier rush-hour traffic & power-ups (always leaves at least 1 passable lane)
        if (r.distKm > 0.25) {
          r.spawnT -= dt;
          if (r.spawnT <= 0) {
            const busy = new Set(r.obstacles.filter(o => o.z < 0.22).map(o => o.lane));
            const free = [0, 1, 2].filter(l => !busy.has(l));
            const kinds = [
              { kind: "sedan", color: "#3b82f6", speed: 0.42 },
              { kind: "auto", color: "#22c55e", speed: 0.35 },
              { kind: "van", color: "#f97316", speed: 0.38 },
              { kind: "cones", color: "#ef4444", speed: 0 }
            ];
            if (free.length) {
              const waveCount = (free.length >= 2 && Math.random() < 0.45) ? 2 : 1;
              const pickedLanes = shuffleArray(free).slice(0, Math.min(waveCount, free.length - (busy.size === 0 ? 1 : 0) || 1));
              pickedLanes.forEach((lane, idx) => {
                if (busy.size + idx >= 2) return; // Guarantee 1 open lane
                const k = kinds[Math.floor(Math.random() * kinds.length)];
                r.obstacles.push({ ...k, lane, z: 0.02 + idx * 0.025, hit: false });
              });
            }
            r.spawnT = 0.38 + Math.random() * 0.24;
          }
          r.powerT -= dt;
          if (r.powerT <= 0) {
            const busy = new Set(r.obstacles.filter(o => o.z < 0.32).map(o => o.lane));
            const free = [0, 1, 2].filter(l => !busy.has(l));
            if (free.length) {
              const lane = free[Math.floor(Math.random() * free.length)];
              r.powerups.push({ kind: Math.random() < 0.55 ? "greenlight" : "clock", lane, z: 0.02, got: false });
            }
            r.powerT = 2.1 + Math.random() * 1.1;
          }
        }

        const pZ = 0.84;
        const sf = r.speed / 95;
        r.obstacles.forEach(o => {
          o.z += (0.58 - o.speed * 0.35) * sf * dt * (0.45 + o.z * 1.15);
          if (!o.hit && Math.abs(o.z - pZ) < 0.065 && Math.abs(o.lane - r.lanePos) < 0.42) {
            o.hit = true;
            r.slowTimer = 1.45;
            r.boostTimer = 0;
            r.shakeTimer = 0.38;
            SFX.hornBump();
            r.popups.push({ text: "💥 HONK! Slowed", lane: o.lane, y: 0.72, color: "#fca5a5", life: 1.1 });
            elL2Toast.textContent = "Bumped traffic! Weave into an open lane!";
          }
        });
        r.obstacles = r.obstacles.filter(o => o.z < 1.18);

        r.powerups.forEach(p => {
          p.z += 0.56 * sf * dt * (0.45 + p.z * 1.15);
          if (!p.got && Math.abs(p.z - pZ) < 0.075 && Math.abs(p.lane - r.lanePos) < 0.46) {
            p.got = true;
            SFX.boost();
            r.shortcutsGrabbed += 1;
            game.score += 150;
            if (p.kind === "greenlight") {
              r.boostTimer = 3.2;
              r.distKm = Math.max(0.05, r.distKm - 0.22);
              r.popups.push({ text: "🟢 GREEN LIGHT! -220m", lane: p.lane, y: 0.7, color: "#86efac", life: 1.2 });
              elL2Toast.textContent = "🟢 Green-light shortcut! Shaved 220m off the commute!";
            } else {
              game.timeLeft += 4;
              r.popups.push({ text: "⏱️ +4s TIME BOOST!", lane: p.lane, y: 0.7, color: "#fde047", life: 1.2 });
              elL2Toast.textContent = "⏱️ Grabbed +4s time bonus!";
            }
          }
        });
        r.powerups = r.powerups.filter(p => !p.got && p.z < 1.15);

        r.popups.forEach(p => { p.y -= dt * 0.14; p.life -= dt; });
        r.popups = r.popups.filter(p => p.life > 0);

        elL2DistVal.textContent = `${r.distKm.toFixed(2)} km`;
        elL2DistFill.style.width = `${Math.min(100, ((5.5 - r.distKm) / 5.5) * 100).toFixed(1)}%`;
        elL2SpeedVal.textContent = `${Math.round(r.speed)} km/h`;
        elL2ZoneVal.textContent = r.zone === "bridge" ? "🌉 FLYOVER BRIDGE" : Math.abs(r.roadCurve) > 0.35 ? (r.roadCurve < 0 ? "⬅️ SHARP TURN" : "SHARP TURN ➡️") : "🏙️ CITY ROAD";

        if (r.distKm <= 0) {
          const timeBonusSec = Math.round(game.timeLeft * 0.6);
          const l2Score = 500 + Math.round(game.timeLeft * 15);
          game.score += l2Score;
          game.l2CarryBonusSec = timeBonusSec;
          game.level = 0; // Pause timer during transition card
          SFX.victory();
          burstConfetti(50);
          showTransition({
            eyebrow: "Level 2 Complete · Arrived at Terminal 1",
            title: "Curbside Arrival!",
            icon: "🏢",
            note: `Awesome driving! You earned +${l2Score} points and carry +${timeBonusSec} bonus seconds into the 9-checkpoint Terminal 1 Airport Hustle!`,
            stats: [
              { val: `+${l2Score}`, lbl: "Commute Score" },
              { val: `+${timeBonusSec}s`, lbl: "Time Bonus to L3" }
            ],
            btnText: "🏢 Enter Terminal 1 (Level 3) →",
            onNext: () => startLevel3()
          });
        }
      }

      function projL2(w, h, laneVal, z) {
        const r = game.l2;
        const hy = h * 0.34 + r.bridgeElev * (h * 0.055);
        const p = Math.pow(Math.max(0, z), 1.55);
        const y = hy + (h * 0.99 - hy) * p;
        const half = w * (0.095 + 0.34 * p);
        const curveOff = r.roadCurve * Math.pow(1 - z, 2.15) * w * 0.34;
        const centerX = w * 0.5 + curveOff;
        const x = centerX + (laneVal - 1) * (half * 0.64);
        return { x, y, centerX, half, hy, scale: 0.22 + p * 0.95 };
      }

      function renderLevel2(time) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = l2Canvas.width / dpr;
        const h = l2Canvas.height / dpr;
        if (w < 10 || h < 10) return;

        const r = game.l2;
        l2Ctx.save();
        if (r.shakeTimer > 0) {
          l2Ctx.translate((Math.random() - 0.5) * r.shakeTimer * 18, (Math.random() - 0.5) * r.shakeTimer * 18);
        }

        const hy = projL2(w, h, 1, 0).hy;
        const sky = l2Ctx.createLinearGradient(0, 0, 0, hy);
        sky.addColorStop(0, "#38bdf8");
        sky.addColorStop(0.65, "#bae6fd");
        sky.addColorStop(1, "#fef3c7");
        l2Ctx.fillStyle = sky;
        l2Ctx.fillRect(0, 0, w, hy + 2);

        // Terminal 1 Skyline ahead (tracks horizon curve)
        const sc = 0.65 + (1 - r.distKm / 3.5) * 0.7;
        l2Ctx.save();
        l2Ctx.translate(w * 0.5 + r.roadCurve * w * 0.25, hy);
        l2Ctx.scale(sc, sc);
        l2Ctx.fillStyle = "#1e293b";
        l2Ctx.beginPath();
        l2Ctx.moveTo(-125, 0); l2Ctx.quadraticCurveTo(0, -50, 125, 0); l2Ctx.closePath();
        l2Ctx.fill();
        l2Ctx.fillStyle = "#38bdf8";
        l2Ctx.fillRect(-46, -28, 92, 14);
        l2Ctx.fillStyle = "#fff";
        l2Ctx.font = "900 9px Inter, sans-serif";
        l2Ctx.textAlign = "center";
        l2Ctx.fillText("TERMINAL 1", 0, -18);
        l2Ctx.restore();

        // Ground vs Elevated Flyover Bridge City Skyline Below
        if (r.bridgeElev > 0.15) {
          const bSky = l2Ctx.createLinearGradient(0, hy, 0, h);
          bSky.addColorStop(0, "#475569");
          bSky.addColorStop(1, "#1e293b");
          l2Ctx.fillStyle = bSky;
          l2Ctx.fillRect(0, hy, w, h - hy);
          for (let b = 0; b < 14; b++) {
            const bx = (b * (w / 12) - r.roadOffset * 28) % (w + 70) - 35;
            const bh = 38 + (b * 27) % 68;
            l2Ctx.fillStyle = "#0f172a";
            l2Ctx.fillRect(bx, hy + 18, 42, bh);
            l2Ctx.fillStyle = "rgba(254, 240, 138, 0.5)";
            l2Ctx.fillRect(bx + 7, hy + 26, 8, 6);
            l2Ctx.fillRect(bx + 22, hy + 38, 8, 6);
          }
        } else {
          l2Ctx.fillStyle = "#4d7c4f";
          l2Ctx.fillRect(0, hy, w, h - hy);
        }

        // Curved Segmented 3-Lane Road + Bridge Steel Railings
        const slices = 22;
        for (let i = 0; i < slices; i++) {
          const z0 = i / slices;
          const z1 = (i + 1) / slices;
          const p0 = projL2(w, h, 1, z0);
          const p1 = projL2(w, h, 1, z1);
          const band = Math.floor(z0 * 12 - r.roadOffset * 12);
          const alt = ((band % 2) + 2) % 2 === 0;

          l2Ctx.fillStyle = alt ? "#334155" : "#2d394b";
          l2Ctx.beginPath();
          l2Ctx.moveTo(p0.centerX - p0.half, p0.y);
          l2Ctx.lineTo(p0.centerX + p0.half, p0.y);
          l2Ctx.lineTo(p1.centerX + p1.half, p1.y + 1);
          l2Ctx.lineTo(p1.centerX - p1.half, p1.y + 1);
          l2Ctx.closePath();
          l2Ctx.fill();

          // Bridge Steel Side Railings vs Red/White Curbs
          if (r.bridgeElev > 0.25) {
            const rh0 = 18 * p0.scale * r.bridgeElev;
            const rh1 = 18 * p1.scale * r.bridgeElev;
            l2Ctx.fillStyle = alt ? "#cbd5e1" : "#94a3b8";
            l2Ctx.beginPath();
            l2Ctx.moveTo(p0.centerX - p0.half - 6 * p0.scale, p0.y - rh0);
            l2Ctx.lineTo(p0.centerX - p0.half, p0.y);
            l2Ctx.lineTo(p1.centerX - p1.half, p1.y);
            l2Ctx.lineTo(p1.centerX - p1.half - 6 * p1.scale, p1.y - rh1);
            l2Ctx.closePath(); l2Ctx.fill();

            l2Ctx.beginPath();
            l2Ctx.moveTo(p0.centerX + p0.half, p0.y);
            l2Ctx.lineTo(p0.centerX + p0.half + 6 * p0.scale, p0.y - rh0);
            l2Ctx.lineTo(p1.centerX + p1.half + 6 * p1.scale, p1.y - rh1);
            l2Ctx.lineTo(p1.centerX + p1.half, p1.y);
            l2Ctx.closePath(); l2Ctx.fill();
          } else {
            l2Ctx.fillStyle = alt ? "#f8fafc" : "#ee5d45";
            l2Ctx.beginPath();
            l2Ctx.moveTo(p0.centerX - p0.half - 5 * p0.scale, p0.y);
            l2Ctx.lineTo(p0.centerX - p0.half, p0.y);
            l2Ctx.lineTo(p1.centerX - p1.half, p1.y + 1);
            l2Ctx.lineTo(p1.centerX - p1.half - 5 * p1.scale, p1.y + 1);
            l2Ctx.closePath(); l2Ctx.fill();

            l2Ctx.beginPath();
            l2Ctx.moveTo(p0.centerX + p0.half, p0.y);
            l2Ctx.lineTo(p0.centerX + p0.half + 5 * p0.scale, p0.y);
            l2Ctx.lineTo(p1.centerX + p1.half + 5 * p1.scale, p1.y + 1);
            l2Ctx.lineTo(p1.centerX + p1.half, p1.y + 1);
            l2Ctx.closePath(); l2Ctx.fill();
          }

          if (alt) {
            l2Ctx.strokeStyle = "rgba(255,255,255,0.82)";
            l2Ctx.lineWidth = Math.max(1.5, 4 * p0.scale);
            [-0.333, 0.333].forEach(f => {
              l2Ctx.beginPath();
              l2Ctx.moveTo(p0.centerX + p0.half * f, p0.y);
              l2Ctx.lineTo(p1.centerX + p1.half * f, p1.y);
              l2Ctx.stroke();
            });
          }
        }

        // Flashing Turn Warning Sign (<< TURN / TURN >>)
        if (Math.abs(r.roadCurve) > 0.35 && Math.sin(time * 12) > -0.3) {
          const isLeft = r.roadCurve < 0;
          const bx = isLeft ? 82 : w - 82;
          l2Ctx.fillStyle = "#facc15";
          l2Ctx.strokeStyle = "#1e293b";
          l2Ctx.lineWidth = 3;
          l2Ctx.beginPath(); l2Ctx.roundRect(bx - 58, 22, 116, 32, 9); l2Ctx.fill(); l2Ctx.stroke();
          l2Ctx.fillStyle = "#1e293b";
          l2Ctx.font = "900 13px Inter, sans-serif";
          l2Ctx.textAlign = "center";
          l2Ctx.fillText(isLeft ? "<< TURN" : "TURN >>", bx, 43);
        }

        // Depth-sorted obstacles & power-ups
        const items = [
          ...r.obstacles.map(o => ({ t: "o", z: o.z, d: o })),
          ...r.powerups.map(p => ({ t: "p", z: p.z, d: p }))
        ].sort((a, b) => a.z - b.z);

        items.forEach(it => {
          const pr = projL2(w, h, it.d.lane, it.z);
          l2Ctx.save();
          l2Ctx.translate(pr.x, pr.y);
          l2Ctx.scale(pr.scale, pr.scale);
          if (it.t === "o") {
            if (it.d.kind === "cones") {
              [-14, 0, 14].forEach(cx => {
                l2Ctx.fillStyle = "#f97316";
                l2Ctx.beginPath(); l2Ctx.moveTo(cx - 8, 2); l2Ctx.lineTo(cx, -22); l2Ctx.lineTo(cx + 8, 2); l2Ctx.fill();
              });
            } else {
              l2Ctx.fillStyle = "rgba(0,0,0,0.3)";
              l2Ctx.beginPath(); l2Ctx.ellipse(0, 6, 36, 11, 0, 0, Math.PI * 2); l2Ctx.fill();
              l2Ctx.fillStyle = it.d.color;
              l2Ctx.beginPath(); l2Ctx.roundRect(-32, -34, 64, 34, 9); l2Ctx.fill();
              l2Ctx.fillStyle = "#e0f2fe";
              l2Ctx.beginPath(); l2Ctx.roundRect(-22, -48, 44, 16, 5); l2Ctx.fill();
              l2Ctx.fillStyle = "#ef4444";
              l2Ctx.fillRect(-28, -14, 10, 6); l2Ctx.fillRect(18, -14, 10, 6);
            }
          } else {
            const bob = Math.sin(time * 7 + it.d.lane) * 5;
            l2Ctx.translate(0, -18 + bob);
            l2Ctx.fillStyle = it.d.kind === "greenlight" ? "#16a34a" : "#ca8a04";
            l2Ctx.strokeStyle = "#fff";
            l2Ctx.lineWidth = 3;
            l2Ctx.beginPath(); l2Ctx.arc(0, 0, 18, 0, Math.PI * 2); l2Ctx.fill(); l2Ctx.stroke();
            l2Ctx.font = "800 16px Inter, sans-serif";
            l2Ctx.textAlign = "center"; l2Ctx.textBaseline = "middle";
            l2Ctx.fillStyle = "#fff";
            l2Ctx.fillText(it.d.kind === "greenlight" ? "🟢" : "⏱️", 0, 1);
          }
          l2Ctx.restore();
        });

        // Player Yellow Cab
        const cp = projL2(w, h, r.lanePos, 0.84);
        l2Ctx.save();
        l2Ctx.translate(cp.x, cp.y);
        l2Ctx.rotate(r.tilt);
        l2Ctx.scale(cp.scale * 1.1, cp.scale * 1.1);
        l2Ctx.fillStyle = "rgba(0,0,0,0.42)";
        l2Ctx.beginPath(); l2Ctx.ellipse(0, 8, 44, 13, 0, 0, Math.PI * 2); l2Ctx.fill();
        l2Ctx.fillStyle = "#facc15";
        l2Ctx.beginPath(); l2Ctx.roundRect(-38, -38, 76, 36, 9); l2Ctx.fill();
        l2Ctx.fillStyle = "#1e293b";
        l2Ctx.beginPath(); l2Ctx.roundRect(-28, -58, 56, 22, 8); l2Ctx.fill();
        l2Ctx.fillStyle = "#7dd3fc";
        l2Ctx.fillRect(-22, -53, 44, 13);
        l2Ctx.fillStyle = "#fef08a";
        l2Ctx.fillRect(-13, -68, 26, 10);
        l2Ctx.fillStyle = "#1e293b";
        l2Ctx.font = "900 7.5px Inter, sans-serif";
        l2Ctx.textAlign = "center";
        l2Ctx.fillText("TAXI", 0, -60);
        l2Ctx.fillStyle = "#ef4444";
        l2Ctx.fillRect(-34, -22, 12, 7); l2Ctx.fillRect(22, -22, 12, 7);
        l2Ctx.restore();

        // Popups
        r.popups.forEach(p => {
          const pp = projL2(w, h, p.lane, 0.82);
          l2Ctx.globalAlpha = Math.min(1, p.life * 1.3);
          l2Ctx.font = "900 15px Inter, sans-serif";
          l2Ctx.textAlign = "center";
          l2Ctx.lineWidth = 4; l2Ctx.strokeStyle = "#0f172a";
          l2Ctx.strokeText(p.text, pp.x, h * p.y);
          l2Ctx.fillStyle = p.color;
          l2Ctx.fillText(p.text, pp.x, h * p.y);
        });
        l2Ctx.globalAlpha = 1;
        l2Ctx.restore();
      }

      /* =====================================================================
         9. LEVEL 3: TERMINAL 1 AIRPORT HUSTLE (9 SEQUENTIAL CHECKPOINTS)
      ===================================================================== */
      // Terminal 1 Floor Zones (normalized 0..640 x 0..420 coordinate space)
      const L3_ZONES = {
        curb:     { x: 95,  y: 350, label: "1-2. Drop-off Curb", icon: "🚕", color: "#f59e0b" },
        carts:    { x: 245, y: 315, label: "3-4. Cart Rack",     icon: "🛒", color: "#3b82f6" },
        fids:     { x: 325, y: 185, label: "5. FIDS Screens",    icon: "🖥️", color: "#6366f1" },
        counterA: { x: 145, y: 95,  label: "Counter A",          icon: "⚖️", color: "#14b8a6" },
        counterB: { x: 325, y: 80,  label: "Counter B",          icon: "⚖️", color: "#14b8a6" },
        counterC: { x: 505, y: 95,  label: "Counter C",          icon: "⚖️", color: "#14b8a6" },
        security: { x: 525, y: 270, label: "9-10. Security",     icon: "🛂", color: "#ef4444" },
        gate:     { x: 110, y: 215, label: "11. Boarding Gate",  icon: "🛫", color: "#0ea5e9" }
      };

      function getActiveL3TargetZone() {
        const s = game.l3.step;
        if (s <= 2) return L3_ZONES.curb;
        if (s <= 4) return L3_ZONES.carts;
        if (s === 5) return L3_ZONES.fids;
        if (s <= 8) return L3_ZONES["counter" + game.l3.assignedCounter];
        if (s <= 10) return L3_ZONES.security;
        return L3_ZONES.gate;
      }

      function startLevel3(fromQuickJump = false) {
        game.level = 3;
        game.paused = false;
        game.ended = false;
        if (game.timeLeft <= 0) game.timeLeft = TOTAL_RUSH_SECONDS;
        game.lastWholeSec = Math.ceil(game.timeLeft);

        const counters = ["A", "B", "C"];
        const assignedCounter = counters[Math.floor(Math.random() * counters.length)];
        const myFlight = game.flight || FLIGHT_ROUTES[0];
        const others = shuffleArray(FLIGHT_ROUTES.filter(f => f.code !== myFlight.code)).slice(0, 4);
        const statuses = ["ON TIME", "BOARDING", "LAST CALL", "ON TIME"];
        const fidsFlights = shuffleArray([
          { code: myFlight.code, dest: myFlight.dest, counter: assignedCounter, gate: myFlight.gate, status: "BOARDING", mine: true },
          ...others.map((f, idx) => ({
            code: f.code,
            dest: f.dest,
            counter: counters[(idx + 1) % 3],
            gate: f.gate,
            status: statuses[idx % statuses.length],
            mine: false
          }))
        ]);

        const l3 = game.l3;
        l3.step = 1;
        l3.playerX = 95;
        l3.playerY = 355;
        l3.targetX = null;
        l3.targetY = null;
        l3.isDragging = false;
        l3.dragOffsetX = 0;
        l3.dragOffsetY = 0;
        l3.lastMoveTime = 0;
        l3.hasCart = false;
        l3.bagsToRetrieve = [
          { id: "main", name: "Checked Suitcase", emoji: "🧳" },
          { id: "handbag", name: "Mandatory Handbag", emoji: "👜" }
        ];
        l3.bagsRetrieved = [];
        l3.bagsLoaded = [];
        l3.balancePos = 50;
        l3.balanceDir = 1;
        l3.assignedFlight = myFlight.code;
        l3.assignedDest = myFlight.dest;
        l3.assignedGate = myFlight.gate;
        L3_ZONES.gate.label = `11. Gate ${myFlight.gate}`;
        l3.assignedCounter = assignedCounter;
        l3.fidsFlights = fidsFlights;
        l3.scaleRevealed = false;
        l3.scaleCleared = false;
        l3.boardingPassCollected = false;
        l3.bagCheckedIn = false;
        l3.checkinScanAlerted = false;
        l3.toteScanned = false;
        l3.secItems = [
          { id: "jacket",      name: "Jacket",        emoji: "🧥", kind: "wear",    removed: false, restored: false },
          { id: "watch",       name: "Watch",         emoji: "⌚", kind: "wear",    removed: false, restored: false },
          { id: "ornaments",   name: "Ornaments",     emoji: "💍", kind: "wear",    removed: false, restored: false },
          { id: "belt",        name: "Belt",          emoji: "🪢", kind: "wear",    removed: false, restored: false },
          { id: "mobile",      name: "Mobile",        emoji: "📱", kind: "handbag", removed: false, restored: false },
          { id: "charger",     name: "Charger Cable", emoji: "🔌", kind: "handbag", removed: false, restored: false },
          { id: "laptop",      name: "Laptop & Tech", emoji: "💻", kind: "handbag", removed: false, restored: false }
        ];
        l3.secMissedIds = new Set();
        l3.travelers = Array.from({ length: 6 }, (_, i) => ({
          x: 160 + (i * 80) % 360,
          y: 140 + (i * 45) % 170,
          vx: (i % 2 === 0 ? 1 : -1) * (35 + i * 6),
          vy: (i % 3 === 0 ? 1 : -1) * 24,
          color: ["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#fb7185"][i]
        }));

        startModal.classList.remove("open");
        transModal.classList.remove("open");
        pauseModal.classList.remove("open");
        endModal.classList.remove("open");

        applyBagColorsToUI();
        showScreen(3);
        renderL3Station();
        updateGlobalHUD();
      }

      function advanceL3Step(nextStep, bonusPts = 150, toastMsg = "") {
        game.score += bonusPts;
        game.l3.step = nextStep;
        if (toastMsg) elL3Toast.textContent = toastMsg;
        renderSubHUD();
        renderL3Station();
        updateGlobalHUD();
      }

      function isPlayerNearZone(zone, dist = 56) {
        return Math.hypot(game.l3.playerX - zone.x, game.l3.playerY - zone.y) <= dist;
      }

      function positionL3ActionBox() {
        if (!elL3ZoneBox || !elL3CanvasBox) return;
        const boxW = elL3CanvasBox.clientWidth;
        const boxH = elL3CanvasBox.clientHeight;
        if (boxW < 40 || boxH < 40) return;

        const s = game.l3.step;
        elL3ZoneBox.classList.toggle("wide-box", s === 5 || s === 9 || s === 10 || (s === 6 && game.l3.scaleRevealed && !game.l3.scaleCleared));

        const target = getActiveL3TargetZone();
        const atZone = isPlayerNearZone(target, 68);

        const zoneCx = (target.x / 640) * boxW;
        const zoneCy = (target.y / 420) * boxH;
        const zoneHalfW = (58 / 640) * boxW;
        const zoneHalfH = (32 / 420) * boxH;
        const zRect = {
          l: zoneCx - zoneHalfW,
          r: zoneCx + zoneHalfW,
          t: zoneCy - zoneHalfH,
          b: zoneCy + zoneHalfH
        };

        const playerPx = (game.l3.playerX / 640) * boxW;
        const playerPy = (game.l3.playerY / 420) * boxH;
        const pRect = {
          l: playerPx - 28,
          r: playerPx + 28,
          t: playerPy - 38,
          b: playerPy + 26
        };

        const margin = 8;
        const gap = 8;
        const toastSafeTop = 10;
        const toastSafeBottom = 46; // keep clear of bottom floating toast bar

        const panelW = Math.min(elL3ZoneBox.offsetWidth || 300, boxW - margin * 2);
        const panelH = Math.min(elL3ZoneBox.offsetHeight || 130, boxH - margin * 2);

        function clampPos(x, y) {
          return {
            x: Math.max(margin, Math.min(boxW - panelW - margin, x)),
            y: Math.max(toastSafeTop, Math.min(boxH - panelH - toastSafeBottom, y))
          };
        }

        function overlapArea(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
          const ox = Math.max(0, Math.min(ax2, bx2) - Math.max(ax1, bx1));
          const oy = Math.max(0, Math.min(ay2, by2) - Math.max(ay1, by1));
          return ox * oy;
        }

        const candidates = [
          // 1. Directly above target (preferred)
          { ...clampPos(zoneCx - panelW / 2, zRect.t - gap - panelH), pref: 0 },
          // 2. Directly below target
          { ...clampPos(zoneCx - panelW / 2, zRect.b + gap), pref: 15 },
          // 3. Bottom-left / Bottom-right corners (great when target is top & player is center/FIDS)
          { ...clampPos(margin, boxH - panelH - toastSafeBottom), pref: 25 },
          { ...clampPos(boxW - panelW - margin, boxH - panelH - toastSafeBottom), pref: 25 },
          // 4. Left / Right of target
          { ...clampPos(zRect.l - gap - panelW, zoneCy - panelH / 2), pref: 20 },
          { ...clampPos(zRect.r + gap, zoneCy - panelH / 2), pref: 20 },
          // 5. Top-left / Top-right corners
          { ...clampPos(margin, toastSafeTop), pref: 30 },
          { ...clampPos(boxW - panelW - margin, toastSafeTop), pref: 30 }
        ];

        let best = candidates[0];
        let bestScore = Infinity;

        for (const c of candidates) {
          const ax1 = c.x, ay1 = c.y, ax2 = c.x + panelW, ay2 = c.y + panelH;
          const targetHit = overlapArea(ax1, ay1, ax2, ay2, zRect.l, zRect.t, zRect.r, zRect.b);
          const playerHit = overlapArea(ax1, ay1, ax2, ay2, pRect.l, pRect.t, pRect.r, pRect.b);
          // Heavily penalize hiding the player (especially when not yet at zone!) and hiding the target
          const playerWeight = atZone ? 20 : 120;
          const score = targetHit * 80 + playerHit * playerWeight + c.pref * 10;
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }

        elL3ZoneBox.style.left = `${Math.round(best.x)}px`;
        elL3ZoneBox.style.top = `${Math.round(best.y)}px`;
      }

      function renderL3Station() {
        const l3 = game.l3;
        const s = l3.step;
        elL3StepTag.textContent = `Step ${s} / 11`;
        const target = getActiveL3TargetZone();
        const atZone = isPlayerNearZone(target, 68);

        if (s === 1) {
          elL3StationTitle.textContent = "🚕 1. Terminal 1 Drop-off";
          elL3StationBody.innerHTML = `
            <p style="margin:0;font-size:0.86rem;color:var(--muted);">Your yellow cab just pulled up to the Terminal 1 Departure Curb! Hop out fast before curbside traffic honks.</p>
            <div class="bag-stack-zone">
              <div style="font-size:2.4rem;">🚕 💨 🏢</div>
              <div style="font-weight:800;font-size:0.86rem;">Curbside Arrival · Flight ${l3.assignedFlight} (${l3.assignedDest})</div>
            </div>
            <button id="l3-act-exit-cab" class="btn primary" type="button" style="padding:12px;">🚪 Exit Cab at Departure Curb</button>
          `;
          document.getElementById("l3-act-exit-cab").addEventListener("click", () => {
            SFX.click();
            advanceL3Step(2, 120, "Out of the cab! Now pop the trunk and grab all your luggage.");
          });
        } else if (s === 2) {
          elL3StationTitle.textContent = "🧳 2. Baggage Retrieval";
          const rem = l3.bagsToRetrieve.length - l3.bagsRetrieved.length;
          elL3StationBody.innerHTML = `
            <p style="margin:0;font-size:0.85rem;color:var(--muted);">Open the cab trunk and tap every bag packed in Level 1 to unload it onto the sidewalk (${l3.bagsRetrieved.length}/${l3.bagsToRetrieve.length}).</p>
            <div class="sec-items-grid">
              ${l3.bagsToRetrieve.map(b => {
                const got = l3.bagsRetrieved.includes(b.id);
                return `<button class="sec-item-btn ${got ? "in-tray" : ""}" data-ret-bag="${b.id}" type="button" ${got ? "disabled" : ""}>
                  <span style="font-size:1.8rem;">${b.emoji}</span>
                  <span>${b.name}</span>
                  <span style="font-size:0.68rem;color:var(--teal);">${got ? "Unloaded ✓" : "Tap to Pull"}</span>
                </button>`;
              }).join("")}
            </div>
            <div style="font-size:0.78rem;font-weight:700;color:var(--muted);">${rem} bag${rem === 1 ? "" : "s"} left in trunk.</div>
          `;
          elL3StationBody.querySelectorAll("[data-ret-bag]").forEach(btn => {
            btn.addEventListener("click", () => {
              const id = btn.getAttribute("data-ret-bag");
              if (!l3.bagsRetrieved.includes(id)) {
                l3.bagsRetrieved.push(id);
                SFX.bagThud(1);
                if (l3.bagsRetrieved.length === l3.bagsToRetrieve.length) {
                  advanceL3Step(3, 180, "All bags unloaded! Walk to the pulsing 🛒 Cart Rack to grab a trolley.");
                } else {
                  renderL3Station();
                }
              }
            });
          });
        } else if (s === 3) {
          elL3StationTitle.textContent = "🛒 3. Finding a Luggage Cart";
          elL3StationBody.innerHTML = `
            <p style="margin:0;color:var(--muted);">${atZone ? "You reached the Trolley Bay! Grab a luggage cart." : "Grab &amp; <strong>drag the traveler with your mouse</strong> to the glowing <strong>🛒 Trolley Bay</strong>!"}</p>
            <button id="l3-act-grab-cart" class="btn primary" type="button" ${atZone ? "" : "disabled"}>🛒 Grab Empty Luggage Cart</button>
          `;
          document.getElementById("l3-act-grab-cart").addEventListener("click", () => {
            l3.hasCart = true;
            SFX.cartRoll();
            advanceL3Step(4, 160, "Cart grabbed! Now load your bags onto the trolley using the 5-color bar.");
          });
        } else if (s === 4) {
          elL3StationTitle.textContent = "📦 4. Load Bags onto Trolley";
          const remaining = l3.bagsToRetrieve.length - l3.bagsLoaded.length;
          elL3StationBody.innerHTML = `
            <p style="margin:0;font-size:0.8rem;color:var(--muted);">Watch the 5-color bar! Tap each bag ONLY when the pointer hits <strong>that bag's color</strong> (check your bags on the right →).</p>
            <div class="five-color-track"><div class="five-color-needle" id="l3-bal-needle" style="left:${l3.balancePos}%;"></div></div>
            <div class="sec-items-grid">
              ${l3.bagsToRetrieve.map(b => {
                const loaded = l3.bagsLoaded.includes(b.id);
                const col = b.id === "main" ? game.suitcaseColor : game.handbagColor;
                return `<button class="sec-item-btn ${loaded ? "in-tray" : ""}" data-load-bag="${b.id}" type="button" ${loaded ? "disabled" : ""} style="border-color:${loaded ? "var(--teal)" : col.hex};">
                  <span style="font-size:1.55rem;">${b.emoji}</span>
                  <span>${b.name}</span>
                  <span style="font-size:0.66rem;font-weight:900;color:${loaded ? "var(--teal)" : col.dark};">${loaded ? "Loaded ✓" : "Tap on " + col.name}</span>
                </button>`;
              }).join("")}
            </div>
            <div id="l3-load-status" style="font-size:0.76rem;font-weight:700;color:var(--muted);">${remaining} bag${remaining === 1 ? "" : "s"} left to load onto trolley.</div>
          `;
          elL3StationBody.querySelectorAll("[data-load-bag]").forEach(btn => {
            btn.addEventListener("click", () => {
              const id = btn.getAttribute("data-load-bag");
              if (l3.bagsLoaded.includes(id)) return;
              const col = id === "main" ? game.suitcaseColor : game.handbagColor;
              const segIdx = Math.min(4, Math.max(0, Math.floor(l3.balancePos / 20)));
              if (segIdx === col.idx) {
                l3.bagsLoaded.push(id);
                game.score += 100;
                SFX.bagThud(0);
                elL3Toast.textContent = `🎯 Matched ${col.name}! ${id === "main" ? "Suitcase" : "Handbag"} loaded onto trolley (+100 pts).`;
                updateGlobalHUD();
                if (l3.bagsLoaded.length >= l3.bagsToRetrieve.length) {
                  advanceL3Step(5, 220, "Both bags loaded on trolley! Roll up to the 🖥️ FIDS Flight Screens.");
                } else {
                  renderL3Station();
                }
              } else {
                SFX.scaleFail();
                game.stress = Math.min(100, game.stress + 6);
                game.timeLeft = Math.max(1, game.timeLeft - 2);
                const st = document.getElementById("l3-load-status");
                if (st) {
                  st.style.color = "#dc2626";
                  st.textContent = `❌ Missed! Wait for the pointer to enter ${col.name} (-2s).`;
                }
                elL3Toast.textContent = `Wrong color! Tap when pointer is on ${col.name} (-2s).`;
                updateGlobalHUD();
              }
            });
          });
        } else if (s === 5) {
          elL3StationTitle.textContent = "🖥️ 5. Checking Flight Screens (FIDS)";
          elL3StationBody.innerHTML = `
            <p style="margin:0;color:var(--muted);">${atZone ? `Find <strong>${l3.assignedFlight} (${l3.assignedDest})</strong> and click its row to lock in your Check-in Counter!` : `Drag the traveler with your mouse to the pulsing <strong>🖥️ FIDS Screens</strong> to check Flight ${l3.assignedFlight}.`}</p>
            ${atZone ? `
              <div class="fids-board">
                <div class="fids-row hdr"><span>FLIGHT</span><span>DESTINATION</span><span>COUNTER</span><span>STATUS</span></div>
                ${l3.fidsFlights.map(f => `
                  <div class="fids-row selectable" data-fids-flight="${f.code}">
                    <span class="fids-badge">${f.code}</span>
                    <span>${f.dest}</span>
                    <span>Zone ${f.counter}</span>
                    <span style="color:${f.mine ? "#4ade80" : "#cbd5e1"};">${f.status}</span>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          `;
          if (atZone) {
            elL3StationBody.querySelectorAll("[data-fids-flight]").forEach(row => {
              row.addEventListener("click", () => {
                const code = row.getAttribute("data-fids-flight");
                if (code === l3.assignedFlight) {
                  SFX.fidsChime();
                  advanceL3Step(6, 250, `Flight ${l3.assignedFlight} confirmed at Counter ${l3.assignedCounter}! Drag her to Counter ${l3.assignedCounter}.`);
                } else {
                  SFX.scaleFail();
                  game.stress = Math.min(100, game.stress + 10);
                  game.timeLeft = Math.max(1, game.timeLeft - 3);
                  elL3Toast.textContent = `Wrong flight! Look for ${l3.assignedFlight} to ${l3.assignedDest} (-3s).`;
                  updateGlobalHUD();
                }
              });
            });
          }
        } else if (s === 6) {
          elL3StationTitle.textContent = `⚖️ 6. Baggage Weighing (Counter ${l3.assignedCounter})`;
          const extraSuitcase = Array.from(game.packedIds).map(getPackItem).filter(i => i && !game.l1RequiredIds.has(i.id));
          const extraHandbag = Array.from(game.handbagIds).map(getPackItem).filter(i => i && !game.l1RequiredIds.has(i.id));
          const totalExtras = extraSuitcase.length + extraHandbag.length;

          if (!atZone) {
            elL3StationBody.innerHTML = `
              <p style="margin:0;color:var(--muted);">Drag the traveler with your mouse to <strong>Check-in Counter ${l3.assignedCounter}</strong> to weigh your suitcase &amp; handbag!</p>
            `;
          } else if (!l3.scaleRevealed) {
            elL3StationBody.innerHTML = `
              <div class="scale-display">
                <div style="font-size:0.72rem;color:#94a3b8;text-transform:uppercase;font-weight:800;">Airline Limit: ${AIRLINE_LIMIT_KG.toFixed(1)} kg · List Check</div>
                <div class="scale-kg">??.? kg</div>
                <div style="font-size:0.75rem;color:#cbd5e1;margin-top:3px;">Weigh your Suitcase &amp; Handbag!</div>
              </div>
              <button id="l3-act-weigh" class="btn primary" type="button">⚖️ Place Suitcase &amp; Handbag on Scale</button>
            `;
            document.getElementById("l3-act-weigh").addEventListener("click", () => {
              l3.scaleRevealed = true;
              game.currentWeightKg = computeHiddenWeight();
              if (totalExtras === 0 && game.currentWeightKg <= AIRLINE_LIMIT_KG) {
                SFX.scalePass();
                game.smartPackerAwarded = true;
                l3.scaleCleared = true;
                game.score += 800;
                burstConfetti(40);
                elL3Toast.textContent = `🎉 SMART PACKER! Exact list packed (${game.currentWeightKg.toFixed(1)} kg) (+800 bonus)!`;
              } else if (totalExtras > 0) {
                SFX.scaleFail();
                game.stress = Math.min(100, game.stress + 20);
                game.timeLeft = Math.max(1, game.timeLeft - 5);
                elL3Toast.textContent = `🚨 WEIGHT EXCEEDED! ${totalExtras} extra not-required item${totalExtras === 1 ? "" : "s"} found (-5s). Remove them!`;
              } else {
                SFX.scaleFail();
                game.stress = Math.min(100, game.stress + 22);
                game.timeLeft = Math.max(1, game.timeLeft - 5);
                elL3Toast.textContent = `🚨 WEIGHT EXCEEDED (${game.currentWeightKg.toFixed(1)} kg)! -5s penalty!`;
              }
              updateGlobalHUD();
              renderL3Station();
            });
          } else {
            const w = computeHiddenWeight();
            game.currentWeightKg = w;
            const overKg = Math.max(0, +(w - AIRLINE_LIMIT_KG).toFixed(1));
            const fee = Math.ceil(overKg * 15);

            if (totalExtras > 0) {
              const targetFromSuitcase = extraSuitcase.length > 0;
              const targetItem = targetFromSuitcase ? extraSuitcase[0] : extraHandbag[0];
              const targetBagName = targetFromSuitcase ? "🧳 Checked Suitcase" : "👜 Cabin Handbag";
              const bagItems = Array.from(targetFromSuitcase ? game.packedIds : game.handbagIds)
                .map(getPackItem)
                .filter(Boolean);
              const riddle = ITEM_RIDDLES[targetItem.id] || "Find the extra item that wasn't on your packing list!";

              elL3StationBody.innerHTML = `
                <div class="scale-display over" style="padding:7px 9px;">
                  <div style="font-size:0.7rem;color:#fecaca;font-weight:900;">🚨 WEIGHT EXCEEDED · ${totalExtras} EXTRA ITEM${totalExtras === 1 ? "" : "S"} LEFT</div>
                  <div style="font-size:0.74rem;color:#fff;margin-top:2px;">Solve the puzzle to spot &amp; remove the not-required item from your <strong>${targetBagName}</strong>!</div>
                </div>
                <div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px;padding:7px 9px;">
                  <div style="font-size:0.68rem;font-weight:900;color:#b45309;text-transform:uppercase;letter-spacing:0.04em;">🧩 Puzzle Clue (${targetBagName})</div>
                  <div style="font-size:0.76rem;font-weight:700;color:#1e293b;margin-top:2px;font-style:italic;">“${riddle}”</div>
                </div>
                <div id="l3-puzzle-feedback" style="font-size:0.71rem;font-weight:800;color:var(--muted);">Tap the matching item inside your ${targetBagName}:</div>
                <div class="sec-items-grid" style="grid-template-columns:repeat(auto-fill, minmax(46px, 1fr));gap:5px;">
                  ${bagItems.map(it => `
                    <button class="sec-item-btn" data-puzzle-pick="${it.id}" type="button" title="Tap to remove" style="padding:6px 4px;min-height:42px;">
                      <span style="font-size:1.35rem;line-height:1;">${it.emoji}</span>
                    </button>
                  `).join("")}
                </div>
              `;

              elL3StationBody.querySelectorAll("[data-puzzle-pick]").forEach(btn => {
                btn.addEventListener("click", () => {
                  const id = btn.getAttribute("data-puzzle-pick");
                  if (id === targetItem.id) {
                    if (targetFromSuitcase) game.packedIds.delete(id);
                    else game.handbagIds.delete(id);
                    game.score = Math.max(0, game.score - Math.round(targetItem.pts * 0.4));
                    SFX.unpack();
                    const remS = Array.from(game.packedIds).filter(x => !game.l1RequiredIds.has(x)).length;
                    const remH = Array.from(game.handbagIds).filter(x => !game.l1RequiredIds.has(x)).length;
                    if (remS === 0 && remH === 0 && computeHiddenWeight() <= AIRLINE_LIMIT_KG) {
                      l3.scaleCleared = true;
                      SFX.scalePass();
                      elL3Toast.textContent = `🎯 Solved! Removed ${targetItem.name} — all extra items cleared!`;
                    } else {
                      elL3Toast.textContent = `🎯 Solved! Removed ${targetItem.name}. Solve the next clue!`;
                    }
                    updateGlobalHUD();
                    renderL3Station();
                  } else {
                    SFX.scaleFail();
                    game.timeLeft = Math.max(1, game.timeLeft - 2);
                    game.stress = Math.min(100, game.stress + 5);
                    btn.style.borderColor = "#dc2626";
                    btn.style.background = "#fee2e2";
                    const fb = document.getElementById("l3-puzzle-feedback");
                    if (fb) {
                      fb.style.color = "#dc2626";
                      fb.textContent = "❌ Wrong item! Read the puzzle clue again (-2s).";
                    }
                    elL3Toast.textContent = "Wrong item! Match the puzzle clue (-2s).";
                    updateGlobalHUD();
                  }
                });
              });
            } else if (overKg <= 0 || l3.scaleCleared) {
              elL3StationBody.innerHTML = `
                <div class="scale-display ok">
                  <div style="font-size:0.72rem;color:#a7f3d0;font-weight:800;">✅ CLEARED — WEIGHT &amp; LIST VERIFIED!</div>
                  <div class="scale-kg">${w.toFixed(1)} kg</div>
                  <div style="font-size:0.75rem;color:#d1fae5;margin-top:3px;">${game.smartPackerAwarded ? "🏆 Smart Packer Bonus (+800 pts)!" : "Extra items removed — ready to check in!"}</div>
                </div>
                <button id="l3-act-scale-next" class="btn green" type="button">🎫 Proceed to Boarding Pass →</button>
              `;
              document.getElementById("l3-act-scale-next").addEventListener("click", () => {
                SFX.click();
                advanceL3Step(7, 150, "Scale cleared! Print and collect your boarding pass.");
              });
            } else {
              elL3StationBody.innerHTML = `
                <div class="scale-display over">
                  <div style="font-size:0.72rem;color:#fecaca;font-weight:800;">🚨 WEIGHT EXCEEDED BY +${overKg.toFixed(1)} KG!</div>
                  <div class="scale-kg">${w.toFixed(1)} / ${AIRLINE_LIMIT_KG.toFixed(1)} kg</div>
                  <div style="font-size:0.74rem;color:#fee2e2;margin-top:3px;">Pay the $${fee} overweight fee to clear the scale!</div>
                </div>
                <button id="l3-act-pay-fee" class="btn primary" type="button">💳 Pay $${fee} Overweight Fee (Instant Clear)</button>
              `;
              document.getElementById("l3-act-pay-fee").addEventListener("click", () => {
                game.budget = Math.max(0, game.budget - fee);
                game.feesPaid += fee;
                game.score = Math.max(0, game.score - fee * 3);
                l3.scaleCleared = true;
                SFX.scalePass();
                updateGlobalHUD();
                renderL3Station();
              });
            }
          }
        } else if (s === 7) {
          elL3StationTitle.textContent = "🎫 7. Getting Boarding Pass";
          elL3StationBody.innerHTML = `
            <p style="margin:0;font-size:0.85rem;color:var(--muted);">Baggage approved! Print and grab your official boarding pass for <strong>Flight ${l3.assignedFlight} to ${l3.assignedDest}</strong>.</p>
            <div class="boarding-pass-stub">
              <div style="display:flex;justify-content:space-between;font-weight:900;color:#0369a1;">
                <span>✈️ FLIGHT ${l3.assignedFlight}</span><span>GATE ${l3.assignedGate} · SEAT 12A</span>
              </div>
              <div style="font-size:0.82rem;color:var(--muted);">Terminal 1 · Counter ${l3.assignedCounter} Cleared · Checked Bag Approved</div>
            </div>
            <button id="l3-act-print-bp" class="btn teal" type="button" style="padding:12px;">🖨️ Print &amp; Collect Boarding Pass</button>
          `;
          document.getElementById("l3-act-print-bp").addEventListener("click", () => {
            l3.boardingPassCollected = true;
            SFX.printer();
            advanceL3Step(8, 200, "Boarding pass in hand! Drop your checked suitcase onto the conveyor belt.");
          });
        } else if (s === 8) {
          elL3StationTitle.textContent = "🔄 8. Luggage Check-in Belt & X-Ray";
          const contrabandInSuitcase = Array.from(game.packedIds)
            .map(getPackItem)
            .filter(it => it && it.bag === "handbag");

          if (l3.checkinScanAlerted && contrabandInSuitcase.length > 0) {
            elL3StationBody.innerHTML = `
              <div class="scale-display over" style="padding:10px 12px;">
                <div style="font-size:0.75rem;color:#fecaca;font-weight:900;">🚨 BAGGAGE SCANNER ALERT!</div>
                <div style="font-size:0.82rem;color:#fff;font-weight:700;margin-top:3px;">
                  Electronic devices (including charging cables) are not allowed in your Checked Suitcase! Unzip your suitcase and move each item into your <strong>👜 Handbag</strong>.
                </div>
              </div>
              <div class="sec-items-grid">
                ${contrabandInSuitcase.map(it => `
                  <button class="sec-item-btn missed" data-move-hb="${it.id}" type="button">
                    <span style="font-size:1.5rem;">${it.emoji}</span>
                    <span>${it.name}</span>
                    <span style="font-size:0.65rem;color:#be185d;">Move to 👜 Handbag</span>
                  </button>
                `).join("")}
              </div>
              <button class="btn primary" type="button" disabled style="padding:11px;">
                🔒 Remove ${contrabandInSuitcase.length} Item${contrabandInSuitcase.length === 1 ? "" : "s"} Before Check-in
              </button>
            `;
            elL3StationBody.querySelectorAll("[data-move-hb]").forEach(btn => {
              btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-move-hb");
                if (game.packedIds.has(id)) {
                  game.packedIds.delete(id);
                  game.handbagIds.add(id);
                  SFX.unpack();
                  elL3Toast.textContent = `Moved ${getPackItem(id)?.name || "item"} from Checked Suitcase to 👜 Handbag!`;
                  renderL3Station();
                }
              });
            });
          } else {
            elL3StationBody.innerHTML = `
              <p style="margin:0;font-size:0.85rem;color:var(--muted);">${l3.checkinScanAlerted ? "✅ All restricted items moved to your 👜 Handbag! Send your suitcase down the belt now." : "Drop your checked suitcase onto the baggage conveyor belt for X-ray screening."}</p>
              <div class="conveyor-belt">
                <span style="font-size:2rem;background:rgba(255,255,255,0.92);padding:4px 12px;border-radius:10px;">🧳 ➡️ 📡 ➡️ ✈️</span>
              </div>
              <button id="l3-act-belt" class="btn ${l3.checkinScanAlerted ? "green" : "primary"}" type="button" style="padding:12px;">🧳 Drop Suitcase on Check-in Belt</button>
            `;
            document.getElementById("l3-act-belt").addEventListener("click", () => {
              if (contrabandInSuitcase.length > 0) {
                l3.checkinScanAlerted = true;
                SFX.scannerBeep(false);
                game.timeLeft = Math.max(1, game.timeLeft - 4);
                game.stress = Math.min(100, game.stress + 15);
                elL3Toast.textContent = `🚨 Scanner flagged ${contrabandInSuitcase.map(i => i.name).join(", ")} in your suitcase (-4s)! Move them to your 👜 Handbag!`;
                updateGlobalHUD();
                renderL3Station();
              } else {
                l3.bagCheckedIn = true;
                SFX.cartRoll();
                advanceL3Step(9, 220, "Checked suitcase cleared X-ray! Take your 👜 Handbag to the Security Gate.");
              }
            });
          }
        } else if (s === 9) {
          elL3StationTitle.textContent = "🛂 9. Security Tote & X-Ray";
          if (!atZone) {
            elL3StationBody.innerHTML = `
              <p style="margin:0;color:var(--muted);">Drag the traveler with your mouse to the <strong>🛂 Security Area</strong> for X-ray conveyor &amp; guard scan!</p>
            `;
          } else {
            const totalSec = l3.secItems.length;
            const inToteCount = l3.secItems.filter(i => i.removed).length;
            const leftCount = totalSec - inToteCount;
            elL3StationBody.innerHTML = `
              <p style="margin:0;font-size:0.82rem;color:var(--muted);">Put all <strong>ornaments/wearables &amp; handbag electronics</strong> into the <strong>Security Tote</strong>, then send it through the X-ray conveyor!</p>
              <div class="conveyor-belt" style="height:54px;">
                ${l3.secItems.filter(i => i.removed).map(i => `<span style="background:#fff;padding:3px 7px;border-radius:8px;font-size:1.1rem;">${i.emoji}</span>`).join("") || `<span style="color:#cbd5e1;font-size:0.74rem;font-weight:800;">EMPTY SECURITY TOTE → X-RAY BELT</span>`}
              </div>
              <div class="sec-items-grid">
                ${l3.secItems.map(it => `
                  <button class="sec-item-btn ${it.removed ? "in-tray" : ""} ${l3.secMissedIds.has(it.id) ? "missed" : ""}" data-sec-id="${it.id}" type="button" ${it.removed ? "disabled" : ""}>
                    <span style="font-size:1.45rem;">${it.emoji}</span>
                    <span>${it.name}</span>
                    <span style="font-size:0.64rem;">${it.removed ? "In Tote ✓" : "Put in Tote"}</span>
                  </button>
                `).join("")}
              </div>
              <button id="l3-act-detector" class="btn ${leftCount === 0 ? "green" : "primary"}" type="button" style="padding:11px;">
                📡 Send Tote Through X-Ray &amp; Walk Through (${inToteCount}/${totalSec})
              </button>
            `;
            elL3StationBody.querySelectorAll("[data-sec-id]").forEach(btn => {
              btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-sec-id");
                const item = l3.secItems.find(i => i.id === id);
                if (item && !item.removed) {
                  item.removed = true;
                  l3.secMissedIds.delete(id);
                  SFX.click();
                  renderL3Station();
                }
              });
            });
            document.getElementById("l3-act-detector").addEventListener("click", () => {
              const missed = l3.secItems.filter(i => !i.removed);
              if (missed.length === 0) {
                SFX.scannerBeep(true);
                l3.toteScanned = true;
                advanceL3Step(10, 300, "Tote passed X-Ray! Now wear back your ornaments & pack electronics into your 👜 Handbag!");
              } else {
                SFX.scannerBeep(false);
                missed.forEach(m => l3.secMissedIds.add(m.id));
                game.timeLeft = Math.max(1, game.timeLeft - 6);
                game.stress = Math.min(100, game.stress + 20);
                elL3Toast.textContent = `🚨 BEEP (-6s)! Put ${missed.map(m => m.name).join(", ")} into the Tote first!`;
                updateGlobalHUD();
                renderL3Station();
              }
            });
          }
        } else if (s === 10) {
          elL3StationTitle.textContent = "👜 10. Collect Tote: Re-Wear & Re-Pack";
          const wearItems = l3.secItems.filter(i => i.kind === "wear");
          const bagItems = l3.secItems.filter(i => i.kind === "handbag");
          const doneCount = l3.secItems.filter(i => i.restored).length;
          const totalSec = l3.secItems.length;
          const allRestored = doneCount === totalSec;

          elL3StationBody.innerHTML = `
            <p style="margin:0;font-size:0.82rem;color:var(--muted);">Your tote cleared the X-ray conveyor! Tap to <strong>wear back</strong> your jacket &amp; ornaments, and <strong>pack back</strong> your mobile, charger &amp; laptop into your <strong>👜 Handbag</strong>.</p>
            <div style="font-size:0.74rem;font-weight:900;color:var(--teal-dark);text-transform:uppercase;">👗 Wear Back On</div>
            <div class="sec-items-grid">
              ${wearItems.map(it => `
                <button class="sec-item-btn ${it.restored ? "in-tray" : ""}" data-restore-id="${it.id}" type="button" ${it.restored ? "disabled" : ""}>
                  <span style="font-size:1.45rem;">${it.emoji}</span>
                  <span>${it.name}</span>
                  <span style="font-size:0.64rem;color:${it.restored ? "var(--teal)" : "inherit"};">${it.restored ? "Wearing ✓" : "Tap to Wear"}</span>
                </button>
              `).join("")}
            </div>
            <div style="font-size:0.74rem;font-weight:900;color:#be185d;text-transform:uppercase;">👜 Put Back in Handbag</div>
            <div class="sec-items-grid">
              ${bagItems.map(it => `
                <button class="sec-item-btn ${it.restored ? "in-tray" : ""}" data-restore-id="${it.id}" type="button" ${it.restored ? "disabled" : ""}>
                  <span style="font-size:1.45rem;">${it.emoji}</span>
                  <span>${it.name}</span>
                  <span style="font-size:0.64rem;color:${it.restored ? "var(--teal)" : "inherit"};">${it.restored ? "In Handbag ✓" : "Pack in 👜"}</span>
                </button>
              `).join("")}
            </div>
            <button id="l3-act-to-gate" class="btn ${allRestored ? "green" : "primary"}" type="button" ${allRestored ? "" : "disabled"} style="padding:10px;">
              🏃 Proceed to Gate ${l3.assignedGate} (${doneCount}/${totalSec} Ready)
            </button>
          `;

          elL3StationBody.querySelectorAll("[data-restore-id]").forEach(btn => {
            btn.addEventListener("click", () => {
              const id = btn.getAttribute("data-restore-id");
              const item = l3.secItems.find(i => i.id === id);
              if (item && !item.restored) {
                item.restored = true;
                SFX.bagThud(0);
                renderL3Station();
              }
            });
          });

          document.getElementById("l3-act-to-gate").addEventListener("click", () => {
            SFX.click();
            advanceL3Step(11, 200, `Security cleared! Navigate to 🛫 Gate ${l3.assignedGate} before time runs out!`);
          });
        } else if (s === 11) {
          elL3StationTitle.textContent = `🛫 11. Boarding Gate ${l3.assignedGate}`;
          if (!atZone) {
            elL3StationBody.innerHTML = `
              <p style="margin:0;color:var(--muted);"><strong>Final call for Flight ${l3.assignedFlight} (${l3.assignedDest})!</strong> Drag the traveler with your mouse to <strong>🛫 Gate ${l3.assignedGate}</strong> before time runs out!</p>
              <div style="font-size:0.74rem;font-weight:800;color:#dc2626;">⏱️ Reach the Gate Scan Machine before 00:00 or you'll miss your flight!</div>
            `;
          } else {
            elL3StationBody.innerHTML = `
              <p style="margin:0;color:var(--muted);">You made it to <strong>Gate ${l3.assignedGate}</strong> in time! Scan your boarding pass to board <strong>Flight ${l3.assignedFlight}</strong> to <strong>${l3.assignedDest}</strong>.</p>
              <button id="l3-act-board-flight" class="btn green" type="button" style="padding:10px;">
                ✈️ Scan Pass &amp; Board Flight ${l3.assignedFlight}!
              </button>
            `;
            document.getElementById("l3-act-board-flight").addEventListener("click", () => {
              SFX.victory();
              game.score += 700 + Math.round(game.timeLeft * 15);
              triggerEndGame(true);
            });
          }
        }
        requestAnimationFrame(positionL3ActionBox);
      }

      function updateLevel3(dt) {
        const l3 = game.l3;

        // Oscillate Cart Balance Needle in Step 4
        if (l3.step === 4) {
          l3.balancePos += l3.balanceDir * 64 * dt;
          if (l3.balancePos > 98) { l3.balancePos = 98; l3.balanceDir = -1; }
          if (l3.balancePos < 2)  { l3.balancePos = 2;  l3.balanceDir = 1; }
          const needle = document.getElementById("l3-bal-needle");
          if (needle) needle.style.left = `${l3.balancePos}%`;
        }

        // Move ambient airport travelers
        l3.travelers.forEach(tr => {
          tr.x += tr.vx * dt;
          tr.y += tr.vy * dt;
          if (tr.x < 70 || tr.x > 570) tr.vx *= -1;
          if (tr.y < 125 || tr.y > 330) tr.vy *= -1;
        });

        // Mouse-drag-only movement in Level 3 (handled by pointerdown/pointermove/pointerup)
        l3.playerX = Math.max(36, Math.min(604, l3.playerX));
        l3.playerY = Math.max(58, Math.min(386, l3.playerY));
      }

      function renderLevel3(time) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = l3Canvas.width / dpr;
        const h = l3Canvas.height / dpr;
        if (w < 10 || h < 10) return;

        const sx = w / 640;
        const sy = h / 420;
        l3Ctx.save();
        l3Ctx.scale(sx, sy);

        // Polished Terminal Floor Tiles
        l3Ctx.fillStyle = "#f1f5f9";
        l3Ctx.fillRect(0, 0, 640, 420);
        l3Ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
        l3Ctx.lineWidth = 1;
        for (let gx = 0; gx <= 640; gx += 40) { l3Ctx.beginPath(); l3Ctx.moveTo(gx, 0); l3Ctx.lineTo(gx, 420); l3Ctx.stroke(); }
        for (let gy = 0; gy <= 420; gy += 40) { l3Ctx.beginPath(); l3Ctx.moveTo(0, gy); l3Ctx.lineTo(640, gy); l3Ctx.stroke(); }

        // Outdoor Drop-off Road Strip at Bottom
        l3Ctx.fillStyle = "#475569";
        l3Ctx.fillRect(0, 368, 640, 52);
        l3Ctx.fillStyle = "#facc15";
        l3Ctx.fillRect(0, 364, 640, 4);

        // Parked Cab at Curb
        l3Ctx.fillStyle = "#facc15";
        l3Ctx.strokeStyle = "#1e293b";
        l3Ctx.lineWidth = 2;
        l3Ctx.beginPath(); l3Ctx.roundRect(45, 376, 100, 30, 8); l3Ctx.fill(); l3Ctx.stroke();
        l3Ctx.fillStyle = "#1e293b";
        l3Ctx.font = "900 11px Inter, sans-serif";
        l3Ctx.textAlign = "center";
        l3Ctx.fillText("TAXI", 95, 395);

        const activeTarget = getActiveL3TargetZone();
        const l3 = game.l3;

        // ============================================================
        // DETAILED TERMINAL 1 ARCHITECTURAL DIAGRAMS
        // ============================================================

        // 1. CHECK-IN COUNTERS A, B, C (Desks, Agents, Monitors, Baggage Scales & Queue Ropes)
        ["counterA", "counterB", "counterC"].forEach((key) => {
          const z = L3_ZONES[key];
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;

          if (isTarget) {
            l3Ctx.fillStyle = "rgba(238, 93, 69, 0.2)";
            l3Ctx.beginPath(); l3Ctx.ellipse(z.x, z.y, 76 + pulse, 42 + pulse * 0.5, 0, 0, Math.PI * 2); l3Ctx.fill();
          }

          // Floor zone mat
          l3Ctx.fillStyle = isTarget ? "#fff7ed" : "#ecfdf5";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : "#14b8a6";
          l3Ctx.lineWidth = isTarget ? 3 : 1.8;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 68, z.y - 36, 136, 72, 12); l3Ctx.fill(); l3Ctx.stroke();

          // Airline Check-in Agent behind desk
          l3Ctx.fillStyle = "#0f766e";
          l3Ctx.beginPath(); l3Ctx.arc(z.x - 16, z.y - 20, 7, 0, Math.PI * 2); l3Ctx.fill();
          l3Ctx.fillStyle = "#fde68a";
          l3Ctx.beginPath(); l3Ctx.arc(z.x - 16, z.y - 27, 4.8, 0, Math.PI * 2); l3Ctx.fill();

          // Main Check-in Desk + Monitor
          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 56, z.y - 16, 76, 18, 4); l3Ctx.fill();
          l3Ctx.fillStyle = "#38bdf8";
          l3Ctx.fillRect(z.x - 42, z.y - 14, 16, 9);
          l3Ctx.fillStyle = "#94a3b8";
          l3Ctx.fillRect(z.x - 10, z.y - 13, 18, 7);

          // Baggage Weighing Scale / Belt beside desk
          l3Ctx.fillStyle = "#334155";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x + 24, z.y - 18, 34, 22, 4); l3Ctx.fill();
          l3Ctx.strokeStyle = "#64748b"; l3Ctx.lineWidth = 1.2;
          for (let sxOff = 29; sxOff <= 53; sxOff += 6) {
            l3Ctx.beginPath(); l3Ctx.moveTo(z.x + sxOff, z.y - 17); l3Ctx.lineTo(z.x + sxOff, z.y + 3); l3Ctx.stroke();
          }
          // Scale LED readout
          l3Ctx.fillStyle = "#22c55e";
          l3Ctx.fillRect(z.x + 30, z.y - 25, 22, 6);

          // Velvet Queue Stanchion Ropes
          l3Ctx.strokeStyle = "#0d9488"; l3Ctx.lineWidth = 1.6;
          l3Ctx.beginPath();
          l3Ctx.moveTo(z.x - 52, z.y + 12); l3Ctx.quadraticCurveTo(z.x - 20, z.y + 17, z.x + 12, z.y + 12);
          l3Ctx.stroke();
          [-52, 12].forEach(px => {
            l3Ctx.fillStyle = "#475569";
            l3Ctx.beginPath(); l3Ctx.arc(z.x + px, z.y + 12, 2.5, 0, Math.PI * 2); l3Ctx.fill();
          });

          // Label
          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.font = "900 10px Inter, sans-serif";
          l3Ctx.textAlign = "center";
          l3Ctx.fillText(`⚖️ ${z.label} · Check-in`, z.x, z.y + 29);
        });

        // 2. TROLLEY BAY AREA (Guardrail Corral + Parked Luggage Trolleys)
        {
          const z = L3_ZONES.carts;
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;

          if (isTarget) {
            l3Ctx.fillStyle = "rgba(238, 93, 69, 0.22)";
            l3Ctx.beginPath(); l3Ctx.ellipse(z.x, z.y, 70 + pulse, 38 + pulse * 0.5, 0, 0, Math.PI * 2); l3Ctx.fill();
          }

          l3Ctx.fillStyle = isTarget ? "#fff7ed" : "#eff6ff";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : "#3b82f6";
          l3Ctx.lineWidth = isTarget ? 3 : 2;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 62, z.y - 32, 124, 64, 12); l3Ctx.fill(); l3Ctx.stroke();

          // Metal Corral Rails
          l3Ctx.strokeStyle = "#64748b"; l3Ctx.lineWidth = 2.5;
          l3Ctx.beginPath();
          l3Ctx.moveTo(z.x - 50, z.y + 8); l3Ctx.lineTo(z.x - 50, z.y - 22);
          l3Ctx.lineTo(z.x + 50, z.y - 22); l3Ctx.lineTo(z.x + 50, z.y + 8);
          l3Ctx.stroke();

          // 3 Detailed Parked Luggage Trolleys
          [-30, 0, 30].forEach((tx) => {
            l3Ctx.fillStyle = "#0284c7";
            l3Ctx.beginPath(); l3Ctx.roundRect(z.x + tx - 11, z.y - 16, 22, 18, 3); l3Ctx.fill();
            l3Ctx.strokeStyle = "#e2e8f0"; l3Ctx.lineWidth = 1.6;
            l3Ctx.strokeRect(z.x + tx - 8, z.y - 13, 16, 10);
            // Push handle bar
            l3Ctx.strokeStyle = "#1e293b"; l3Ctx.lineWidth = 2.2;
            l3Ctx.beginPath(); l3Ctx.moveTo(z.x + tx - 9, z.y + 4); l3Ctx.lineTo(z.x + tx + 9, z.y + 4); l3Ctx.stroke();
            // Caster wheels
            l3Ctx.fillStyle = "#0f172a";
            l3Ctx.beginPath(); l3Ctx.arc(z.x + tx - 7, z.y - 17, 2.2, 0, Math.PI * 2); l3Ctx.fill();
            l3Ctx.beginPath(); l3Ctx.arc(z.x + tx + 7, z.y - 17, 2.2, 0, Math.PI * 2); l3Ctx.fill();
          });

          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.font = "900 10px Inter, sans-serif";
          l3Ctx.textAlign = "center";
          l3Ctx.fillText("🛒 3-4. Trolley Bay", z.x, z.y + 24);
        }

        // 3. FIDS FLIGHT SCREENS (Center Overhead Display Stand)
        {
          const z = L3_ZONES.fids;
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;
          if (isTarget) {
            l3Ctx.fillStyle = "rgba(238, 93, 69, 0.22)";
            l3Ctx.beginPath(); l3Ctx.arc(z.x, z.y, 44 + pulse, 0, Math.PI * 2); l3Ctx.fill();
          }
          l3Ctx.fillStyle = isTarget ? "#fff7ed" : "#eef2ff";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : "#6366f1";
          l3Ctx.lineWidth = isTarget ? 3 : 2;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 52, z.y - 26, 104, 52, 12); l3Ctx.fill(); l3Ctx.stroke();

          // Dark FIDS Monitor with glowing rows
          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 36, z.y - 20, 72, 26, 4); l3Ctx.fill();
          l3Ctx.fillStyle = "#facc15"; l3Ctx.fillRect(z.x - 31, z.y - 15, 24, 3);
          l3Ctx.fillStyle = "#4ade80"; l3Ctx.fillRect(z.x - 2, z.y - 15, 28, 3);
          l3Ctx.fillStyle = "#38bdf8"; l3Ctx.fillRect(z.x - 31, z.y - 8, 56, 3);
          l3Ctx.fillStyle = "#f8fafc"; l3Ctx.fillRect(z.x - 31, z.y - 1, 44, 3);

          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.font = "900 10px Inter, sans-serif";
          l3Ctx.textAlign = "center";
          l3Ctx.fillText("🖥️ 5. FIDS Screens", z.x, z.y + 19);
        }

        // 4. DROP-OFF CURB (Step 1-2)
        {
          const z = L3_ZONES.curb;
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;
          if (isTarget) {
            l3Ctx.fillStyle = "rgba(238, 93, 69, 0.22)";
            l3Ctx.beginPath(); l3Ctx.arc(z.x, z.y, 40 + pulse, 0, Math.PI * 2); l3Ctx.fill();
          }
          l3Ctx.fillStyle = isTarget ? "#fff7ed" : "#ffffff";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : z.color;
          l3Ctx.lineWidth = isTarget ? 3 : 2;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 48, z.y - 20, 96, 40, 10); l3Ctx.fill(); l3Ctx.stroke();
          l3Ctx.font = "800 13px Inter, sans-serif"; l3Ctx.textAlign = "center"; l3Ctx.fillStyle = "#0f172a";
          l3Ctx.fillText("🚕", z.x, z.y - 2);
          l3Ctx.font = "900 9.5px Inter, sans-serif";
          l3Ctx.fillText(z.label, z.x, z.y + 12);
        }

        // 5. DETAILED SECURITY AREA (X-Ray Conveyor, Tunnel, Totes, Metal Detector Arch & Scanning Guard)
        {
          const z = L3_ZONES.security;
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;

          if (isTarget) {
            l3Ctx.fillStyle = "rgba(238, 93, 69, 0.22)";
            l3Ctx.beginPath(); l3Ctx.ellipse(z.x, z.y, 82 + pulse, 50 + pulse * 0.5, 0, 0, Math.PI * 2); l3Ctx.fill();
          }

          l3Ctx.fillStyle = isTarget ? "#fff7ed" : "#fef2f2";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : "#ef4444";
          l3Ctx.lineWidth = isTarget ? 3 : 2;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 78, z.y - 46, 156, 92, 12); l3Ctx.fill(); l3Ctx.stroke();

          // X-Ray Conveyor Belt (Top Lane)
          const beltX = z.x - 68, beltY = z.y - 34, beltW = 136, beltH = 22;
          l3Ctx.fillStyle = "#334155";
          l3Ctx.beginPath(); l3Ctx.roundRect(beltX, beltY, beltW, beltH, 5); l3Ctx.fill();
          // Animated conveyor rollers
          l3Ctx.strokeStyle = "#64748b"; l3Ctx.lineWidth = 1.5;
          const rollOff = (time * 28) % 10;
          for (let rx = beltX + 4 + rollOff; rx < beltX + beltW - 4; rx += 10) {
            l3Ctx.beginPath(); l3Ctx.moveTo(rx, beltY + 2); l3Ctx.lineTo(rx, beltY + beltH - 2); l3Ctx.stroke();
          }
          // Moving Security Tote Trays on belt
          const trayX1 = beltX + 10 + ((time * 24) % 98);
          l3Ctx.fillStyle = "#cbd5e1"; l3Ctx.strokeStyle = "#475569"; l3Ctx.lineWidth = 1.2;
          l3Ctx.beginPath(); l3Ctx.roundRect(trayX1, beltY + 4, 18, 14, 2); l3Ctx.fill(); l3Ctx.stroke();
          l3Ctx.fillStyle = "#0ea5e9";
          l3Ctx.fillRect(trayX1 + 4, beltY + 7, 10, 7);

          // X-Ray Scanner Tunnel Box (Center of Conveyor)
          l3Ctx.fillStyle = "#1e293b";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 22, beltY - 6, 44, beltH + 12, 5); l3Ctx.fill();
          l3Ctx.fillStyle = "#38bdf8";
          l3Ctx.fillRect(z.x - 16, beltY - 2, 32, 6);
          l3Ctx.fillStyle = "#ffffff";
          l3Ctx.font = "900 7.5px Inter, sans-serif"; l3Ctx.textAlign = "center";
          l3Ctx.fillText("X-RAY", z.x, beltY + 14);

          // Walk-through Metal Detector Arch (Lower Left of Security Zone)
          const archX = z.x - 44, archY = z.y + 4;
          l3Ctx.strokeStyle = "#475569"; l3Ctx.lineWidth = 4;
          l3Ctx.strokeRect(archX - 14, archY - 8, 28, 28);
          l3Ctx.fillStyle = "#22c55e";
          l3Ctx.beginPath(); l3Ctx.arc(archX, archY - 8, 3, 0, Math.PI * 2); l3Ctx.fill();

          // Security Guard in Uniform + Cap holding Animated Handheld Scanner Wand
          const gx = z.x + 24, gy = z.y + 12;
          // Guard body (navy uniform)
          l3Ctx.fillStyle = "#1e3a8a";
          l3Ctx.beginPath(); l3Ctx.roundRect(gx - 8, gy - 4, 16, 17, 4); l3Ctx.fill();
          // Gold badge on chest
          l3Ctx.fillStyle = "#facc15";
          l3Ctx.beginPath(); l3Ctx.arc(gx + 3, gy + 1, 2, 0, Math.PI * 2); l3Ctx.fill();
          // Guard head
          l3Ctx.fillStyle = "#f1c27d";
          l3Ctx.beginPath(); l3Ctx.arc(gx, gy - 10, 6, 0, Math.PI * 2); l3Ctx.fill();
          // Peaked security cap
          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.beginPath(); l3Ctx.arc(gx, gy - 12, 6.2, Math.PI, Math.PI * 2); l3Ctx.fill();
          l3Ctx.fillRect(gx - 7, gy - 13, 14, 2.5);
          // Animated handheld scanner wand + cyan scan wave
          const wandAng = Math.sin(time * 5.5) * 0.45;
          l3Ctx.save();
          l3Ctx.translate(gx - 8, gy + 1);
          l3Ctx.rotate(wandAng);
          l3Ctx.strokeStyle = "#0f172a"; l3Ctx.lineWidth = 2.6;
          l3Ctx.beginPath(); l3Ctx.moveTo(0, 0); l3Ctx.lineTo(-14, -4); l3Ctx.stroke();
          l3Ctx.strokeStyle = "rgba(56, 189, 248, 0.85)"; l3Ctx.lineWidth = 1.6;
          l3Ctx.beginPath(); l3Ctx.arc(-16, -5, 5, Math.PI * 0.65, Math.PI * 1.45); l3Ctx.stroke();
          l3Ctx.restore();

          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.font = "900 9.5px Inter, sans-serif";
          l3Ctx.textAlign = "center";
          l3Ctx.fillText("🛂 9-10. Security & Guard Scan", z.x, z.y + 39);
        }

        // 6. DETAILED BOARDING GATE AREA (Arranged Waiting Seats, Scan Machine & Plane Window)
        {
          const z = L3_ZONES.gate;
          const isTarget = z === activeTarget;
          const pulse = isTarget ? (Math.sin(time * 6) * 4 + 4) : 0;

          if (isTarget) {
            l3Ctx.fillStyle = "rgba(14, 165, 233, 0.24)";
            l3Ctx.beginPath(); l3Ctx.ellipse(z.x, z.y, 84 + pulse, 54 + pulse * 0.5, 0, 0, Math.PI * 2); l3Ctx.fill();
          }

          l3Ctx.fillStyle = isTarget ? "#f0f9ff" : "#f8fafc";
          l3Ctx.strokeStyle = isTarget ? "#ee5d45" : "#0ea5e9";
          l3Ctx.lineWidth = isTarget ? 3 : 2;
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 82, z.y - 50, 164, 100, 12); l3Ctx.fill(); l3Ctx.stroke();

          // Window & Airplane Tailfin on Left Wall
          l3Ctx.fillStyle = "#bae6fd";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 76, z.y - 42, 24, 62, 4); l3Ctx.fill();
          l3Ctx.fillStyle = "#0284c7";
          l3Ctx.beginPath();
          l3Ctx.moveTo(z.x - 74, z.y - 8); l3Ctx.lineTo(z.x - 58, z.y - 24);
          l3Ctx.lineTo(z.x - 56, z.y - 8); l3Ctx.closePath(); l3Ctx.fill();
          l3Ctx.fillStyle = "#ffffff";
          l3Ctx.beginPath(); l3Ctx.roundRect(z.x - 75, z.y - 10, 22, 8, 3); l3Ctx.fill();

          // Arranged Rows of Boarding Lounge Seats (2 rows x 4 seats)
          for (let row = 0; row < 2; row++) {
            const syRow = z.y - 38 + row * 24;
            // Bench rail
            l3Ctx.fillStyle = "#64748b";
            l3Ctx.fillRect(z.x - 45, syRow + 11, 74, 3);
            for (let col = 0; col < 4; col++) {
              const sxSeat = z.x - 44 + col * 18;
              // Seat back
              l3Ctx.fillStyle = "#0369a1";
              l3Ctx.beginPath(); l3Ctx.roundRect(sxSeat, syRow, 14, 7, 2); l3Ctx.fill();
              // Seat cushion
              l3Ctx.fillStyle = "#38bdf8";
              l3Ctx.beginPath(); l3Ctx.roundRect(sxSeat, syRow + 6, 14, 7, 2); l3Ctx.fill();
            }
          }

          // Boarding Pass Scan Machine / E-Gate Kiosk (Right side of Gate Area)
          const mx = z.x + 42, my = z.y - 36;
          // Kiosk body
          l3Ctx.fillStyle = "#1e293b";
          l3Ctx.beginPath(); l3Ctx.roundRect(mx, my, 30, 48, 5); l3Ctx.fill();
          // Glowing green barcode scanner screen
          const scanGlow = 0.65 + 0.35 * Math.sin(time * 6);
          l3Ctx.fillStyle = `rgba(34, 197, 94, ${scanGlow})`;
          l3Ctx.beginPath(); l3Ctx.roundRect(mx + 4, my + 6, 22, 16, 3); l3Ctx.fill();
          // Laser scan line
          l3Ctx.strokeStyle = "#ffffff"; l3Ctx.lineWidth = 1.4;
          const laserY = my + 9 + ((time * 16) % 10);
          l3Ctx.beginPath(); l3Ctx.moveTo(mx + 6, laserY); l3Ctx.lineTo(mx + 24, laserY); l3Ctx.stroke();
          // E-gate glass barrier doors
          l3Ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
          l3Ctx.fillRect(mx + 4, my + 28, 22, 14);
          l3Ctx.fillStyle = "#ffffff";
          l3Ctx.font = "900 6.5px Inter, sans-serif"; l3Ctx.textAlign = "center";
          l3Ctx.fillText("SCAN", mx + 15, my + 37);

          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.font = "900 10px Inter, sans-serif";
          l3Ctx.textAlign = "center";
          l3Ctx.fillText(`🛫 ${z.label} · Seats & Scanner`, z.x, z.y + 40);
        }

        // Ambient Crowded Terminal Travelers
        game.l3.travelers.forEach(tr => {
          l3Ctx.fillStyle = "rgba(15,23,42,0.18)";
          l3Ctx.beginPath(); l3Ctx.ellipse(tr.x, tr.y + 10, 10, 4, 0, 0, Math.PI * 2); l3Ctx.fill();
          l3Ctx.fillStyle = tr.color;
          l3Ctx.beginPath(); l3Ctx.arc(tr.x, tr.y, 9, 0, Math.PI * 2); l3Ctx.fill();
          l3Ctx.fillStyle = "#fde68a";
          l3Ctx.beginPath(); l3Ctx.arc(tr.x, tr.y - 8, 5.5, 0, Math.PI * 2); l3Ctx.fill();
        });

        // Directional Pulsing Guide Arrow from Player toward Active Checkpoint!
        const ang = Math.atan2(activeTarget.y - l3.playerY, activeTarget.x - l3.playerX);
        const dist = Math.hypot(activeTarget.x - l3.playerX, activeTarget.y - l3.playerY);
        if (dist > 45) {
          l3Ctx.save();
          l3Ctx.translate(l3.playerX + Math.cos(ang) * 34, l3.playerY + Math.sin(ang) * 34);
          l3Ctx.rotate(ang);
          l3Ctx.fillStyle = "#ee5d45";
          l3Ctx.beginPath();
          l3Ctx.moveTo(12, 0); l3Ctx.lineTo(-6, -8); l3Ctx.lineTo(-2, 0); l3Ctx.lineTo(-6, 8);
          l3Ctx.closePath();
          l3Ctx.fill();
          l3Ctx.restore();
        }

        // ============================================================
        // STYLISH ADULT WOMAN WITH FLOWING OPEN HAIR (DRAG WITH MOUSE)
        // ============================================================
        l3Ctx.save();
        l3Ctx.translate(l3.playerX, l3.playerY);
        const isMoving = l3.isDragging || (performance.now() - (l3.lastMoveTime || 0) < 180);
        const bob = isMoving ? Math.abs(Math.sin(time * 12)) * 2.0 : Math.sin(time * 2.8) * 0.6;
        const swing = isMoving ? Math.sin(time * 12) * 3.8 : 0;
        const hairSway = Math.sin(time * (isMoving ? 8.5 : 2.6)) * (isMoving ? 2.4 : 0.8);

        // Interactive Drag Ring around feet
        l3Ctx.strokeStyle = l3.isDragging ? "rgba(238, 93, 69, 0.85)" : "rgba(14, 165, 233, 0.45)";
        l3Ctx.lineWidth = l3.isDragging ? 2.6 : 1.6;
        l3Ctx.setLineDash([4, 3]);
        l3Ctx.beginPath(); l3Ctx.ellipse(0, 22, 18, 7, 0, 0, Math.PI * 2); l3Ctx.stroke();
        l3Ctx.setLineDash([]);

        // Soft Ground Shadow
        l3Ctx.fillStyle = "rgba(15,23,42,0.24)";
        l3Ctx.beginPath(); l3Ctx.ellipse(0, 23, 14, 5, 0, 0, Math.PI * 2); l3Ctx.fill();

        // Luggage Cart beside her if grabbed (showing her colored suitcase!)
        if (l3.hasCart && l3.step < 9) {
          const suitHex = (game.suitcaseColor && game.suitcaseColor.hex) || "#0284c7";
          l3Ctx.fillStyle = "#94a3b8";
          l3Ctx.beginPath(); l3Ctx.roundRect(15, 8, 24, 10, 3); l3Ctx.fill();
          l3Ctx.fillStyle = suitHex;
          l3Ctx.beginPath(); l3Ctx.roundRect(17, -3, 18, 15, 3); l3Ctx.fill();
          l3Ctx.strokeStyle = "#1e293b"; l3Ctx.lineWidth = 1.6;
          l3Ctx.beginPath(); l3Ctx.moveTo(15, 10); l3Ctx.lineTo(10, -2); l3Ctx.stroke();
          l3Ctx.fillStyle = "#0f172a";
          l3Ctx.beginPath(); l3Ctx.arc(19, 19, 2.2, 0, Math.PI * 2); l3Ctx.fill();
          l3Ctx.beginPath(); l3Ctx.arc(35, 19, 2.2, 0, Math.PI * 2); l3Ctx.fill();
        }

        // Long Flowing Open Hair (Back Layer — glossy chestnut waves cascading past shoulders)
        l3Ctx.fillStyle = "#2d1812";
        l3Ctx.beginPath();
        l3Ctx.moveTo(-7.5, -31 - bob);
        l3Ctx.bezierCurveTo(-13.5, -21 - bob, -14 + hairSway, -8 - bob, -10.5 + hairSway, 1 - bob);
        l3Ctx.quadraticCurveTo(0, 4 - bob, 10.5 + hairSway, 1 - bob);
        l3Ctx.bezierCurveTo(14 + hairSway, -8 - bob, 13.5, -21 - bob, 7.5, -31 - bob);
        l3Ctx.closePath();
        l3Ctx.fill();

        // Warm Bronze Hair Highlights
        l3Ctx.strokeStyle = "#8a4b2a"; l3Ctx.lineWidth = 1.3;
        l3Ctx.beginPath();
        l3Ctx.moveTo(-8.5, -22 - bob); l3Ctx.quadraticCurveTo(-11 + hairSway * 0.6, -12 - bob, -8.5 + hairSway, -3 - bob);
        l3Ctx.moveTo(8.5, -22 - bob); l3Ctx.quadraticCurveTo(11 + hairSway * 0.6, -12 - bob, 8.5 + hairSway, -3 - bob);
        l3Ctx.stroke();

        // Long Adult Legs — Slim Tailored Indigo Trousers & Sleek Heeled Ankle Boots
        l3Ctx.strokeStyle = "#1e293b"; l3Ctx.lineWidth = 4.2; l3Ctx.lineCap = "round";
        l3Ctx.beginPath(); l3Ctx.moveTo(-3.4, 2 - bob); l3Ctx.lineTo(-3.8 - swing * 0.5, 19.5 - bob); l3Ctx.stroke();
        l3Ctx.beginPath(); l3Ctx.moveTo(3.4, 2 - bob); l3Ctx.lineTo(3.8 + swing * 0.5, 19.5 - bob); l3Ctx.stroke();
        // Sleek dark ankle boots
        l3Ctx.fillStyle = "#3b1f1a";
        l3Ctx.beginPath(); l3Ctx.ellipse(-4.2 - swing * 0.5, 21 - bob, 3.6, 1.9, 0, 0, Math.PI * 2); l3Ctx.fill();
        l3Ctx.beginPath(); l3Ctx.ellipse(4.2 + swing * 0.5, 21 - bob, 3.6, 1.9, 0, 0, Math.PI * 2); l3Ctx.fill();

        // Sculpted Adult Torso: Ivory V-Neck Top + Tailored Terracotta Open Blazer
        // Waist / Hips transition
        l3Ctx.fillStyle = "#1e293b";
        l3Ctx.beginPath();
        l3Ctx.moveTo(-5.8, -1 - bob); l3Ctx.lineTo(5.8, -1 - bob);
        l3Ctx.lineTo(6.8, 5 - bob); l3Ctx.lineTo(-6.8, 5 - bob);
        l3Ctx.closePath(); l3Ctx.fill();

        // Fitted Ivory Blouse
        l3Ctx.fillStyle = "#fff7ed";
        l3Ctx.beginPath();
        l3Ctx.moveTo(-6.5, -17 - bob); l3Ctx.lineTo(6.5, -17 - bob);
        l3Ctx.lineTo(5.4, -1 - bob); l3Ctx.lineTo(-5.4, -1 - bob);
        l3Ctx.closePath(); l3Ctx.fill();
        // Subtle V-neckline
        l3Ctx.fillStyle = "#ecc0a1";
        l3Ctx.beginPath();
        l3Ctx.moveTo(-2.6, -17.2 - bob); l3Ctx.lineTo(2.6, -17.2 - bob); l3Ctx.lineTo(0, -12.5 - bob);
        l3Ctx.closePath(); l3Ctx.fill();

        // Tailored Open Blazer (Structured Shoulders & Lapels)
        l3Ctx.fillStyle = "#c24136";
        // Left blazer panel
        l3Ctx.beginPath();
        l3Ctx.moveTo(-8.8, -16.5 - bob); l3Ctx.lineTo(-2.4, -17 - bob);
        l3Ctx.lineTo(-1.8, 0.5 - bob); l3Ctx.lineTo(-7.2, 0.5 - bob);
        l3Ctx.closePath(); l3Ctx.fill();
        // Right blazer panel
        l3Ctx.beginPath();
        l3Ctx.moveTo(8.8, -16.5 - bob); l3Ctx.lineTo(2.4, -17 - bob);
        l3Ctx.lineTo(1.8, 0.5 - bob); l3Ctx.lineTo(7.2, 0.5 - bob);
        l3Ctx.closePath(); l3Ctx.fill();
        // Slim arms in blazer sleeves
        l3Ctx.strokeStyle = "#c24136"; l3Ctx.lineWidth = 3.2; l3Ctx.lineCap = "round";
        l3Ctx.beginPath(); l3Ctx.moveTo(-8, -15 - bob); l3Ctx.lineTo(-10.5, -4 - bob); l3Ctx.stroke();
        l3Ctx.beginPath(); l3Ctx.moveTo(8, -15 - bob); l3Ctx.lineTo(10.2, -4 - bob); l3Ctx.stroke();
        // Gold belt buckle
        l3Ctx.fillStyle = "#f5c451";
        l3Ctx.fillRect(-2.6, -1.2 - bob, 5.2, 2);

        // Colored Cabin Handbag slung on her left forearm
        const bagHex = (game.handbagColor && game.handbagColor.hex) || "#ec4899";
        l3Ctx.strokeStyle = "#1e293b"; l3Ctx.lineWidth = 1.2;
        l3Ctx.beginPath(); l3Ctx.arc(-12, -3.5 - bob, 3, Math.PI, Math.PI * 2); l3Ctx.stroke();
        l3Ctx.fillStyle = bagHex;
        l3Ctx.beginPath(); l3Ctx.roundRect(-16.5, -3.5 - bob, 9, 8, 2); l3Ctx.fill(); l3Ctx.stroke();

        // Slender Neck & Refined Adult Oval Face
        l3Ctx.fillStyle = "#ecc0a1";
        l3Ctx.fillRect(-2.0, -21.5 - bob, 4.0, 5.0);
        l3Ctx.beginPath(); l3Ctx.ellipse(0, -27.5 - bob, 6.2, 7.2, 0, 0, Math.PI * 2); l3Ctx.fill();

        // Subtle Gold Hoop Earrings
        l3Ctx.strokeStyle = "#f5c451"; l3Ctx.lineWidth = 1.2;
        l3Ctx.beginPath(); l3Ctx.arc(-6.2, -25.8 - bob, 1.7, 0, Math.PI * 2); l3Ctx.stroke();
        l3Ctx.beginPath(); l3Ctx.arc(6.2, -25.8 - bob, 1.7, 0, Math.PI * 2); l3Ctx.stroke();

        // Open Hair Crown & Sleek Side-Parted Face-Framing Waves
        l3Ctx.fillStyle = "#2d1812";
        l3Ctx.beginPath(); l3Ctx.ellipse(0, -30.5 - bob, 6.8, 5.6, 0, Math.PI * 0.92, Math.PI * 2.08); l3Ctx.fill();
        // Side-swept adult wave framing forehead
        l3Ctx.beginPath();
        l3Ctx.moveTo(-6.5, -30.5 - bob);
        l3Ctx.quadraticCurveTo(-1.5, -28.5 - bob, 4.5, -33.5 - bob);
        l3Ctx.quadraticCurveTo(-2, -35.5 - bob, -6.5, -30.5 - bob);
        l3Ctx.closePath(); l3Ctx.fill();
        // Long sleek open front locks cascading smoothly along her jaw & collarbone
        l3Ctx.beginPath();
        l3Ctx.moveTo(-6.4, -30 - bob);
        l3Ctx.quadraticCurveTo(-9.2, -22 - bob, -7.2 + hairSway * 0.4, -12 - bob);
        l3Ctx.quadraticCurveTo(-5.5, -20 - bob, -5.4, -27 - bob);
        l3Ctx.closePath(); l3Ctx.fill();
        l3Ctx.beginPath();
        l3Ctx.moveTo(6.4, -30 - bob);
        l3Ctx.quadraticCurveTo(9.2, -22 - bob, 7.2 + hairSway * 0.4, -12 - bob);
        l3Ctx.quadraticCurveTo(5.5, -20 - bob, 5.4, -27 - bob);
        l3Ctx.closePath(); l3Ctx.fill();

        // Refined Adult Facial Features: Arched Brows, Almond Eyes with Liner, Rose Smile
        l3Ctx.strokeStyle = "#2d1812"; l3Ctx.lineWidth = 0.95;
        l3Ctx.beginPath(); l3Ctx.moveTo(-4.3, -29.8 - bob); l3Ctx.quadraticCurveTo(-2.8, -30.6 - bob, -1.4, -29.8 - bob); l3Ctx.stroke();
        l3Ctx.beginPath(); l3Ctx.moveTo(1.4, -29.8 - bob); l3Ctx.quadraticCurveTo(2.8, -30.6 - bob, 4.3, -29.8 - bob); l3Ctx.stroke();
        // Almond eyes + subtle winged liner
        l3Ctx.fillStyle = "#1c1917";
        l3Ctx.beginPath(); l3Ctx.ellipse(-2.7, -27.8 - bob, 1.25, 0.95, 0, 0, Math.PI * 2); l3Ctx.fill();
        l3Ctx.beginPath(); l3Ctx.ellipse(2.7, -27.8 - bob, 1.25, 0.95, 0, 0, Math.PI * 2); l3Ctx.fill();
        l3Ctx.strokeStyle = "#1c1917"; l3Ctx.lineWidth = 0.8;
        l3Ctx.beginPath(); l3Ctx.moveTo(-3.9, -28.0 - bob); l3Ctx.lineTo(-4.6, -28.5 - bob); l3Ctx.stroke();
        l3Ctx.beginPath(); l3Ctx.moveTo(3.9, -28.0 - bob); l3Ctx.lineTo(4.6, -28.5 - bob); l3Ctx.stroke();
        // Subtle warm blush & confident rose lips
        l3Ctx.fillStyle = "rgba(225, 85, 75, 0.25)";
        l3Ctx.beginPath(); l3Ctx.ellipse(-4.0, -25.8 - bob, 1.4, 0.85, 0, 0, Math.PI * 2); l3Ctx.fill();
        l3Ctx.beginPath(); l3Ctx.ellipse(4.0, -25.8 - bob, 1.4, 0.85, 0, 0, Math.PI * 2); l3Ctx.fill();
        l3Ctx.strokeStyle = "#b91c3c"; l3Ctx.lineWidth = 1.2;
        l3Ctx.beginPath(); l3Ctx.arc(0, -24.4 - bob, 1.9, 0.15 * Math.PI, 0.85 * Math.PI); l3Ctx.stroke();

        l3Ctx.restore();
        l3Ctx.restore();
      }

      /* =====================================================================
         10. TRANSITIONS, WIN / LOSE SUMMARY & MAIN LOOP
      ===================================================================== */
      let pendingTransitionAction = null;

      function showTransition(cfg) {
        document.getElementById("trans-eyebrow").textContent = cfg.eyebrow;
        document.getElementById("trans-title").textContent = cfg.title;
        document.getElementById("trans-icon").textContent = cfg.icon;
        document.getElementById("trans-note").textContent = cfg.note;
        document.getElementById("trans-stats").innerHTML = cfg.stats.map(s => `
          <div class="sum-cell"><div class="sum-val">${s.val}</div><div class="sum-lbl">${s.lbl}</div></div>
        `).join("");
        document.getElementById("btn-trans-next").textContent = cfg.btnText;
        pendingTransitionAction = cfg.onNext;
        transModal.classList.add("open");
      }

      function triggerEndGame(won) {
        if (game.ended) return;
        game.ended = true;
        const w = game.initialPackedWeightKg || computeHiddenWeight();
        const accuracy = w <= AIRLINE_LIMIT_KG
          ? (w >= 17.5 ? "🏆 Master Packer!" : "✅ Smart Packer")
          : `⚠️ Over by +${(w - AIRLINE_LIMIT_KG).toFixed(1)} kg`;

        document.getElementById("end-eyebrow").textContent = won ? `Flight ${game.flight.code} · Gate Cleared!` : "Time Expired · Gate Closed";
        document.getElementById("end-title").textContent = won ? "Vacation Takeoff — You Made It!" : "Missed Flight!";
        document.getElementById("end-icon").textContent = won ? "🛫" : "😭";
        document.getElementById("end-desc").textContent = won
          ? `You packed both bags, beat airport traffic, and cleared all 11 Terminal 1 checkpoints to board Flight ${game.flight.code} to ${game.flight.dest}!`
          : `The clock ran out during Level ${game.level}. Review your revealed suitcase weight and jump right back in!`;

        document.getElementById("end-score").textContent = String(Math.round(game.score));
        document.getElementById("end-weight").textContent = `${w.toFixed(1)} / ${AIRLINE_LIMIT_KG.toFixed(1)} kg`;
        document.getElementById("end-accuracy").textContent = accuracy;
        document.getElementById("end-fees").textContent = `$${game.feesPaid} · ${fmtClock(game.timeLeft)}`;

        recordLeaderboard(game.playerName, game.score, won);
        if (won) { SFX.victory(); burstConfetti(95); }
        else { SFX.gameOver(); }

        endModal.classList.add("open");
      }

      let lastTs = performance.now();
      function tick(now) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        updateConfetti(dt);

        if (game.level > 0 && !game.paused && !game.ended && !transModal.classList.contains("open")) {
          game.timeLeft = Math.max(0, game.timeLeft - dt);
          const whole = Math.ceil(game.timeLeft);
          if (whole !== game.lastWholeSec) {
            game.lastWholeSec = whole;
            if (whole > 0 && whole <= 10) SFX.tick();
            updateGlobalHUD();
          }
          if (game.timeLeft <= 0) {
            triggerEndGame(false);
          } else {
            if (game.level === 2) { updateLevel2(dt); renderLevel2(now / 1000); }
            else if (game.level === 3) { updateLevel3(dt); renderLevel3(now / 1000); }
          }
        } else if (game.level === 2) {
          renderLevel2(now / 1000);
        } else if (game.level === 3) {
          renderLevel3(now / 1000);
        }

        requestAnimationFrame(tick);
      }

      /* =====================================================================
         11. INPUT & BUTTON EVENT LISTENERS
      ===================================================================== */
      document.getElementById("btn-play").addEventListener("click", () => { SFX.init(); SFX.click(); startLevel1(); });
      btnL1Finish.addEventListener("click", () => { SFX.init(); finishLevel1(); });
      btnL1Conclude.addEventListener("click", () => { SFX.init(); finishLevel1(); });

      document.getElementById("btn-trans-next").addEventListener("click", () => {
        SFX.click();
        transModal.classList.remove("open");
        if (pendingTransitionAction) { const fn = pendingTransitionAction; pendingTransitionAction = null; fn(); }
      });

      btnPause.addEventListener("click", () => {
        if (game.level === 0 || game.ended) return;
        SFX.click();
        game.paused = !game.paused;
        pauseModal.classList.toggle("open", game.paused);
      });
      document.getElementById("btn-resume").addEventListener("click", () => {
        SFX.click(); game.paused = false; pauseModal.classList.remove("open");
      });
      document.getElementById("btn-pause-restart").addEventListener("click", () => {
        SFX.click(); startLevel1();
      });
      btnRestart.addEventListener("click", () => { SFX.click(); startLevel1(); });

      btnSound.addEventListener("click", () => {
        const m = SFX.toggle();
        btnSound.textContent = m ? "🔇 Muted" : "🔊 Sound";
        btnSound.setAttribute("aria-pressed", String(m));
      });

      document.getElementById("btn-end-again").addEventListener("click", () => { SFX.click(); startLevel1(); });
      function getWebsiteHomeUrl() {
        try {
          const params = new URLSearchParams(window.location.search);
          if (params.get("home")) return params.get("home");
          if (window.GAME_HOME_URL) return window.GAME_HOME_URL;
        } catch (_) {}

        if (window.location.protocol === "http:" || window.location.protocol === "https:") {
          try {
            if (document.referrer) {
              const refUrl = new URL(document.referrer);
              if (refUrl.origin === window.location.origin && refUrl.href !== window.location.href) {
                return refUrl.href;
              }
            }
          } catch (_) {}
          return new URL("../", window.location.href).href;
        }
        return null;
      }

      function exitToMenu() {
        SFX.init();
        SFX.click();
        game.level = 0;
        game.paused = false;
        game.ended = false;
        game.timeLeft = TOTAL_RUSH_SECONDS;
        endModal.classList.remove("open");
        pauseModal.classList.remove("open");
        transModal.classList.remove("open");

        const homeUrl = getWebsiteHomeUrl();
        if (homeUrl) {
          if (window.top === window.self) {
            window.location.href = homeUrl;
            return;
          } else {
            try {
              const topOrigin = window.top.location.origin;
              if (topOrigin === window.location.origin) {
                window.top.location.href = homeUrl;
                return;
              }
            } catch (_) {
              // Cross-origin preview iframe — fall back cleanly to Start Menu
            }
          }
        }

        pickRandomFlight();
        renderLeaderboards();
        updateGlobalHUD();
        startModal.classList.add("open");
      }
      document.getElementById("btn-end-exit").addEventListener("click", exitToMenu);
      document.getElementById("btn-hud-exit").addEventListener("click", exitToMenu);


      // Level 2 Controls
      document.getElementById("btn-l2-left").addEventListener("click", () => setL2Lane(game.l2.lane - 1));
      document.getElementById("btn-l2-right").addEventListener("click", () => setL2Lane(game.l2.lane + 1));
      l2Canvas.addEventListener("pointerdown", (e) => {
        if (game.level !== 2 || game.paused || game.ended) return;
        const rect = l2Canvas.getBoundingClientRect();
        const rx = (e.clientX - rect.left) / rect.width;
        setL2Lane(rx < 0.35 ? 0 : rx > 0.65 ? 2 : 1);
      });

      // Level 3 Terminal Floor — Mouse-Drag-Only Movement
      function getL3PointerCoords(e) {
        const rect = l3Canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * 640,
          y: ((e.clientY - rect.top) / rect.height) * 420
        };
      }

      l3Canvas.addEventListener("pointerdown", (e) => {
        if (game.level !== 3 || game.paused || game.ended) return;
        SFX.init();
        const { x, y } = getL3PointerCoords(e);
        const l3 = game.l3;
        const dist = Math.hypot(x - l3.playerX, y - l3.playerY);
        if (dist <= 54) {
          l3.isDragging = true;
          l3.dragOffsetX = l3.playerX - x;
          l3.dragOffsetY = l3.playerY - y;
          l3.lastMoveTime = performance.now();
          l3Canvas.style.cursor = "grabbing";
          try { l3Canvas.setPointerCapture(e.pointerId); } catch (_) {}
        } else {
          elL3Toast.textContent = "Grab & drag the traveler with your mouse to move her!";
        }
      });

      l3Canvas.addEventListener("pointermove", (e) => {
        if (game.level !== 3 || game.paused || game.ended) return;
        const { x, y } = getL3PointerCoords(e);
        const l3 = game.l3;
        if (l3.isDragging) {
          const prevAt = isPlayerNearZone(getActiveL3TargetZone(), 68);
          l3.playerX = Math.max(36, Math.min(604, x + l3.dragOffsetX));
          l3.playerY = Math.max(58, Math.min(386, y + l3.dragOffsetY));
          l3.lastMoveTime = performance.now();
          const nowAt = isPlayerNearZone(getActiveL3TargetZone(), 68);
          if (!prevAt && nowAt) {
            SFX.click();
            renderL3Station();
          }
        } else {
          const dist = Math.hypot(x - l3.playerX, y - l3.playerY);
          l3Canvas.style.cursor = dist <= 54 ? "grab" : "default";
        }
      });

      function endL3Drag(e) {
        const l3 = game.l3;
        if (!l3.isDragging) return;
        l3.isDragging = false;
        l3Canvas.style.cursor = "grab";
        try { l3Canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      l3Canvas.addEventListener("pointerup", endL3Drag);
      l3Canvas.addEventListener("pointercancel", endL3Drag);

      // Keyboard Controls (Level 2 Lanes Only; Level 3 is Mouse-Drag-Only)
      window.addEventListener("keydown", (e) => {
        if (game.paused || game.ended) return;
        if (game.level === 2) {
          if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); setL2Lane(game.l2.lane - 1); }
          else if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); setL2Lane(game.l2.lane + 1); }
        }
      });

      window.addEventListener("resize", () => {
        resizeCanvases();
        if (confetti.length) { confettiCanvas.width = window.innerWidth; confettiCanvas.height = window.innerHeight; }
              if (game.level === 3) positionL3ActionBox();
      });

      btnBagSuitcase.addEventListener("click", () => { SFX.init(); SFX.click(); setActiveBag("suitcase"); });
      btnBagHandbag.addEventListener("click", () => { SFX.init(); SFX.click(); setActiveBag("handbag"); });
      elL1SuitcaseShell.addEventListener("click", (e) => { if (!e.target.closest(".pack-card")) setActiveBag("suitcase"); });
      elL1HandbagShell.addEventListener("click", (e) => { if (!e.target.closest(".pack-card")) setActiveBag("handbag"); });

      window.addEventListener("load", () => {
        pickRandomFlight();
        pickRandomBagColors();
        try {
          const savedUser = localStorage.getItem(USER_KEY);
          const inp = document.getElementById("player-name-input");
          if (savedUser && inp) { inp.value = savedUser; game.playerName = savedUser; }
        } catch (_) {}
        renderLeaderboards();
        renderLevel1();
        updateGlobalHUD();
        requestAnimationFrame(tick);
      });
    })();
