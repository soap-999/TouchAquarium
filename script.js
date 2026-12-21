const fish = document.querySelector("#fish");

const fishTypes = {
    fish1: {
        speed: 0.125,
        canBlink: false,
        growTime: 600,
        effectChance: [75, 20, 5]
    },

    fish2: {
        speed: 0.18,
        canBlink: false,
        growTime: 1000,
        effectChance: [60, 30, 10]
    },

    fish3: {
        speed: 0.1,
        canBlink: true,
        growTime: 1200,
        effectChance: [20, 60, 20]
    },

    fish4: {
        speed: 0.22,
        canBlink: true,
        growTime: 1800,
        effectChance: [20, 50, 30]
    },

    fish5: {
        speed: 0.3,
        canBlink: true,
        growTime: 1800,
        effectChance: [10, 40, 50]
    }
};

const effectRewards = {
    1: { min: 1, max: 5 },
    2: { min: 6, max: 20 },
    3: { min: 21, max: 50 }
};

let currentFish = "fish1";
let fishX = 40;
let fishY = 45;
let targetX = 65;
let targetY = 60;

function chooseTarget() {
    targetX = 8 + Math.random() * 84;
    targetY = 15 + Math.random() * 65;
}

function updateFishTransform(facingLeft) {
    const direction = facingLeft ? 1 : -1;
    const scale = isDragging ? 1.2 : 1;

    fish.style.transform =
        `scaleX(${direction}) scale(${scale})`;
}

function swim() {
    if (isPointerDown || isDragging || isMaturePause) return;

    const settings = fishTypes[currentFish];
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
    heart.style.left = (rect.left - area.left + rect.width / 2) + "px";
    heart.style.top = (rect.top - area.top) + "px";

    aquarium.appendChild(heart);
    setTimeout(() => heart.remove(), 1000);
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
    return record.clicks >= 60 && record.feeds >= 30;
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

    document.getElementById("book-stamp")
        .classList.toggle("active", checkFishComplete(name));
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
let fishCoins = 1000;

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
        updateCoins();

        effect.remove();
    });

    aquarium.querySelector("#effect-layer").appendChild(effect);

    setTimeout(() => {
        effect.style.animation = "none";
    }, 10000);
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

// 飼料資料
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

        if (tab === "fish") {
            openFishBook();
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

        document.getElementById(tab + "-panel").classList.add("active");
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

gameScreen.addEventListener("click", event => {
  if (event.target.closest("#bottom-menu, #menu-content")) return;
  if (event.target.closest("#fish")) return;
  if (event.target.closest("#bottom-menu, #menu-content")) return;
  if (selectedFeed === null) return;
  if (isDragging) return;
  if (isMaturePause) return;

  const feed = feedSettings[selectedFeed];

  if (feed.count <= 0) {
    return;
  }

  feed.count--;
  updateFeedCount();

  const amount = Math.floor(Math.random() * 5) + 3;

  const rect = gameScreen.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  for (let i = 0; i < amount; i++) {
    const dot = document.createElement("div");

    dot.className = "feed-dot";
    dot.textContent = ".";

    dot.style.left = (x + Math.random() * 40 - 20) + "px";
    dot.style.top = (y + Math.random() * 20 - 10) + "px";

    gameScreen.appendChild(dot);

    setTimeout(() => {
      dot.remove();
    }, 1100);
  }

  feedFish(feed.growth);
});

updateFeedCount();

// 商店

const shopProducts = [

    { id: "fish1", name: "霓紅雀鯛", category: "fish", price: 0, image: "assets/fish/fish1.png" },
    { id: "fish2", name: "小丑魚", category: "fish", price: 50, image: "assets/fish/fish2.png" },
    { id: "fish3", name: "石頭魚", category: "fish", price: 80, image: "assets/fish/fish3.png" },
    { id: "fish4", name: "海草魚", category: "fish", price: 120, image: "assets/fish/fish4.png" },
    { id: "fish5", name: "爆米花魚", category: "fish", price: 200, image: "assets/fish/fish5.png" },

    { id: "seaweed", name: "海草", category: "decor", price: 30, image: "assets/items/seaweed.png" },
    { id: "stone", name: "石頭", category: "decor", price: 80, image: "assets/items/rock.png" },

    { id: "normal", name: "普通飼料 ×10", category: "feed", price: 20, image: "assets/items/fishfeed.png" },
    { id: "premium", name: "高級飼料 ×5", category: "feed", price: 40, image: "assets/items/fishfeed.png" },
    { id: "special", name: "特級飼料 ×3", category: "feed", price: 70, image: "assets/items/fishfeed.png" },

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
        name: "霓紅雀鯛",
        description: "一條活潑的小魚，喜歡在魚缸裡自在地游動。",
        clicks: [
            { count: 10, text: "牠開始注意到你的存在了！" },
            { count: 30, text: "牠已經熟悉你的輕輕觸碰。" },
            { count: 60, text: "牠似乎很享受你的陪伴！" }
        ],
        feeds: [
            { count: 5, text: "牠最喜歡有人準時餵食。" },
            { count: 15, text: "牠已經熟悉你的餵食習慣。" },
            { count: 30, text: "你已經成為牠最信任的照顧者！" }
        ]
    },
    fish2: {
        name: "小丑魚",
        description: "這是一條剛加入魚缸的新朋友。",
        clicks: [
            { count: 10, text: "牠開始注意到你的存在。" },
            { count: 30, text: "牠逐漸熟悉你的陪伴。" },
            { count: 60, text: "牠已經不再陌生了！" }
        ],
        feeds: [
            { count: 5, text: "牠開始期待你的餵食。" },
            { count: 15, text: "牠已經記住你的餵食習慣。" },
            { count: 30, text: "牠非常信任你的照顧！" }
        ]
    },
    fish3: {
        name: "石頭魚",
        description: "一條有著特別習性的魚。",
        clicks: [
            { count: 10, text: "牠開始熟悉你的存在。" },
            { count: 30, text: "牠對你的出現不再感到陌生。" },
            { count: 60, text: "你們已經建立了默契！" }
        ],
        feeds: [
            { count: 5, text: "牠開始喜歡你的餵食。" },
            { count: 15, text: "牠已經習慣你的照顧。" },
            { count: 30, text: "牠非常享受你的餵食時間！" }
        ]
    },
    fish4: {
        name: "海草魚",
        description: "一條活潑又好奇的魚。",
        clicks: [
            { count: 10, text: "牠對你產生了好奇。" },
            { count: 30, text: "牠已經熟悉你的存在。" },
            { count: 60, text: "牠很喜歡和你互動！" }
        ],
        feeds: [
            { count: 5, text: "牠開始期待食物。" },
            { count: 15, text: "牠已經熟悉你的餵食時間。" },
            { count: 30, text: "牠非常喜歡你的照顧！" }
        ]
    },
    fish5: {
        name: "爆米花魚",
        description: "一條特別又神秘的小魚。",
        clicks: [
            { count: 10, text: "牠開始注意到你。" },
            { count: 30, text: "牠逐漸對你產生信任。" },
            { count: 60, text: "牠已經完全熟悉你了！" }
        ],
        feeds: [
            { count: 5, text: "牠開始喜歡你的餵食。" },
            { count: 15, text: "牠已經熟悉你的照顧。" },
            { count: 30, text: "你們已經成為最好的夥伴！" }
        ]
    }
};

let selectedBookFish = null;

let ownedDecor = {
    seaweed: 0,
    stone: false
};

const MAX_SEAWEED = 5;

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
      `海草增加了！目前擁有 ${ownedDecor.seaweed}/5 株，魚缸變得更漂亮了！`;

  } else if (product.id === "stone") {
    description.textContent =
      "石頭已解鎖！可以用來裝飾魚缸了！";

  } else if (product.category === "feed") {
    description.textContent =
      `${product.name}補充完成！記得餵飽魚兒！`;

  } else if (product.id === "spray") {
    description.textContent =
      "噴漆已解鎖！可以替魚缸換個風格了！";

  } else if (product.id === "pearl") {
    description.textContent =
      "珍珠已解鎖！獲得了一件特別物品！";
  }

  popup.classList.add("active");
}

document.getElementById("purchase-confirm").addEventListener("click", () => {
  document.getElementById("purchase-popup").classList.remove("active");
});

function buyProduct(product) {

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

            if (ownedDecor.seaweed >= MAX_SEAWEED) {
                return;
            }

            ownedDecor.seaweed++;

        } else {
            ownedDecor[product.id] = true;
        }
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

    if (ownedItems.spray) {
        sprayPanel.innerHTML = "<button>使用噴漆</button>";
    }

    if (ownedItems.pearl) {
        pearlPanel.innerHTML = "<button>使用珍珠</button>";
    }
}

function updateUnlockedOptions() {

    const fishPanel = document.getElementById("fish-panel");
    const decorPanel = document.getElementById("decor-panel");

    fishPanel.innerHTML = "";
    decorPanel.innerHTML = "";

    Object.keys(ownedFish).forEach(fishName => {

        if (!ownedFish[fishName]) return;

        const button = document.createElement("button");
        button.textContent = fishName;

        button.addEventListener("click", () => {
            changeFish(fishName);
        });

        fishPanel.appendChild(button);
    });

    if (ownedDecor.seaweed > 0) {
        const button = document.createElement("button");

        button.textContent = `海草 ×${ownedDecor.seaweed}`;

        decorPanel.appendChild(button);
    }

    if (ownedDecor.stone) {
        const button = document.createElement("button");

        button.textContent = "石頭";

        decorPanel.appendChild(button);
    }
}

function saveGame() {

    const gameData = {
        fishCoins,
        currentFish,
        feedSettings,
        ownedFish,
        ownedDecor,
        ownedItems,
        fishRecords
    };

    localStorage.setItem("TouchAquariumSave", JSON.stringify(gameData));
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

loadGame();
changeFish(currentFish);
updateCoins();
updateFeedCount();
renderShop();
updateOwnedItems();
updateUnlockedOptions();

// 測試用：重置遊戲
document.getElementById("test-reset-button").addEventListener("click", () => {
  const confirmReset = confirm("確定要重置所有遊戲進度嗎？");

  if (!confirmReset) return;

  localStorage.removeItem("TouchAquariumSave");

  location.reload();
});