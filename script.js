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
    if (isDragging || isMaturePause) return;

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

scheduleBlink();

setInterval(swim, 30);

let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

fish.addEventListener("pointerdown", (event) => {
    isDragging = true;

    fish.setPointerCapture(event.pointerId);

    fish.classList.add("dragging");

    const rect = fish.getBoundingClientRect();

    dragOffsetX = event.clientX - rect.left;
    dragOffsetY = event.clientY - rect.top;

    updateFishTransform(targetX < fishX);
});

fish.addEventListener("pointermove", (event) => {
    if (!isDragging) return;

    const aquarium = document.querySelector("#game-screen");
    const rect = aquarium.getBoundingClientRect();

    let newX = event.clientX - rect.left - dragOffsetX;
    let newY = event.clientY - rect.top - dragOffsetY;

    newX = Math.max(0, Math.min(newX, rect.width - fish.offsetWidth));
    newY = Math.max(0, Math.min(newY, rect.height - fish.offsetHeight));

    fishX = newX / rect.width * 100;
    fishY = newY / rect.height * 100;

    targetX = fishX;
    targetY = fishY;

    fish.style.left = fishX + "%";
    fish.style.top = fishY + "%";
});

function stopDragging() {
    isDragging = false;

    fish.classList.remove("dragging");

    updateFishTransform(targetX < fishX);

    chooseTarget();
}

fish.addEventListener("pointerup", stopDragging);
fish.addEventListener("pointercancel", stopDragging);

let fishGrowth = 0;
let fishCoins = 1000;

let fishSize = 64;
let isMature = false;
let isMaturePause = false;
const minFishSize = 64;
const maxFishSize = 110;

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

    { id: "fish2", name: "魚類 2", category: "fish", price: 50, image: "assets/fish/fish2.png" },
    { id: "fish3", name: "魚類 3", category: "fish", price: 80, image: "assets/fish/fish3.png" },
    { id: "fish4", name: "魚類 4", category: "fish", price: 120, image: "assets/fish/fish4.png" },
    { id: "fish5", name: "魚類 5", category: "fish", price: 200, image: "assets/fish/fish5.png" },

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
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = `${product.price} 金幣`;

        const button = document.createElement("button");

        if (product.id === "seaweed") {
            button.textContent =
                ownedDecor.seaweed >= MAX_SEAWEED
                ? "已達購買上限"
                : `購買（${ownedDecor.seaweed}/5）`;
            button.disabled = ownedDecor.seaweed >= MAX_SEAWEED;
        } else if (isOwned) {
            button.textContent = "已購買";
            button.disabled = true;
        } else {
            button.textContent = "購買";
            button.disabled = false;
        }

        button.addEventListener("click", () => {
          buyProduct(product);
        });

        card.appendChild(img);
        card.appendChild(name);
        card.appendChild(price);
        card.appendChild(button);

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
        feedSettings,
        ownedFish,
        ownedDecor,
        ownedItems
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

    if (data.ownedDecor) {
        Object.assign(ownedDecor, data.ownedDecor);
    }

    if (data.ownedItems) {
        Object.assign(ownedItems, data.ownedItems);
    }
}

loadGame();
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