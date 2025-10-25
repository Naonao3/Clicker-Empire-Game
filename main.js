const config = {
    startPage: document.getElementById("startPage"),
    mainPage: document.getElementById("mainPage")
}

// Sound system
const soundSystem = {
    enabled: true,
    clickSound: null,
    purchaseSound: null,
    achievementSound: null,

    init() {
        // Using Web Audio API for sounds
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    },

    playClick() {
        if (!this.enabled) return;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    },

    playPurchase() {
        if (!this.enabled) return;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.frequency.value = 600;
        oscillator.type = 'square';
        gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.2);
    },

    playAchievement() {
        if (!this.enabled) return;
        [523, 659, 784].forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            oscillator.frequency.value = freq;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime + i * 0.1);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.1 + 0.2);
            oscillator.start(this.audioContext.currentTime + i * 0.1);
            oscillator.stop(this.audioContext.currentTime + i * 0.1 + 0.2);
        });
    },

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
};

// Achievement class
class Achievement {
    constructor(id, name, description, requirement, icon) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.requirement = requirement;
        this.icon = icon;
        this.unlocked = false;
    }
}

// Skill class
class Skill {
    constructor(id, name, description, cost, maxLevel, effect) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.cost = cost;
        this.maxLevel = maxLevel;
        this.currentLevel = 0;
        this.effect = effect;
    }
}

class Player{
    constructor(name,age,days,money,items,click){
        this.name = name;
        this.age = age;
        this.days = days;
        this.money = money;
        this.items = items;
        this.click = click;
        this.timer = null;

        // New properties
        this.totalClicks = click;
        this.totalEarnings = 0;
        this.startTime = Date.now();
        this.achievements = this.initAchievements();
        this.skills = this.initSkills();
        this.prestigeLevel = 0;
        this.prestigePoints = 0;
        this.combo = 0;
        this.comboTimer = null;
        this.lastLoginDate = new Date().toDateString();
        this.consecutiveLogins = 0;
        this.activeEvent = null;
        this.eventTimer = null;
    }

    initAchievements() {
        return [
            new Achievement('first_click', '初めてのクリック', 'ハンバーガーを初めてクリック', (p) => p.totalClicks >= 1, '🍔'),
            new Achievement('click_100', 'クリックマスター', '100回クリック', (p) => p.totalClicks >= 100, '👆'),
            new Achievement('click_1000', 'クリックの達人', '1000回クリック', (p) => p.totalClicks >= 1000, '💪'),
            new Achievement('money_100k', '初めての大金', '10万円達成', (p) => p.money >= 100000, '💰'),
            new Achievement('money_1m', '百万長者', '100万円達成', (p) => p.money >= 1000000, '💵'),
            new Achievement('money_100m', '億万長者', '1億円達成', (p) => p.money >= 100000000, '💎'),
            new Achievement('first_purchase', '初めての投資', '初めてアイテムを購入', (p) => p.items.some(i => i.howManyPurchased > 0), '🛒'),
            new Achievement('all_items', '完全制覇', '全種類のアイテムを購入', (p) => p.items.every(i => i.howManyPurchased > 0), '🏆'),
            new Achievement('age_30', '30歳達成', '30歳になる', (p) => p.age >= 30, '🎂'),
            new Achievement('combo_10', 'コンボスタート', '10コンボ達成', (p) => p.combo >= 10, '🔥'),
            new Achievement('prestige_1', '転生者', '初めてプレステージ', (p) => p.prestigeLevel >= 1, '⭐')
        ];
    }

    initSkills() {
        return [
            new Skill('click_power', 'クリックパワー', 'クリック収入+10%', 5, 10, (level) => 1 + (level * 0.1)),
            new Skill('auto_income', '自動収入ブースト', '自動収入+15%', 5, 10, (level) => 1 + (level * 0.15)),
            new Skill('combo_extend', 'コンボ延長', 'コンボ時間+1秒', 3, 5, (level) => 3 + level),
            new Skill('lucky_chance', 'ラッキーチャンス', 'イベント発生率+5%', 8, 5, (level) => level * 0.05),
            new Skill('discount', '値引き交渉', 'アイテム価格-5%', 10, 5, (level) => 1 - (level * 0.05))
        ];
    }

    increaseMoney(item){
        let baseAmount = 0;
        if(item == this.items[0]){
            baseAmount = 25 + item.howManyPurchased * item.makeMoney;
        }
        else if(item == this.items[1]){
            baseAmount = (1.001 * item.howManyPurchased * item.price);
        }
        else if (item == this.items[2]){
            baseAmount = (1.007 * item.howManyPurchased * item.price);
        }
        else{
            baseAmount = item.howManyPurchased * item.makeMoney;
        }

        // Apply skill multipliers
        const clickPowerSkill = this.skills.find(s => s.id === 'click_power');
        const autoIncomeSkill = this.skills.find(s => s.id === 'auto_income');

        if(item == this.items[0] && clickPowerSkill) {
            baseAmount *= clickPowerSkill.effect(clickPowerSkill.currentLevel);
        } else if(autoIncomeSkill) {
            baseAmount *= autoIncomeSkill.effect(autoIncomeSkill.currentLevel);
        }

        // Apply prestige multiplier
        baseAmount *= (1 + this.prestigeLevel * 0.1);

        // Apply combo multiplier
        if(this.combo > 0) {
            baseAmount *= (1 + Math.min(this.combo * 0.02, 2)); // Max 200% bonus
        }

        // Apply event multiplier
        if(this.activeEvent && this.activeEvent.type === 'double_income') {
            baseAmount *= 2;
        }

        this.money += baseAmount;
        this.totalEarnings += baseAmount;
        return baseAmount;
    }

    purchaseItem(item){
        const discountSkill = this.skills.find(s => s.id === 'discount');
        const discount = discountSkill ? discountSkill.effect(discountSkill.currentLevel) : 1;

        this.money -= item.price * discount;
        item.howManyPurchased ++;
        if(item == this.items[1]){
            item.price *= 1.1;
        }
    }

    checkAchievements() {
        const newUnlocks = [];
        this.achievements.forEach(achievement => {
            if (!achievement.unlocked && achievement.requirement(this)) {
                achievement.unlocked = true;
                newUnlocks.push(achievement);
            }
        });
        return newUnlocks;
    }

    upgradeSkill(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill && skill.currentLevel < skill.maxLevel && this.prestigePoints >= skill.cost) {
            this.prestigePoints -= skill.cost;
            skill.currentLevel++;
            return true;
        }
        return false;
    }

    canPrestige() {
        return this.money >= 50000000000; // 500億円
    }

    doPrestige() {
        if (!this.canPrestige()) return false;

        this.prestigeLevel++;
        this.prestigePoints += Math.floor(10 + this.prestigeLevel * 5);

        // Reset game state but keep achievements and skills
        this.age = 20;
        this.days = 1;
        this.money = 50000;
        this.click = 0;
        this.totalClicks = 0;
        this.combo = 0;
        this.items.forEach(item => item.howManyPurchased = 0);

        return true;
    }

    updateCombo() {
        this.combo++;
        if (this.comboTimer) {
            clearTimeout(this.comboTimer);
        }
        const comboExtendSkill = this.skills.find(s => s.id === 'combo_extend');
        const comboTime = comboExtendSkill ? comboExtendSkill.effect(comboExtendSkill.currentLevel) : 3;

        this.comboTimer = setTimeout(() => {
            this.combo = 0;
            const comboDisplay = document.getElementById('comboDisplay');
            if (comboDisplay) {
                comboDisplay.style.display = 'none';
            }
        }, comboTime * 1000);
    }

    checkDailyBonus() {
        const today = new Date().toDateString();
        if (this.lastLoginDate !== today) {
            const yesterday = new Date(Date.now() - 86400000).toDateString();
            if (this.lastLoginDate === yesterday) {
                this.consecutiveLogins++;
            } else {
                this.consecutiveLogins = 1;
            }
            this.lastLoginDate = today;
            const bonus = Math.floor(50000 * Math.pow(1.5, Math.min(this.consecutiveLogins - 1, 7)));
            this.money += bonus;
            return { bonus, days: this.consecutiveLogins };
        }
        return null;
    }
}

class Item{
    constructor(name,img,price,maxPurchase,howManyPurchased,makeMoney,type){
        this.name = name;
        this.img = img;
        this.price = price;
        this.maxPurchase = maxPurchase;
        this.howManyPurchased = howManyPurchased;
        this.makeMoney = makeMoney;
        this.type = type;
    }
}

// Random Event System
const eventSystem = {
    events: [
        { type: 'lucky_money', name: 'ラッキーマネー！', description: 'クリックして特別ボーナス獲得！', icon: '💰', duration: 5000 },
        { type: 'double_income', name: '収入2倍タイム！', description: '30秒間収入が2倍！', icon: '⭐', duration: 30000 },
        { type: 'discount_sale', name: 'セール開催！', description: '20秒間アイテムが30%オフ！', icon: '🎉', duration: 20000 }
    ],

    triggerRandomEvent(playerAccount) {
        const luckySkill = playerAccount.skills.find(s => s.id === 'lucky_chance');
        const baseChance = 0.05; // 5%
        const bonusChance = luckySkill ? luckySkill.effect(luckySkill.currentLevel) : 0;
        const totalChance = baseChance + bonusChance;

        if (Math.random() < totalChance) {
            const event = this.events[Math.floor(Math.random() * this.events.length)];
            playerAccount.activeEvent = event;
            this.showEventNotification(event);

            if (playerAccount.eventTimer) {
                clearTimeout(playerAccount.eventTimer);
            }

            playerAccount.eventTimer = setTimeout(() => {
                playerAccount.activeEvent = null;
                this.hideEventNotification();
            }, event.duration);

            return event;
        }
        return null;
    },

    showEventNotification(event) {
        let notification = document.getElementById('eventNotification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'eventNotification';
            notification.className = 'event-notification';
            document.body.appendChild(notification);
        }
        notification.innerHTML = `
            <div class="event-content">
                <span class="event-icon">${event.icon}</span>
                <div>
                    <h4>${event.name}</h4>
                    <p>${event.description}</p>
                </div>
            </div>
        `;
        notification.style.display = 'block';
        notification.classList.add('show');
    },

    hideEventNotification() {
        const notification = document.getElementById('eventNotification');
        if (notification) {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.style.display = 'none';
            }, 300);
        }
    }
};

//if you push "New"
function newGame(){
    let playerName = config.startPage.querySelectorAll(`input[name="playerName"]`)[0].value;
    if(playerName == ""){
        alert("名前を入力してください");
        return false;
    }
    let playerAccount = createNewPlayer(playerName);
    soundSystem.init();
    startGame(playerAccount);
}

//if you push "Login"
function loginGame(){
    let playerName = config.startPage.querySelectorAll(`input[name="playerName"]`)[0].value;
    if(playerName == ""){
        alert("名前を入力してください");
        return false;
    }
    else if(localStorage.getItem(playerName) == null){
        alert("セーブデータがありません");
        return false;
    }
    let json = JSON.parse(localStorage.getItem(playerName));
    let playerAccount = Object.assign(new Player(), json);

    // Restore achievements and skills with their functions
    playerAccount.achievements = playerAccount.achievements.map(a => Object.assign(new Achievement(), a));
    playerAccount.skills = playerAccount.skills.map(s => Object.assign(new Skill(), s));

    soundSystem.init();
    startGame(playerAccount);

    // Check and show daily bonus
    const dailyBonus = playerAccount.checkDailyBonus();
    if (dailyBonus) {
        setTimeout(() => {
            showDailyBonusNotification(dailyBonus);
        }, 1000);
    }
}

//create new player
function createNewPlayer(playerName){
    let items = [
        new Item("Flip machine","./img/flip machine.png",15000,500, 0,25,"ability"),
        new Item("ETF Stock","./img/etf.png", 300000,Infinity, 0,0.1,"investment"),
        new Item("ETF Bonds","./img/etf.png",300000,Infinity, 0, 0.07,"investment"),
        new Item("Lemonade Stand","./img/lemonade.png",30000,1000,0, 30,"realState"),
        new Item("Ice Cream Truck","./img/ice cream.png", 100000,500,0,120,"realState"),
        new Item("House","./img/house.png",20000000,100,0, 32000,"realState"),
        new Item("TownHouse","./img/Townhouse.jpg",40000000,100,0,64000,"realState"),
        new Item("Mansion","./img/mansion.jpg", 250000000,20,0,500000,"realState"),
        new Item("Industrial Space","./img/Industrial Space.jpg",1000000000,10,0,2200000,"realState"),
        new Item("Hotel Skyscraper","./img/Hotel Skyscraper.jpg",10000000000,5,0,25000000,"realState"),
        new Item("Bullet-Speed Sky Railway","./img/Bullet-Speed Sky Railway.jpg",10000000000000,1,0,30000000000,"realState")   
    ];
    let player = new Player(playerName,20,1,50000,items,0);
    return player;
}

//start Game
function startGame(playerAccount){
    config.startPage.classList.add("d-none");
    config.startPage.querySelectorAll(`input[name="playerName"]`)[0].value = null;
    config.mainPage.append(createMainPage(playerAccount))
    startTimer(playerAccount);
}

//start timer
function startTimer(playerAccount){
    playerAccount.timer = setInterval(function(){
        playerAccount.days ++;
        config.mainPage.querySelectorAll("#days")[0].innerHTML = "";
        config.mainPage.querySelectorAll("#days")[0].innerHTML = playerAccount.days + " days";
        if(playerAccount.days % 365 == 0){
            playerAccount.age ++;
            config.mainPage.querySelectorAll("#age")[0].innerHTML = "";
            config.mainPage.querySelectorAll("#age")[0].innerHTML = playerAccount.age + " years old";
        }

        // Auto income from items
        for (let i=1;i<playerAccount.items.length;i++){
            if(playerAccount.items[i].howManyPurchased > 0) {
                const earned = playerAccount.increaseMoney(playerAccount.items[i]);
            }
        }
        config.mainPage.querySelectorAll("#money")[0].innerHTML = "";
        config.mainPage.querySelectorAll("#money")[0].innerHTML = "￥" + Math.floor(playerAccount.money);

        // Check achievements
        const newAchievements = playerAccount.checkAchievements();
        if (newAchievements.length > 0) {
            newAchievements.forEach(achievement => {
                showAchievementNotification(achievement);
                soundSystem.playAchievement();
            });
            updateAchievementDisplay(playerAccount);
        }

        // Trigger random events (every 10 seconds)
        if (playerAccount.days % 10 === 0) {
            eventSystem.triggerRandomEvent(playerAccount);
        }

        // Update stats display if visible
        updateStatsDisplay(playerAccount);
    },1000);
}

//create mainPage
function createMainPage(playerAccount){
    let container = document.createElement("div");
    container.classList.add("d-flex","justify-content-center","p-md-5","pb-5","vh-100");

    const clickPowerSkill = playerAccount.skills.find(s => s.id === 'click_power');
    const clickPower = clickPowerSkill ? clickPowerSkill.effect(clickPowerSkill.currentLevel) : 1;
    const baseClick = (playerAccount.items[0].howManyPurchased + 1) * 25;
    const totalClick = Math.floor(baseClick * clickPower * (1 + playerAccount.prestigeLevel * 0.1));

    container.innerHTML =
    `
        <div class="bg-blue p-2 d-flex flex-column col-md-11 col-lg-10">
            <!-- Top bar with sound toggle and prestige -->
            <div class="d-flex justify-content-between mb-2">
                <button class="btn btn-sm btn-secondary" id="soundToggle">🔊 Sound: ON</button>
                <div class="text-white" style="display:flex; gap:10px; align-items:center;">
                    <span>プレステージLv: ${playerAccount.prestigeLevel}</span>
                    <span>スキルP: ${playerAccount.prestigePoints}</span>
                </div>
                <button class="btn btn-sm btn-warning" id="prestigeBtn" ${playerAccount.canPrestige() ? '' : 'disabled'}>⭐ Prestige</button>
            </div>

            <!-- Combo display -->
            <div id="comboDisplay" class="combo-display" style="display:none;">
                <span class="combo-text">COMBO: <span id="comboCount">0</span></span>
            </div>

            <div class="d-flex" style="flex:1;">
                <div class="bg-dark p-2 col-4" id="leftPart">
                    <div class="p-1 text-center bg-blue text-light" id="bugerInfo">
                        <h5 id="amountBurger">${playerAccount.click} Burgers</h5>
                        <h5>one click ￥${totalClick}</h5>
                        ${playerAccount.combo > 0 ? `<div class="text-warning">Combo: x${(1 + playerAccount.combo * 0.02).toFixed(2)}</div>` : ''}
                    </div>
                    <div class="p-2 pt-3 d-flex justify-content-center position-relative" id="burgerContainer">
                        <img id="bugerImg" width=70% src="./img/burger.png" class="img-fuid hover burger-clickable">
                    </div>
                    <!-- Achievement count -->
                    <div class="text-center text-white mt-2">
                        <small>実績: ${playerAccount.achievements.filter(a => a.unlocked).length}/${playerAccount.achievements.length}</small>
                    </div>
                </div>

                <div class="col-8" id="rightPart">
                    <!-- Tab navigation -->
                    <div class="btn-group col-12 mb-2" role="group">
                        <button type="button" class="btn btn-info active" data-tab="items">アイテム</button>
                        <button type="button" class="btn btn-info" data-tab="achievements">実績</button>
                        <button type="button" class="btn btn-info" data-tab="skills">スキル</button>
                        <button type="button" class="btn btn-info" data-tab="stats">統計</button>
                    </div>

                    <div class="p-1 bg-dark" id="playerInfo">
                        <div class="d-flex flex-wrap p-1">
                            <div class="bg-blue text-white text-center col-12 col-sm-6 playerInfoBorder">
                                <h5>${playerAccount.name}</h5>
                            </div>
                            <div class="bg-blue text-white text-center col-12 col-sm-6 playerInfoBorder">
                                <h5 id="age">${playerAccount.age} years old</h5>
                            </div>
                            <div class="bg-blue text-white text-center col-12 col-sm-6 playerInfoBorder">
                                <h5 id="days">${playerAccount.days} days</h5>
                            </div>
                            <div class="bg-blue text-white text-center col-12 col-sm-6 playerInfoBorder">
                                <h5 id="money">￥${Math.floor(playerAccount.money)}</h5>
                            </div>
                        </div>
                    </div>

                    <!-- Tab content containers -->
                    <div class="bg-dark pb-1 p-2 m-1 overflow-auto flowHeight tab-content" id="itemsTab">
                    </div>
                    <div class="bg-dark pb-1 p-2 m-1 overflow-auto flowHeight tab-content" id="achievementsTab" style="display:none;">
                    </div>
                    <div class="bg-dark pb-1 p-2 m-1 overflow-auto flowHeight tab-content" id="skillsTab" style="display:none;">
                    </div>
                    <div class="bg-dark pb-1 p-2 m-1 overflow-auto flowHeight tab-content" id="statsTab" style="display:none;">
                    </div>

                    <div class="d-flex jusitfy-content-between p-2">
                        <div class="col-4">
                            <button type="submit" class="btn btn-primary col-12" id="saveBtn">Save</button>
                        </div>
                        <div class="col-4">
                            <button type="submit" class="btn btn-primary col-12" id="resetBtn">Reset</button>
                        </div>
                        <div class="col-4">
                            <button type="submit" class="btn btn-primary col-12" id="backHomeBtn">Back Home</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    // Populate tabs
    container.querySelectorAll("#itemsTab")[0].append(createItemsPart(playerAccount));
    container.querySelectorAll("#achievementsTab")[0].append(createAchievementsPart(playerAccount));
    container.querySelectorAll("#skillsTab")[0].append(createSkillsPart(playerAccount));
    container.querySelectorAll("#statsTab")[0].append(createStatsPart(playerAccount));

    // Tab switching
    const tabButtons = container.querySelectorAll('[data-tab]');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            tabButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const tabName = this.getAttribute('data-tab');
            container.querySelectorAll('.tab-content').forEach(tab => {
                tab.style.display = 'none';
            });
            container.querySelector(`#${tabName}Tab`).style.display = 'block';
        });
    });

    // Sound toggle
    container.querySelectorAll("#soundToggle")[0].addEventListener("click", function() {
        const enabled = soundSystem.toggle();
        this.innerHTML = enabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    });

    // Prestige button
    container.querySelectorAll("#prestigeBtn")[0].addEventListener("click", function() {
        if (playerAccount.canPrestige()) {
            if (window.confirm('プレステージしますか？\nゲームがリセットされますが、永続的なボーナスとスキルポイントを獲得します！')) {
                playerAccount.doPrestige();
                clearTimeout(playerAccount.timer);
                config.mainPage.innerHTML = "";
                config.mainPage.append(createMainPage(playerAccount));
                startTimer(playerAccount);
                soundSystem.playAchievement();
            }
        }
    });

    //if you click "burger img"
    const burgerImg = container.querySelectorAll("#bugerImg")[0];
    burgerImg.addEventListener("click", function(e) {
        // Play click sound
        soundSystem.playClick();

        //increase burger count
        playerAccount.click++;
        playerAccount.totalClicks++;
        container.querySelectorAll("#amountBurger")[0].innerHTML = playerAccount.click + " Burgers";

        //increase player's money
        const earned = playerAccount.increaseMoney(playerAccount.items[0]);
        container.querySelectorAll("#money")[0].innerHTML = "￥" + Math.floor(playerAccount.money);

        // Update combo
        playerAccount.updateCombo();
        const comboDisplay = container.querySelector('#comboDisplay');
        const comboCount = container.querySelector('#comboCount');
        if (comboDisplay && comboCount) {
            comboDisplay.style.display = 'block';
            comboCount.textContent = playerAccount.combo;
        }

        // Show floating money text
        showFloatingText(e.currentTarget, `+￥${Math.floor(earned)}`, e);

        // Burger click animation
        burgerImg.classList.add('burger-clicked');
        setTimeout(() => burgerImg.classList.remove('burger-clicked'), 100);

        // Check for lucky money event
        if (playerAccount.activeEvent && playerAccount.activeEvent.type === 'lucky_money') {
            const bonusMoney = earned * 10;
            playerAccount.money += bonusMoney;
            showFloatingText(e.currentTarget, `LUCKY! +￥${Math.floor(bonusMoney)}`, e, 'gold');
        }

        // Check achievements
        const newAchievements = playerAccount.checkAchievements();
        if (newAchievements.length > 0) {
            newAchievements.forEach(achievement => {
                showAchievementNotification(achievement);
                soundSystem.playAchievement();
            });
            updateAchievementDisplay(playerAccount);
        }
    })

    //if you click "Save" button
    container.querySelectorAll("#saveBtn")[0].addEventListener("click",function(){
        saveGame(playerAccount);
    });

    //if you click "Reset" button
    container.querySelectorAll("#resetBtn")[0].addEventListener("click",function(){
        resetGame(playerAccount);
    })

    //if you click "Back Home" button
    container.querySelectorAll("#backHomeBtn")[0].addEventListener("click",function(){
        backHomeGame(playerAccount);
    });

    return container;   
}

//save game
function saveGame(playerAccount){
    let playerName = playerAccount.name;
    let jsonPlayerData = JSON.stringify(playerAccount);
    localStorage.setItem(playerName,jsonPlayerData);
    if(window.confirm("セーブして、ゲームを止めますか？")){
        clearInterval(playerAccount.timer);
        config.mainPage.innerHTML = "";
        config.startPage.classList.remove("d-none");
    }
}

//reset game
function resetGame(playerAccount){
    if(window.confirm("1日目からゲームをやり直しますか？")){
        clearTimeout(playerAccount.timer);
        let playerName = playerAccount.name;
        let newPlayerAccount = createNewPlayer(playerName);
        config.mainPage.innerHTML = "";
        config.mainPage.append(createMainPage(newPlayerAccount));
        startTimer(newPlayerAccount);
    }
}

//back to start page
function backHomeGame(playerAccount){
    if(window.confirm("ゲームを止め、スタート画面に戻りますか？")){
        clearTimeout(playerAccount.timer);
        config.mainPage.innerHTML = "";
        config.startPage.classList.remove("d-none");
    }
}

//create item part
function createItemsPart(playerAccount){
    let container = document.createElement("div");
    for(let i=0;i<playerAccount.items.length;i++){
        let itemDiv = document.createElement("div")
        itemDiv.classList.add("text-white","d-sm-flex","align-items-center","m-1","p-1","bg-silver","hover")
        itemDiv.innerHTML += 
        `
            <div class="d-none d-sm-block p-1 col-sm-3">
                <img src="${playerAccount.items[i].img}" class="img-fluid">
            </div>
            <div class="col-sm-9">
                <div class="d-flex justify-content-between">
                    <h4>${playerAccount.items[i].name}</h4>
                    <h4>${playerAccount.items[i].howManyPurchased}</h4>
                </div>
                <div class="d-flex justify-content-between">
                    <p>￥${Math.floor(playerAccount.items[i].price)}</p>
                    <p class="text-success">￥${playerAccount.items[i].makeMoney} ${itemsTypeSelect(playerAccount.items[i].type)}</p>
                </div>
            </div>
        `;
        container.append(itemDiv);
        //if you click item
        itemDiv.addEventListener("click", function(){
            //move purchase part
            config.mainPage.querySelectorAll("#itemsTab")[0].innerHTML = "";
            config.mainPage.querySelectorAll("#itemsTab")[0].append(createPurchasePart(playerAccount,i))
        });
    }
    return container;
}

//select item's type
function itemsTypeSelect(type){
    if(type == "ability") return "/click";
    else if(type == "investment") return "/sec";
    else return "/sec";
}

//create purchase part
function createPurchasePart(playerAccount,index){
    let container = document.createElement("div");
    container.innerHTML = 
    `
    <div class="bg-silver p-2 m-1 text-white">
        <div class="d-flex justify-content-between align-items-center">
            <div>
                <h5>${playerAccount.items[index].name}</h5>
                <p>Max purchases: ${selectMaxPurchase(playerAccount.items[index].maxPurchase)}</p>
                <p>Price: ￥${playerAccount.items[index].price}</p>
                <p>Get ￥${playerAccount.items[index].makeMoney} ${itemsTypeSelect(playerAccount.items[index].type)}</p>
            </div>
            <div class="p-2 d-sm-block col-sm-5">
                <img src="${playerAccount.items[index].img}" class="img-fluid">
            </div>
        </div>
        <div>
            <p>How many ould you like to buy?</p>
            <input type="number" placeholder="Please input number" class="col-12 form-control" min=1 id="amountOfItem">
            <p class="text-right" id="howMuch">total: ￥0</p>
        </div>
        <div class="d-flex justify-content-between pb-3">
            <button class="btn btn-outline-primary bg-light col-5" id="goBackBtn">Go Back</buttone>
            <button class="btn btn-primary col-5" id="purchaseBtn">Purchase</buttone>
        </div>
    </div>
    `    
    //check total money
    container.querySelectorAll("#amountOfItem")[0].addEventListener("input",function(){
        let totalAmount = playerAccount.items[index].price * container.querySelectorAll("#amountOfItem")[0].value;
        container.querySelectorAll("#howMuch")[0].innerHTML = "";
        container.querySelectorAll("#howMuch")[0].innerHTML = "total: ￥" + totalAmount;
    })

    //if you click "Go back" button
    let goBackBtn = container.querySelectorAll("#goBackBtn")[0];
    goBackBtn.addEventListener("click",function(){
        config.mainPage.querySelectorAll("#itemsTab")[0].innerHTML = "";
        config.mainPage.querySelectorAll("#itemsTab")[0].append(createItemsPart(playerAccount))
    })

    //if you click "Purchase" button
    let purchaseBtn = container.querySelectorAll("#purchaseBtn")[0];
    purchaseBtn.addEventListener("click",function(){
        let amountOfItem = container.querySelectorAll("#amountOfItem")[0].value;
        let totalAmount = amountOfItem * playerAccount.items[index].price;
        if(amountOfItem <= 0){
            alert("アイテムの購入数は1以上です")
        }
        else if(totalAmount > playerAccount.money){
            alert("所持金が不足しています")
        }
        else if(playerAccount.items[index].howManyPurchased + amountOfItem > playerAccount.items[index].maxPurchase){
            alert("これ以上このアイテムを購入することはできません")

        }
        else{
            for(let i = 1; i <= amountOfItem; i++){
                playerAccount.purchaseItem(playerAccount.items[index]);
            }
            soundSystem.playPurchase();

            // Check achievements after purchase
            const newAchievements = playerAccount.checkAchievements();
            if (newAchievements.length > 0) {
                newAchievements.forEach(achievement => {
                    setTimeout(() => {
                        showAchievementNotification(achievement);
                        soundSystem.playAchievement();
                    }, 500);
                });
            }
        }
        config.mainPage.innerHTML = "";
        config.mainPage.append(createMainPage(playerAccount));
        startTimer(playerAccount)
    });
    return container;
}

//show ∞
function selectMaxPurchase(maxPurchase){
    if(maxPurchase == "Infinity") return "∞";
    else return maxPurchase;
}

// Create Achievements Tab
function createAchievementsPart(playerAccount) {
    let container = document.createElement("div");
    playerAccount.achievements.forEach(achievement => {
        let achievementDiv = document.createElement("div");
        achievementDiv.classList.add("text-white", "m-1", "p-2", "bg-silver");
        if (!achievement.unlocked) {
            achievementDiv.style.opacity = "0.5";
        }
        achievementDiv.innerHTML = `
            <div class="d-flex align-items-center">
                <div style="font-size: 2em; margin-right: 15px;">${achievement.icon}</div>
                <div>
                    <h5>${achievement.name} ${achievement.unlocked ? '✓' : '🔒'}</h5>
                    <p class="mb-0">${achievement.description}</p>
                </div>
            </div>
        `;
        container.append(achievementDiv);
    });
    return container;
}

// Create Skills Tab
function createSkillsPart(playerAccount) {
    let container = document.createElement("div");
    container.innerHTML = `<div class="text-white mb-2 p-2"><h5>スキルポイント: ${playerAccount.prestigePoints}</h5></div>`;

    playerAccount.skills.forEach(skill => {
        let skillDiv = document.createElement("div");
        skillDiv.classList.add("text-white", "m-1", "p-2", "bg-silver", "d-flex", "justify-content-between", "align-items-center");

        const canUpgrade = playerAccount.prestigePoints >= skill.cost && skill.currentLevel < skill.maxLevel;

        skillDiv.innerHTML = `
            <div style="flex:1;">
                <h5>${skill.name} [${skill.currentLevel}/${skill.maxLevel}]</h5>
                <p class="mb-1">${skill.description}</p>
                <small>コスト: ${skill.cost} SP</small>
            </div>
            <button class="btn btn-warning ${canUpgrade ? '' : 'disabled'}" ${canUpgrade ? '' : 'disabled'}>
                Upgrade
            </button>
        `;

        const upgradeBtn = skillDiv.querySelector('button');
        upgradeBtn.addEventListener('click', function() {
            if (playerAccount.upgradeSkill(skill.id)) {
                soundSystem.playPurchase();
                config.mainPage.innerHTML = "";
                config.mainPage.append(createMainPage(playerAccount));
                startTimer(playerAccount);

                // Switch back to skills tab
                const skillTabBtn = config.mainPage.querySelector('[data-tab="skills"]');
                if (skillTabBtn) {
                    skillTabBtn.click();
                }
            }
        });

        container.append(skillDiv);
    });

    return container;
}

// Create Stats Tab
function createStatsPart(playerAccount) {
    let container = document.createElement("div");
    container.id = "statsContent";

    const playTime = Math.floor((Date.now() - playerAccount.startTime) / 1000);
    const hours = Math.floor(playTime / 3600);
    const minutes = Math.floor((playTime % 3600) / 60);
    const seconds = playTime % 60;

    container.innerHTML = `
        <div class="text-white p-2">
            <h5 class="mb-3">プレイヤー統計</h5>
            <div class="bg-silver p-2 mb-2">
                <p><strong>総クリック数:</strong> <span id="stat-clicks">${playerAccount.totalClicks}</span></p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>総収入:</strong> ￥<span id="stat-earnings">${Math.floor(playerAccount.totalEarnings)}</span></p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>プレイ時間:</strong> <span id="stat-playtime">${hours}h ${minutes}m ${seconds}s</span></p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>現在の資産:</strong> ￥${Math.floor(playerAccount.money)}</p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>プレステージレベル:</strong> ${playerAccount.prestigeLevel}</p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>実績達成率:</strong> ${playerAccount.achievements.filter(a => a.unlocked).length}/${playerAccount.achievements.length} (${Math.floor(playerAccount.achievements.filter(a => a.unlocked).length / playerAccount.achievements.length * 100)}%)</p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>連続ログイン:</strong> ${playerAccount.consecutiveLogins}日</p>
            </div>
            <div class="bg-silver p-2 mb-2">
                <p><strong>最高コンボ:</strong> ${playerAccount.combo}</p>
            </div>
        </div>
    `;

    return container;
}

// Update Stats Display
function updateStatsDisplay(playerAccount) {
    const statsContent = document.getElementById('statsContent');
    if (!statsContent) return;

    const clicksSpan = document.getElementById('stat-clicks');
    const earningsSpan = document.getElementById('stat-earnings');
    const playtimeSpan = document.getElementById('stat-playtime');

    if (clicksSpan) clicksSpan.textContent = playerAccount.totalClicks;
    if (earningsSpan) earningsSpan.textContent = Math.floor(playerAccount.totalEarnings);

    if (playtimeSpan) {
        const playTime = Math.floor((Date.now() - playerAccount.startTime) / 1000);
        const hours = Math.floor(playTime / 3600);
        const minutes = Math.floor((playTime % 3600) / 60);
        const seconds = playTime % 60;
        playtimeSpan.textContent = `${hours}h ${minutes}m ${seconds}s`;
    }
}

// Show Floating Text Effect
function showFloatingText(element, text, event, color = '#00ff00') {
    const floatingText = document.createElement('div');
    floatingText.className = 'floating-text';
    floatingText.textContent = text;
    floatingText.style.color = color;

    const rect = element.getBoundingClientRect();
    floatingText.style.left = event.clientX + 'px';
    floatingText.style.top = event.clientY + 'px';

    document.body.appendChild(floatingText);

    setTimeout(() => {
        floatingText.remove();
    }, 1000);
}

// Show Achievement Notification
function showAchievementNotification(achievement) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <div class="achievement-content">
            <span class="achievement-icon">${achievement.icon}</span>
            <div>
                <h4>実績解除！</h4>
                <h5>${achievement.name}</h5>
                <p>${achievement.description}</p>
            </div>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Update Achievement Display
function updateAchievementDisplay(playerAccount) {
    const achievementsTab = document.getElementById('achievementsTab');
    if (achievementsTab) {
        achievementsTab.innerHTML = '';
        achievementsTab.append(createAchievementsPart(playerAccount));
    }

    // Update achievement count
    const achievementCount = document.querySelector('.text-center.text-white small');
    if (achievementCount) {
        achievementCount.textContent = `実績: ${playerAccount.achievements.filter(a => a.unlocked).length}/${playerAccount.achievements.length}`;
    }
}

// Show Daily Bonus Notification
function showDailyBonusNotification(dailyBonus) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <div class="achievement-content">
            <span class="achievement-icon">🎁</span>
            <div>
                <h4>デイリーボーナス！</h4>
                <h5>${dailyBonus.days}日連続ログイン</h5>
                <p>￥${dailyBonus.bonus} 獲得！</p>
            </div>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);

    soundSystem.playAchievement();
}