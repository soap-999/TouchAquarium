const audioSettings = {
        bgmOn: false, sfxOn: true, bgmVolume: 25, sfxVolume: 60,
    ...JSON.parse(localStorage.getItem("TouchAquariumAudio") || "{}")
};
const sounds = {};
["fish", "button", "pearl", "spray", "feed", "coin", "buy"]
    .forEach(n => sounds[n] = new Audio(`assets/sounds/${n}.mp3`));
const bgm = new Audio("assets/sounds/bgm.mp3");
bgm.loop = true;

function playSound(name) {
    if (!audioSettings.sfxOn) return;
    const s = sounds[name].cloneNode();
    s.volume = audioSettings.sfxVolume / 100;
    s.play().catch(() => {});
}

function applyAudio() {
    bgm.volume = audioSettings.bgmVolume / 100;
    if (audioSettings.bgmOn && !document.hidden) bgm.play().catch(() => {});
    else bgm.pause();
    localStorage.setItem("TouchAquariumAudio", JSON.stringify(audioSettings));
}

function bindAudio(id, key, prop, event) {
    const input = document.getElementById(id);
    input[prop] = audioSettings[key];
    input.addEventListener(event, () => {
        audioSettings[key] = prop === "checked" ? input.checked : Number(input.value);
        applyAudio();
    });
}
function bindToggle(id, key) {
    const button = document.getElementById(id);
    const update = () => {
        button.textContent = audioSettings[key] ? "開啟" : "關閉";
        button.classList.toggle("active", audioSettings[key]);
    };
    button.addEventListener("click", () => {
        audioSettings[key] = !audioSettings[key];
        update();
        applyAudio();
    });
    update();
}

bindToggle("bgm-toggle", "bgmOn");
bindToggle("sfx-toggle", "sfxOn");
bindAudio("bgm-volume", "bgmVolume", "value", "input");
bindAudio("sfx-volume", "sfxVolume", "value", "input");

document.addEventListener("click", applyAudio, { once: true });
document.addEventListener("visibilitychange", applyAudio);
document.addEventListener("click", e => {
    if (e.target.closest("button")) playSound("button");
}, true);

const fish = document.querySelector("#fish");

const fishTypes = {
    fish1: {
        speed: 0.125,
        canBlink: false,
        growTime: 300,
        effectChance: [75, 20, 5]
    },

    fish2: {
        speed: 0.18,
        canBlink: false,
        growTime: 350,
        effectChance: [60, 30, 10]
    },

    fish3: {
        speed: 0.1,
        canBlink: true,
        growTime: 500,
        effectChance: [20, 60, 20]
    },

    fish4: {
        speed: 0.22,
        canBlink: true,
        growTime: 500,
        effectChance: [20, 50, 30]
    },

    fish5: {
        speed: 0.3,
        canBlink: true,
        growTime: 600,
        effectChance: [10, 40, 50]
    }
};

const effectRewards = {
    1: { min: 5, max: 10 },
    2: { min: 15, max: 30 },
    3: { min: 40, max: 70 }
};

let currentFish = "fish1";
let fishX = 40;
let fishY = 45;
let targetX = 65;
let targetY = 60;

let foodList = [];
let currentFoodBatch = null;

function chooseTarget() {
    const area = document.getElementById("game-screen");
    const maxX = 100 - fish.offsetWidth / area.clientWidth * 100;
    const maxY = 100 - fish.offsetHeight / area.clientHeight * 100;

    targetX = Math.random() * Math.max(0, maxX);
    targetY = Math.random() * Math.max(0, maxY);
}

function updateFishTransform(facingLeft) {
    const direction = facingLeft ? 1 : -1;
    const scale = isDragging ? 1.2 : 1;

    fish.style.transform =
        `scaleX(${direction}) scale(${scale})`;
}

function swim() {
    if (isPointerDown || isDragging || isMaturePause || isMature) {
        return;
    }

    const settings = fishTypes[currentFish];

    if (!currentFoodBatch && foodList.length > 0) {
        currentFoodBatch = foodList.shift();
    }

    if (currentFoodBatch) {
        const dx = currentFoodBatch.x - fishX;
        const dy = currentFoodBatch.y - fishY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        updateFishTransform(dx < 0);

        if (distance < 1.5) {
            finishEating();
            return;
        }

        const speed = settings.speed * 1.5;

        fishX += (dx / distance) * speed;
        fishY += (dy / distance) * speed;

        fish.style.left = fishX + "%";
        fish.style.top = fishY + "%";

        return;
    }

    const dx = targetX - fishX;
    const dy = targetY - fishY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 1.5) {
        chooseTarget();
        return;
    }

    const speed = settings.speed * (0.85 + Math.random() * 0.3);

    fishX += (dx / distance) * speed;
    fishY += (dy / distance) * speed;

    updateFishTransform(dx < 0);

    fish.style.left = fishX + "%";
    fish.style.top = fishY + "%";
}

let blinkTimer = null;
let blinkTimeout = null;

function scheduleBlink() {
    const settings = fishTypes[currentFish];

    if (!settings.canBlink) {
        return;
    }

    const delay = 2000 + Math.random() * 4000;

    blinkTimer = setTimeout(() => {
        blink();
    }, delay);
}

function blink() {
    const settings = fishTypes[currentFish];
    if (!settings.canBlink) {
        return;
    }
    fish.src = `assets/fish/${currentFish}_closed.png`;
    blinkTimeout = setTimeout(() => {
        fish.src = `assets/fish/${currentFish}.png`;

        scheduleBlink();
    }, 150);
}

function changeFish(fishName) {
    clearTimeout(blinkTimer);
    clearTimeout(blinkTimeout);

    currentFish = fishName;

    fish.src = `assets/fish/${currentFish}.png`;

    scheduleBlink();
}

function recordFishClick() {
    fishRecords[currentFish].clicks++;
    saveGame();
    renderFishBook();
}

function recordFishFeed() {
    fishRecords[currentFish].feeds++;
    saveGame();
    renderFishBook();
}

function showFishHeart() {
    const aquarium = document.getElementById("game-screen");
    const rect = fish.getBoundingClientRect();
    const area = aquarium.getBoundingClientRect();

    const heart = document.createElement("div");
    heart.className = "fish-heart";
    heart.textContent = "♥";

    const randomX = Math.random() * 30 - 15;

    heart.style.left =
        (rect.left - area.left + rect.width / 2 + randomX) + "px";

    heart.style.top =
        (rect.top - area.top) + "px";

    const redColors = [
        "#ffb6c1",
        "#ff8fa3",
        "#ff6680",
        "#f04462",
        "#d9254b",
        "#b8173b"
    ];

    heart.style.color =
        redColors[Math.floor(Math.random() * redColors.length)];

    const duration = 1000 + Math.random() * 400;
    heart.style.animationDuration = duration + "ms";

    aquarium.appendChild(heart);

    setTimeout(() => heart.remove(), duration);
}

function openFishBook() {
    shopWindow.classList.remove("active");
    document.getElementById("menu-content").classList.remove("active");

    document.getElementById("fish-book").classList.add("active");
    selectedBookFish = null;
    renderFishBook();
}

function closeFishBook() {
    document.getElementById("fish-book").classList.remove("active");
}

document.getElementById("close-fish-book")
    .addEventListener("click", closeFishBook);

function checkFishComplete(name) {
    const record = fishRecords[name];
    const data = fishBookData[name];
    return record.clicks >= data.clicks[2].count &&
           record.feeds >= data.feeds[2].count;
}

function checkFishBookComplete() {
    const fishes = Object.keys(ownedFish).filter(name => ownedFish[name]);
    return fishes.length > 0 && fishes.every(checkFishComplete);
}

function renderOwnedFishStamps() {
    const container = document.getElementById("book-owned-stamps");

    container.innerHTML = "";

    Object.keys(ownedFish).forEach(name => {
        if (!ownedFish[name] || !checkFishComplete(name)) {
            return;
        }

        const stamp = document.createElement("img");

        stamp.src = `assets/seals/${name}.png`;
        stamp.alt = `${fishBookData[name].name}完成印章`;

        container.appendChild(stamp);
    });
}

function renderFishBook() {
    const choices = document.getElementById("fish-book-choices");
    const cover = document.getElementById("fish-book-cover");
    const info = document.getElementById("fish-book-info");

    choices.innerHTML = "";

    Object.keys(ownedFish).forEach(name => {
        const isOwned = ownedFish[name];

        const button = document.createElement("button");
        button.className = "fish-book-choice";

        if (!isOwned) {
            button.classList.add("locked");
        }

        if (selectedBookFish === name) {
            button.classList.add("active");
        }

        const img = document.createElement("img");
        img.src = `assets/fish/${name}.png`;
        img.alt = "";

        const label = document.createElement("span");

        label.textContent = isOwned
            ? fishBookData[name].name
            : "？？？";

        button.append(img, label);

        if (isOwned) {
            button.addEventListener("click", () => {
                selectedBookFish = name;
                renderFishBook();
            });
        }

        choices.appendChild(button);
    });

    document.getElementById("book-all-stamp")
        .classList.toggle("active", checkFishBookComplete());

    renderOwnedFishStamps();

    if (!selectedBookFish || !ownedFish[selectedBookFish]) {
        selectedBookFish = null;
        cover.style.display = "flex";
        info.classList.remove("active");
        return;
    }

    cover.style.display = "none";
    info.classList.add("active");

    const name = selectedBookFish;
    const data = fishBookData[name];
    const record = fishRecords[name];

    const fishName = document.getElementById("book-fish-name");

    document.getElementById("book-fish-image").src =
        `assets/fish/${name}.png`;

    let stamp = document.getElementById("book-fish-stamp");

    if (!stamp) {
        stamp = document.createElement("img");
        stamp.id = "book-fish-stamp";
        stamp.alt = "完成印章";
        fishName.after(stamp);
    }

    stamp.src = `assets/seals/${name}.png`;
    stamp.classList.toggle("active", checkFishComplete(name));

    document.getElementById("book-fish-name").textContent =
        data.name;

    document.getElementById("book-click-count").textContent =
        record.clicks;

    document.getElementById("book-feed-count").textContent =
        record.feeds;

    document.getElementById("book-basic-description").textContent =
        data.description;

    function renderUnlocks(elementId, items, currentCount) {
        const container = document.getElementById(elementId);
        container.innerHTML = "";

        items.forEach(item => {
            const unlocked = currentCount >= item.count;
            const div = document.createElement("div");

            div.className = "book-unlock" +
                (unlocked ? "" : " locked");

            div.textContent = unlocked
                ? "✓ " + item.text
                : `${item.count} 次解鎖`;

            container.appendChild(div);
        });
    }

    renderUnlocks(
        "book-click-unlocks",
        data.clicks,
        record.clicks
    );

    renderUnlocks(
        "book-feed-unlocks",
        data.feeds,
        record.feeds
    );
}

scheduleBlink();

setInterval(swim, 30);

let isDragging = false;
let isPointerDown = false;
let pointerStartX = 0;
let pointerStartY = 0;
let dragOffsetX = 0;
let dragOffsetY = 0;
const DRAG_THRESHOLD = 8;

fish.addEventListener("pointerdown", event => {
    if (isMaturePause) return;

    isPointerDown = true;
    isDragging = false;

    pointerStartX = event.clientX;
    pointerStartY = event.clientY;

    const rect = fish.getBoundingClientRect();
    dragOffsetX = event.clientX - rect.left;
    dragOffsetY = event.clientY - rect.top;

    fish.setPointerCapture(event.pointerId);
});

fish.addEventListener("pointermove", event => {
    if (!isPointerDown) return;

    const dx = event.clientX - pointerStartX;
    const dy = event.clientY - pointerStartY;

    if (!isDragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        isDragging = true;
        fish.classList.add("dragging");
        updateFishTransform(targetX < fishX);
    }

    if (!isDragging) return;

    const rect = gameScreen.getBoundingClientRect();

    let x = event.clientX - rect.left - dragOffsetX;
    let y = event.clientY - rect.top - dragOffsetY;

    x = Math.max(0, Math.min(x, rect.width - fish.offsetWidth));
    y = Math.max(0, Math.min(y, rect.height - fish.offsetHeight));

    fishX = x / rect.width * 100;
    fishY = y / rect.height * 100;

    targetX = fishX;
    targetY = fishY;

    fish.style.left = fishX + "%";
    fish.style.top = fishY + "%";
});

let popAnimation = null;

function popFish() {
    popAnimation?.cancel();
    const base = parseFloat(getComputedStyle(fish).scale) || 1;

    popAnimation = fish.animate(
        [
            { scale: base },
            { scale: base * 1.35 },  // 放大
            { scale: base * 0.85 },  // 縮小
            { scale: base }          // 回原狀
        ],
        { duration: 400, easing: "ease-out" }
    );
}

function stopDragging(event) {
    if (!isPointerDown) return;

    const wasDragging = isDragging;

    isPointerDown = false;
    isDragging = false;

    fish.classList.remove("dragging");
    updateFishTransform(targetX < fishX);

    if (wasDragging) {
        chooseTarget();
    } else {
        recordFishClick();
        showFishHeart();
        popFish();
        navigator.vibrate?.(40);
        playSound("fish");
    }
}

fish.addEventListener("pointerup", stopDragging);

fish.addEventListener("pointercancel", () => {
    isPointerDown = false;
    isDragging = false;
    fish.classList.remove("dragging");
    updateFishTransform(targetX < fishX);
});

let fishGrowth = 0;
let fishCoins = location.search.includes("demo") ? 1000 : 50;

let fishSize = 128;
let isMature = false;
let isMaturePause = false;
const minFishSize = 128;
const maxFishSize = 200;

function growFish() {
    if (isMature) return;

    const settings = fishTypes[currentFish];

    fishGrowth += 100 / settings.growTime;

    if (fishGrowth >= 100) {
        fishGrowth = 100;
        fishSize = maxFishSize;
        fish.style.width = fishSize + "px";
        fish.style.height = fishSize + "px";
        matureFish();
        return;
    }

    fishSize = minFishSize +
        (maxFishSize - minFishSize) * (fishGrowth / 100);

    fish.style.width = fishSize + "px";
    fish.style.height = fishSize + "px";
}

function getRandomEffect() {
    const chances = fishTypes[currentFish].effectChance;
    const random = Math.random() * 100;
    if (random < chances[0]) {
        return 1;
    }
    if (random < chances[0] + chances[1]) {
        return 2;
    }
    return 3;
}

function createEffect() {
    const effectLevel = getRandomEffect();

    const effect = document.createElement("img");

    effect.src = `assets/effects/effect${effectLevel}.png`;
    effect.className = "effect";

    const aquarium = document.querySelector("#game-screen");
    const fishRect = fish.getBoundingClientRect();
    const aquariumRect = aquarium.getBoundingClientRect();
    const startX = fishRect.left - aquariumRect.left;
    const startY = fishRect.top - aquariumRect.top;
    effect.style.left = startX + "px";
    effect.style.top = startY + "px";

    const fallDistance = Math.max(
        0,
        aquarium.clientHeight - startY - 48 - 10
    );

    effect.style.setProperty(
        "--fall-distance",
        fallDistance + "px"
    );

    effect.addEventListener("click", () => {
        const reward = effectRewards[effectLevel];

        const coins = Math.floor(
            Math.random() * (reward.max - reward.min + 1)
        ) + reward.min;

        fishCoins += coins;
        playSound("coin");
        updateCoins();

        effect.remove();
    });

    aquarium.querySelector("#effect-layer").appendChild(effect);

    setTimeout(() => {
        effect.style.animation = "none";
    }, 100000);
}

function matureFish() {
    if (isMature) return;

    isMature = true;
    isMaturePause = true;
    fishGrowth = 100;

    setTimeout(() => {
        createEffect();

        fishSize = minFishSize;

        fish.style.width = fishSize + "px";
        fish.style.height = fishSize + "px";

        setTimeout(() => {
            fishGrowth = 0;
            isMature = false;
            isMaturePause = false;

        }, 500);

    }, 1500);
}

const coinImage = document.querySelector("#coin-animation");

let coinFrame = 1;

setInterval(() => {
    coinImage.src = `assets/coin/coin${coinFrame}.png`;

    coinFrame++;

    if (coinFrame > 6) {
        coinFrame = 1;
    }
}, 750);

function updateCoins() {
    document.querySelector("#coin-count").textContent = fishCoins;
}

setInterval(growFish, 100);

// 飼料
const feedSettings = {
  normal: {
    growth: 10,
    count: 10
  },
  premium: {
    growth: 20,
    count: 5
  },
  special: {
    growth: 50,
    count: 3
  }
};

let selectedFeed = null;

document.querySelectorAll("#bottom-menu button").forEach(button => {
    button.addEventListener("click", () => {

        const tab = button.dataset.tab;

        if (tab !== "pearl") {
            pearlMode = false;
            document.getElementById("pearl-button")
                .classList.remove("active");
        }
        
        if (tab === "spray") {

            if (!ownedItems.spray) return;

            sprayMode = !sprayMode;

            button.classList.toggle("active", sprayMode);

            document.getElementById("menu-content")
                .classList.remove("active");

            return;
        }

        sprayMode = false;

        document.getElementById("spray-button")
            .classList.remove("active");

        if (tab === "fish") {
            openFishBook();
            return;
        }

        if (tab === "pearl") {
            document.getElementById("menu-content")
                .classList.remove("active");
            return;
        }

        const content = document.getElementById("menu-content");

        if (
            content.classList.contains("active") &&
            content.dataset.currentTab === tab
        ) {
            content.classList.remove("active");
            return;
        }

        content.classList.add("active");
        content.dataset.currentTab = tab;

        document.querySelectorAll(".menu-panel").forEach(panel => {
            panel.classList.remove("active");
        });

        document.getElementById(tab + "-panel")
            .classList.add("active");
    });
});

document.querySelectorAll(".feed-choice").forEach(button => {
    button.addEventListener("click", () => {

        const feedName = button.dataset.feed;
        if (selectedFeed === feedName) {
            selectedFeed = null;
            button.classList.remove("selected");
            return;
        }

        selectedFeed = feedName;

        document.querySelectorAll(".feed-choice").forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");
    });
});

function updateFeedCount() {
  document.getElementById("normal-count").textContent =
    feedSettings.normal.count;

  document.getElementById("premium-count").textContent =
    feedSettings.premium.count;

  document.getElementById("special-count").textContent =
    feedSettings.special.count;
}

function finishEating() {
    if (!currentFoodBatch) return;

    currentFoodBatch.dots.forEach(dot => {
        dot.remove();
    });

    const growth = currentFoodBatch.growth;

    currentFoodBatch = null;

    feedFish(growth);

    chooseTarget();
}

function feedFish(amount) {
    if (isMature) return;

    recordFishFeed();

    fishGrowth = Math.min(100, fishGrowth + amount);

    fishSize = minFishSize +
        (maxFishSize - minFishSize) * fishGrowth / 100;

    fish.style.width = fishSize + "px";
    fish.style.height = fishSize + "px";

    if (fishGrowth >= 100) {
        matureFish();
    }
}

const gameScreen = document.getElementById("game-screen");

const feedColors = {
    normal: [
        "#f4d36b",
        "#ffd966",
        "#ffbd59",
        "#ffe699",
        "#eebc45"
    ],

    premium: [
        "#64c8ff",
        "#45a9e8",
        "#80deea",
        "#4dd0e1",
        "#9be7ff"
    ],

    special: [
        "#ff8fcf",
        "#d9a0ff",
        "#c084fc",
        "#f0a6ff",
        "#ffb6d9"
    ]
};

function getRandomFeedColor(feedType) {
    const colors = feedColors[feedType] || feedColors.normal;

    return colors[
        Math.floor(Math.random() * colors.length)
    ];
}

gameScreen.addEventListener("click", event => {

    if (event.target.closest(
        "#bottom-menu, #menu-content, #shop-window, #purchase-popup, #fish-book, #top-bar"
    )) return;
    if (event.target.closest("#fish")) return;
    if (selectedFeed === null) return;
    if (isDragging || isPointerDown) return;
    if (isMature || isMaturePause) return;

    const feed = feedSettings[selectedFeed];

    if (feed.count <= 0) return;

    feed.count--;
    playSound("feed");
    updateFeedCount();

    const rect = gameScreen.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const sandTop = rect.height * 0.82;

    const amount = Math.floor(Math.random() * 5) + 3;

    const dots = [];

    let totalX = 0;
    let totalY = 0;

    for (let i = 0; i < amount; i++) {

        const dot = document.createElement("div");

        dot.className = "feed-dot";
        dot.textContent = "•";

        dot.style.setProperty(
            "--feed-color",
            getRandomFeedColor(selectedFeed)
        );

        const dotX = Math.max(
            0,
            Math.min(rect.width, x + Math.random() * 40 - 20)
        );

        const dotY = Math.max(
            0,
            Math.min(sandTop, y + Math.random() * 20 - 10)
        );

        dot.style.left = dotX + "px";
        dot.style.top = dotY + "px";

        const fallDistance = Math.max(0, sandTop - dotY);

        dot.style.setProperty(
            "--fall-distance",
            fallDistance + "px"
        );

        gameScreen.appendChild(dot);

        dots.push(dot);

        totalX += dotX;
        totalY += dotY + fallDistance;
    }

    const averageX = totalX / amount;
    const averageY = totalY / amount;
    const targetPixelX = averageX - fish.offsetWidth / 2;
    const targetPixelY = averageY - fish.offsetHeight / 2;

    foodList.push({
        x: targetPixelX / rect.width * 100,
        y: targetPixelY / rect.height * 100,
        growth: feed.growth,
        dots: dots
    });
});

updateFeedCount();

// 商店

const shopProducts = [

    { id: "fish1", name: "霓虹雀鯛", category: "fish", price: 0, image: "assets/fish/fish1.png" },
    { id: "fish2", name: "小丑魚", category: "fish", price: 50, image: "assets/fish/fish2.png" },
    { id: "fish3", name: "石頭魚", category: "fish", price: 80, image: "assets/fish/fish3.png" },
    { id: "fish4", name: "海草魚", category: "fish", price: 120, image: "assets/fish/fish4.png" },
    { id: "fish5", name: "爆米花魚", category: "fish", price: 200, image: "assets/fish/fish5.png" },

    { id: "seaweed", name: "海草", category: "decor", price: 30, image: "assets/items/seaweed.png" },
    { id: "stone", name: "石頭", category: "decor", price: 80, image: "assets/items/rock.png" },

    { id: "normal", name: "普通飼料 ×10", category: "feed", price: 10, image: "assets/items/fishfeed.png" },
    { id: "premium", name: "高級飼料 ×5", category: "feed", price: 18, image: "assets/items/fishfeed.png" },
    { id: "special", name: "特級飼料 ×3", category: "feed", price: 30, image: "assets/items/fishfeed.png" },

    { id: "spray", name: "噴漆", category: "items", price: 100, image: "assets/items/item1.png" },
    { id: "pearl", name: "珍珠", category: "items", price: 150, image: "assets/items/item2.png" }
];

let ownedFish = {
    fish1: true,
    fish2: false,
    fish3: false,
    fish4: false,
    fish5: false
};

let fishRecords = {
    fish1: { clicks: 0, feeds: 0 },
    fish2: { clicks: 0, feeds: 0 },
    fish3: { clicks: 0, feeds: 0 },
    fish4: { clicks: 0, feeds: 0 },
    fish5: { clicks: 0, feeds: 0 }
};

const fishBookData = {
    fish1: {
        name: "霓虹雀鯛",
        description: "活潑鮮艷的小魚，你的第一位室友，喜歡在魚缸裡到處巡邏。",
        clicks: [
            { count: 20, text: "霓虹雀鯛發現了你的手指，決定先觀察一下。"},
            { count: 50, text: "霓虹雀鯛發現你的手指不是食物，但還是湊過來看。" },
            { count: 100, text: "霓虹雀鯛認定你是自己人了，看到你就游得特別嗨。" }
        ],
        feeds: [
            { count: 5, text: "霓虹雀鯛不挑食，看到什麼都想先咬一口。" },
            { count: 15, text: "牠記住了飼料掉下來的方向，常常抬頭仰望。" },
            { count: 30, text: "霓虹雀鯛已經認定這個魚缸是自己的地盤了。" }
        ]
    },
    fish2: {
        name: "小丑魚",
        description: "生活在淺海的小魚，因為出演電影而十分知名。",
        clicks: [
            { count: 20, text: "小丑魚身上有一層黏液，幫助牠和海葵一起生活。" },
            { count: 50, text: "小丑魚群裡，體型最大的那一條是雌魚。" },
            { count: 100, text: "小丑魚和霓虹雀鯛一樣，都是雀鯛科的成員！" }
        ],
        feeds: [
            { count: 5, text: "小丑魚吃飽後心滿意足，開始想念軟綿綿的海葵。" },
            { count: 15, text: "在海裡，小丑魚很少離開自己的海葵太遠。" },
            { count: 30, text: "小丑魚把這裡當成新家了，只差一株海葵。" }
        ]
    },
    fish3: {
        name: "石頭魚",
        description: "緩慢的小魚，比一般鵝卵石大。據說他曾經被看成壓到的鋁罐。",
        clicks: [
            { count: 20, text: "石頭魚很堅硬，就像鵝卵石一樣。" },
            { count: 50, text: "石頭魚游得很慢，不是因為身體限制，只是因為他想。" },
            { count: 100, text: "石頭魚摸起來非常滑，會從人的手裡滑走。" }
        ],
        feeds: [
            { count: 5, text: "石頭魚擅長用身體擠開沙子，並把自己埋進去。" },
            { count: 15, text: "據說石頭魚睡覺時身體會上浮到水面，原因不明 。" },
            { count: 30, text: "有時會在溪流上的大石上看到石頭魚，他在曬完太陽後會自己回到水下，並沒有擱淺。" }
        ]
    },
    fish4: {
        name: "海草魚",
        description: "擬態成海草的小魚，嘗試與真正的海草混在一起。",
        clicks: [
            { count: 20, text: "海草魚喜歡一直待在固定的區域內，剛到新環境會有點慌張。" },
            { count: 50, text: "海草魚習慣了待在這裡，現在他很喜歡自己的家。" },
            { count: 100, text: "海草魚很害怕爆米花的形狀，這件事好像和另一條魚有一些關係......" }
        ],
        feeds: [
            { count: 5, text: "海草魚以前習慣待在沙子上，等食物靠近，再吃掉食物。" },
            { count: 15, text: "有時候水流加大，海草魚就會被捲到別的地方。" },
            { count: 30, text: "海草魚總是記不得路、回不了家，只能再次適應新的地方。" }
        ]
    },
    fish5: {
        name: "爆米花魚",
        description: "一條迅捷的小魚，生長週期慢，有些人會把他看成花朵。",
        clicks: [
            { count: 20, text: "作為一條游得很快的小魚，他還不習慣被人戳戳。" },
            { count: 50, text: "魚如其名，爆米花魚身上有爆米花味。" },
            { count: 100, text: "有時候爆米花魚會覺得自己是花魚。" }
        ],
        feeds: [
            { count: 5, text: "爆米花魚最喜歡的東西就是飼料了，他總是第一個搶到飼料。" },
            { count: 15, text: "他認為普通的飼料比高級飼料好，畢竟量大管飽。" },
            { count: 30, text: "也許飼料也不是真的那麼好，爆米花魚有時候會想吃海草...... " }
        ]
    }
};

Object.values(fishBookData).forEach(data => {
    data.clicks.forEach((unlock, i) => unlock.count = [20, 50, 100][i]);
});

let selectedBookFish = null;

let ownedDecor = {
    seaweed: 0,
    stone: false
};

const MAX_SEAWEED = 5;

let decorVisibility = {
    stone: true,
    seaweed1: true,
    seaweed2: true,
    seaweed3: true,
    seaweed4: true,
    seaweed5: true
};

let currentFilter = "none";

let isNightMode = false;

let seaweedTimers = {};

let ownedItems = {
    spray: false,
    pearl: false
};

const shopWindow = document.getElementById("shop-window");

document.getElementById("shop-button").addEventListener("click", () => {
    shopWindow.classList.add("active");
});

document.getElementById("close-shop").addEventListener("click", () => {
    shopWindow.classList.remove("active");
});

document.querySelectorAll("[data-shop-tab]").forEach(button => {

    button.addEventListener("click", () => {

        const category = button.dataset.shopTab;

        document.querySelectorAll(".shop-panel").forEach(panel => {
            panel.classList.remove("active");
        });

        document.getElementById("shop-" + category).classList.add("active");
    });

});

document.querySelectorAll(".shop-panel").forEach(panel => {
    panel.classList.remove("active");
});

document.getElementById("shop-fish").classList.add("active");

function renderShop() {
    const categories = ["fish", "decor", "feed", "items"];

    categories.forEach(category => {
        const panel = document.getElementById(`shop-${category}`);
        panel.innerHTML = "";

        shopProducts
            .filter(product => product.category === category)
            .forEach(product => {
                const isOwned =
                    product.category === "fish"
                        ? ownedFish[product.id]
                        : product.category === "decor" && product.id === "seaweed"
                            ? ownedDecor.seaweed > 0
                            : product.category === "decor"
                                ? ownedDecor[product.id]
                                : product.category === "items"
                                    ? ownedItems[product.id]
                                    : false;

                const card = document.createElement("div");
                card.className = "shop-product";

                const img = document.createElement("img");
                img.src = product.image;
                img.alt = product.name;

                if (
                    !isOwned &&
                    ["fish", "decor", "items"].includes(product.category)
                ) {
                    img.classList.add("locked-silhouette");
                }

                const name = document.createElement("p");
                name.textContent =
                    product.category === "fish" && !isOwned
                        ? "？？？"
                        : product.name;

                const price = document.createElement("p");
                price.textContent = `${product.price} 金幣`;

                const button = document.createElement("button");

                if (product.category === "fish" && isOwned) {
                    if (currentFish === product.id) {
                        button.textContent = "使用中";
                        button.disabled = true;
                    } else {
                        button.textContent = "使用這條魚";

                        button.addEventListener("click", () => {
                            changeFish(product.id);
                            saveGame();
                            renderShop();
                        });
                    }
                } else if (product.id === "seaweed") {
                    button.textContent =
                        ownedDecor.seaweed >= MAX_SEAWEED
                            ? "已達購買上限"
                            : `購買（${ownedDecor.seaweed}/5）`;

                    button.disabled = ownedDecor.seaweed >= MAX_SEAWEED;

                    button.addEventListener("click", () => {
                        buyProduct(product);
                    });
                } else if (isOwned) {
                    button.textContent = "已購買";
                    button.disabled = true;
                } else {
                    button.textContent = "購買";

                    button.addEventListener("click", () => {
                        buyProduct(product);
                    });
                }

                card.append(img, name, price, button);
                panel.appendChild(card);
            });
    });
}


function showPurchasePopup(product) {
  const popup = document.getElementById("purchase-popup");
  const title = document.getElementById("purchase-title");
  const image = document.getElementById("purchase-image");
  const description = document.getElementById("purchase-description");

  title.textContent = "購買成功！";
  image.src = product.image;
  image.alt = product.name;

  if (product.category === "fish") {
    description.textContent =
      `「${product.name}」加入魚缸了！快來看看新夥伴吧！`;

  } else if (product.id === "seaweed") {
    description.textContent =
      `海草增加了！目前擁有 ${ownedDecor.seaweed}/5 株，魚缸變得更豐富了！`;

  } else if (product.id === "stone") {
    description.textContent =
      "石頭已解鎖！可以用來裝飾魚缸了！";

  } else if (product.category === "feed") {
    description.textContent =
      `${product.name}補充完成！記得餵飽魚兒！`;

  } else if (product.id === "spray") {
    description.textContent =
      "噴漆已解鎖！可以為魚缸添上色了！";

  } else if (product.id === "pearl") {
    description.textContent =
      "珍珠已解鎖！獲得了一件耀眼的物品！";
  }

  popup.classList.add("active");
}

document.getElementById("purchase-confirm").addEventListener("click", () => {
  document.getElementById("purchase-popup").classList.remove("active");
});

function applyAquariumFilter() {
    const filters = {
        none: "none",
        ocean: "saturate(1.2) hue-rotate(8deg)",
        pink: "saturate(1.15) hue-rotate(300deg)",
        purple: "saturate(1) hue-rotate(275deg) brightness(0.9)",
        green: "saturate(0.75) hue-rotate(35deg)"
    };

    const filter = filters[currentFilter] || "none";

    const elements = [
        document.getElementById("background"),
        document.getElementById("glass"),
        document.getElementById("decor-layer"),
        document.getElementById("fish"),
        document.getElementById("effect-layer")
    ];

    elements.forEach(element => {
        if (element) {
            element.style.filter = filter;
        }
    });
}

function renderAquariumDecor() {

    const layer = document.getElementById("decor-layer");

    Object.values(seaweedTimers).forEach(timer => {
        clearTimeout(timer);
    });

    seaweedTimers = {};
    layer.innerHTML = "";

    for (let i = 1; i <= ownedDecor.seaweed; i++) {

        if (!decorVisibility[`seaweed${i}`]) continue;

        const frameCount = i >= 3 ? 3 : 2;

        const decor = document.createElement("img");
        decor.className = "decor-image aquarium-filter";
        decor.alt = "";

        let frame = 1;
        let direction = 1;

        decor.src =
            `assets/decorations/seaweed${i}_${frame}.png`;

        layer.appendChild(decor);

        function animateSeaweed() {

            const delay = 300 + Math.random() * 500;

            seaweedTimers[i] = setTimeout(() => {

                frame += direction;

                if (frame >= frameCount) {
                    direction = -1;
                } else if (frame <= 1) {
                    direction = 1;
                }

                decor.src =
                    `assets/decorations/seaweed${i}_${frame}.png`;

                animateSeaweed();

            }, delay);
        }

        animateSeaweed();
    }

    if (ownedDecor.stone && decorVisibility.stone) {

        const stone = document.createElement("img");

        stone.src = "assets/decorations/rock.png";
        stone.className = "decor-image aquarium-filter";
        stone.alt = "";

        layer.appendChild(stone);
    }

    applyAquariumFilter();
}


function buyProduct(product) {

    if (
        product.id === "seaweed" &&
        ownedDecor.seaweed >= MAX_SEAWEED
    ) {
        alert("海草已達購買上限！");
        return;
    }

    if (
        product.category === "fish" &&
        ownedFish[product.id]
    ) return;

    if (
        product.id === "stone" &&
        ownedDecor.stone
    ) return;

    if (
        product.category === "items" &&
        ownedItems[product.id]
    ) return;

    if (fishCoins < product.price) {
        alert("金幣不足！");
        return;
    }

    fishCoins -= product.price;
    updateCoins();

    if (product.category === "fish") {
        ownedFish[product.id] = true;
    }

    if (product.category === "decor") {

        if (product.id === "seaweed") {
            ownedDecor.seaweed++;

            decorVisibility[
                `seaweed${ownedDecor.seaweed}`
            ] = true;

        } else {
            ownedDecor[product.id] = true;
            decorVisibility[product.id] = true;
        }

        renderAquariumDecor();
        renderDecorMenu();
    }

    if (product.category === "items") {
        ownedItems[product.id] = true;
    }

    if (product.category === "feed") {

        if (product.id === "normal") {
            feedSettings.normal.count += 10;
        }

        if (product.id === "premium") {
            feedSettings.premium.count += 5;
        }

        if (product.id === "special") {
            feedSettings.special.count += 3;
        }

        updateFeedCount();
    }

    renderShop();
    updateOwnedItems();
    updateUnlockedOptions();
    renderFishBook();
    saveGame();
    playSound("buy");
    showPurchasePopup(product);
}

function updateOwnedItems() {

    document.getElementById("spray-button").style.display =
        ownedItems.spray ? "flex" : "none";

    document.getElementById("pearl-button").style.display =
        ownedItems.pearl ? "flex" : "none";

    const sprayPanel = document.getElementById("spray-panel");
    const pearlPanel = document.getElementById("pearl-panel");

    sprayPanel.innerHTML = "";
    pearlPanel.innerHTML = "";
}

function updateUnlockedOptions() {

    const fishPanel = document.getElementById("fish-panel");

    fishPanel.innerHTML = "";

    Object.keys(ownedFish).forEach(fishName => {

        if (!ownedFish[fishName]) return;

        const button = document.createElement("button");

        button.textContent = fishBookData[fishName].name;

        button.addEventListener("click", () => {
            changeFish(fishName);
            saveGame();
        });

        fishPanel.appendChild(button);
    });

    renderDecorMenu();
}

function saveGame() {

    const gameData = {
        fishCoins,
        currentFish,
        feedSettings,
        ownedFish,
        ownedDecor,
        ownedItems,
        fishRecords,

        decorVisibility,
        currentFilter,
        isNightMode
    };

    localStorage.setItem(
        "TouchAquariumSave",
        JSON.stringify(gameData)
    );
}

function loadGame() {

    const savedData = localStorage.getItem("TouchAquariumSave");

    if (!savedData) return;

    const data = JSON.parse(savedData);

    fishCoins = data.fishCoins ?? fishCoins;

    if (data.feedSettings) {
        Object.keys(feedSettings).forEach(key => {
            feedSettings[key].count =
                data.feedSettings[key]?.count ?? feedSettings[key].count;
        });
    }

    if (data.ownedFish) {
        Object.assign(ownedFish, data.ownedFish);
    }

    if (data.currentFish && ownedFish[data.currentFish]) {
        currentFish = data.currentFish;
    }

    if (data.ownedDecor) {
        Object.assign(ownedDecor, data.ownedDecor);
    }

    if (data.ownedItems) {
        Object.assign(ownedItems, data.ownedItems);
    }

    if (data.decorVisibility) {
        Object.assign(decorVisibility, data.decorVisibility);
    }

    currentFilter = data.currentFilter ?? "none";

    isNightMode = data.isNightMode ?? false;

    if (data.fishRecords) {
        Object.keys(fishRecords).forEach(name => {
            fishRecords[name].clicks =
                data.fishRecords[name]?.clicks ?? 0;

            fishRecords[name].feeds =
                data.fishRecords[name]?.feeds ?? 0;
        });
    }
}

document.querySelectorAll("#bottom-menu button").forEach(button => {
    button.addEventListener("click", () => {
        button.classList.remove("shake");
        void button.offsetWidth;

        button.classList.add("shake");
    });
});


function renderDecorMenu() {
    const container = document.getElementById("decor-options");

    if (!container) {
        console.warn("找不到 #decor-options");
        return;
    }

    container.innerHTML = "";

    const decorList = [
        {
            id: "stone",
            name: "海底石頭",
            description: "讓魚缸增添自然的海底氣息。",
            image: "assets/items/rock.png",
            owned: ownedDecor.stone
        }
    ];

    for (let i = 1; i <= 5; i++) {
        decorList.push({
            id: `seaweed${i}`,
            name: `海草 ${i}`,
            description: "隨著水流輕輕搖曳。",
            image: "assets/items/seaweed.png",
            owned: ownedDecor.seaweed >= i
        });
    }

    decorList.forEach(item => {
        const row = document.createElement("div");
        row.className = "decor-option";

        const img = document.createElement("img");
        img.src = item.image;

        const info = document.createElement("div");
        info.className = "decor-option-info";

        const title = document.createElement("h3");
        title.textContent = item.name;

        const description = document.createElement("p");
        description.textContent = item.owned
            ? item.description
            : "尚未解鎖";

        info.append(title, description);

        const button = document.createElement("button");
        button.className = "decor-toggle";

        if (!item.owned) {
            row.classList.add("locked");
            button.textContent = "未解鎖";
            button.disabled = true;
        } else {
            const isVisible = decorVisibility[item.id] !== false;

            button.textContent = isVisible ? "開啟" : "關閉";
            button.classList.toggle("active", isVisible);

            button.addEventListener("click", () => {
                const visible = decorVisibility[item.id] === false; // 原本關就打開
                decorVisibility[item.id] = visible;

                button.textContent = visible ? "開啟" : "關閉";
                button.classList.toggle("active", visible);

                renderAquariumDecor();
                saveGame();
            });
        }

        row.append(img, info, button);
        container.appendChild(row);
    });

    document.querySelectorAll("[data-filter]").forEach(button => {
        button.onclick = () => {
            currentFilter = button.dataset.filter;

            applyAquariumFilter();
            renderDecorMenu();
            saveGame();
        };

        button.classList.toggle(
            "active",
            button.dataset.filter === currentFilter
        );
    });

    const nightButton = document.getElementById("night-toggle");

    if (nightButton) {
        nightButton.textContent = isNightMode ? "關閉夜晚" : "開啟夜晚";
        nightButton.classList.toggle("active", isNightMode);
    }
}

const nightOverlay = document.getElementById("night-overlay");

function toggleNightMode() {

    isNightMode = !isNightMode;

    nightOverlay.classList.toggle("active", isNightMode);

    renderDecorMenu();
    saveGame();
}

document.getElementById("night-toggle")
    .addEventListener("click", toggleNightMode);

document.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (!button || button.disabled) return;
    if (button.classList.contains("shake")) return;
    if (button.closest("#fish-book")) return;

    button.classList.remove("button-animate");

    void button.offsetWidth;

    button.classList.add("button-animate");

    button.addEventListener("animationend", () => {
        button.classList.remove("button-animate");
    }, { once: true });
});


const bubbleLayer = document.getElementById("effect-layer");

const bubbleImage = "assets/effects/bubble.png";

function randomBubble(min, max) {
    return Math.random() * (max - min) + min;
}

function createBubble(rangeStart, rangeWidth) {
    if (!bubbleLayer) return;

    const bubble = document.createElement("img");
    bubble.className = "aquarium-bubble";
    bubble.src = bubbleImage;

    const rect = bubbleLayer.getBoundingClientRect();
    const size = randomBubble(64, 108) * Math.min(1, window.innerHeight / 800);

    const x = randomBubble(
        rangeStart,
        Math.max(rangeStart, rangeStart + rangeWidth - size)
    );

    const angle = randomBubble(-45, 45);
    const duration = randomBubble(5, 10);
    const opacity = randomBubble(0.65, 1);

    bubble.style.left = x + "px";
    bubble.style.setProperty("--bubble-size", size + "px");
    bubble.style.setProperty("--bubble-angle", angle + "deg");
    bubble.style.setProperty("--bubble-duration", duration + "s");
    bubble.style.setProperty("--bubble-opacity", opacity);
    bubble.style.setProperty("--sway-1", randomBubble(-35, 35) + "px");
    bubble.style.setProperty("--sway-2", randomBubble(-45, 45) + "px");
    bubble.style.setProperty("--sway-3", randomBubble(-30, 30) + "px");

    bubbleLayer.appendChild(bubble);

    bubble.addEventListener("animationend", () => {
        bubble.remove();
    }, { once: true });
}

function createBubbleGroup() {
    const amount = Math.floor(randomBubble(3, 8));

    const rect = bubbleLayer.getBoundingClientRect();
    const rangeWidth = rect.width * 0.25;
    const rangeStart = randomBubble(
        0,
        Math.max(0, rect.width - rangeWidth)
    );

    for (let i = 0; i < amount; i++) {
        setTimeout(() => {
            createBubble(rangeStart, rangeWidth);
        }, i * randomBubble(100, 350));
    }
}

function startBubbleSystem() {

    function scheduleNextBubble() {

        const nextTime = randomBubble(2500, 5000);

        setTimeout(() => {

            createBubbleGroup();

            scheduleNextBubble();

        }, nextTime);
    }

    createBubbleGroup();
    scheduleNextBubble();
}


// ==============================
// 噴槍系統
// ==============================

const sprayButton = document.getElementById("spray-button");
const sprayLayer = document.getElementById("spray-effect-layer");

let sprayMode = false;

const sprayColors = [
    "#FF1744",
    "#FF6D00",
    "#FFEA00",
    "#76FF03",
    "#00E5FF",
    "#2979FF",
    "#651FFF",
    "#F500D4",
    "#FFFFFF"
];

function createSprayEffect(x, y) {

    playSound("spray");

    const effect = document.createElement("div");

    effect.className = "spray-effect";

    const size = Math.random() * 65 + 720;

    const color = sprayColors[
        Math.floor(Math.random() * sprayColors.length)
    ];

    const angle = Math.random() * 360;

    effect.style.left = x + "px";
    effect.style.top = y + "px";

    effect.style.width = size + "px";
    effect.style.height = size + "px";

    effect.style.backgroundColor = color;

    effect.style.webkitMaskImage =
        'url("assets/items/item1_effect.png")';

    effect.style.maskImage =
        'url("assets/items/item1_effect.png")';

    effect.style.setProperty("--spray-angle", angle + "deg");

    sprayLayer.appendChild(effect);

    effect.addEventListener("animationend", () => {
        effect.remove();
    }, { once: true });
}

// ==================== 珍珠特效 ====================

const pearlButton = document.getElementById("pearl-button");
const pearlEffectLayer = document.getElementById("pearl-effect-layer");

let pearlMode = false;

pearlButton.addEventListener("click", (event) => {
    event.stopPropagation();

    if (!ownedItems.pearl) return;

    pearlMode = !pearlMode;

    pearlButton.classList.toggle("active", pearlMode);
});

gameScreen.addEventListener("click", (event) => {
    if (!pearlMode || !ownedItems.pearl) return;

    if (event.target.closest(
        "#bottom-menu, #top-bar, #menu-content, #shop-window, #fish-book, #test-reset-button"
    )) return;

    const rect = gameScreen.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    createPearlEffect(x, y);
});

function createPearlEffect(x, y) {
    const pearl = document.createElement("img");

    pearl.src = "assets/items/item2_effect.png";
    pearl.className = "pearl-effect";

    pearl.style.left = `${x}px`;
    pearl.style.top = `${y}px`;

    pearlEffectLayer.appendChild(pearl);

    pearl.addEventListener("animationend", () => {
        pearl.remove();
    });
}

gameScreen.addEventListener("click", event => {

    if (!sprayMode || !ownedItems.spray) return;

    if (event.target.closest(
        "#bottom-menu, #top-bar, #menu-content, " +
        "#shop-window, #fish-book, #test-reset-button"
    )) return;

    const rect = sprayLayer.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    createSprayEffect(x, y);

});

startBubbleSystem();

loadGame();

changeFish(currentFish);

renderAquariumDecor();

updateCoins();
updateFeedCount();
renderShop();
updateOwnedItems();
updateUnlockedOptions();

nightOverlay.classList.toggle("active", isNightMode);

applyAquariumFilter();

renderDecorMenu();

const helpPopup = document.getElementById("help-popup");

helpPopup.addEventListener("click", e => e.stopPropagation());

document.getElementById("close-help").addEventListener("click", () => {
    helpPopup.classList.remove("active");
    localStorage.setItem("TouchAquariumHelpSeen", "1");
});

document.getElementById("open-help").addEventListener("click", () => {
    settingsPopup.classList.remove("active");
    helpPopup.classList.add("active");
});

if (!localStorage.getItem("TouchAquariumHelpSeen")) {
    helpPopup.classList.add("active");
}

const fsButton = document.getElementById("fullscreen-button");

if (!document.documentElement.requestFullscreen) {
    fsButton.closest(".settings-item").style.display = "none";
}

fsButton.addEventListener("click", () => {
    if (document.fullscreenElement) {
        document.exitFullscreen();
    } else {
        document.documentElement.requestFullscreen()
            .catch(err => console.warn(err));
    }
});

document.addEventListener("fullscreenchange", () => {
    const on = Boolean(document.fullscreenElement);
    fsButton.textContent = on ? "關閉" : "開啟";
    fsButton.classList.toggle("active", on);
});

// ==================== 遊戲設定 ====================

const settingsButton = document.getElementById("settings-button");
const settingsPopup = document.getElementById("settings-popup");
const closeSettings = document.getElementById("close-settings");

settingsButton.addEventListener("click", () => {
    settingsPopup.classList.add("active");
});

closeSettings.addEventListener("click", () => {
    settingsPopup.classList.remove("active");
});

settingsPopup.addEventListener("click", (event) => {
    if (event.target === settingsPopup) {
        settingsPopup.classList.remove("active");
    }
});

document.getElementById("reset-game-button").addEventListener("click", () => {

    const confirmReset = confirm("確定要重置所有遊戲進度嗎？");

    if (!confirmReset) return;

    localStorage.removeItem("TouchAquariumSave");

    location.reload();
});