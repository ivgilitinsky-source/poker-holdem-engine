const express = require('express');
const path = require('path');
const { ethers } = require('ethers'); // Подключаем ethers для будущих выплат
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// НАСТРОЙКА WEB3 ДЛЯ ВЫПЛАТ (КАССА)
const provider = new ethers.providers.JsonRpcProvider("https://rpc.ankr.com/eth_sepolia");

// Ключ дилера (оставляем пустым для безопасного Демо-режима без газа)
const DEALER_PRIVATE_KEY = "ВАШ_ПРИВАТНЫЙ_КЛЮЧ_ИЗ_METAMASK"; 

let dealerWallet;
try {
    if (DEALER_PRIVATE_KEY !== "ВАШ_ПРИВАТНЫЙ_КЛЮЧ_ИЗ_METAMASK") {
        dealerWallet = new ethers.Wallet(DEALER_PRIVATE_KEY, provider);
        console.log(`📡 Касса инициализирована. Адрес дилера: ${dealerWallet.address}`);
    } else {
        console.log("🤖 Касса запущена в Демо-режиме (вывод фишек работает без списания реального газа).");
    }
} catch (e) {
    console.log("❌ Ошибка инициализации ключа дилера:", e.message);
}
// ==========================================

const users = {};

// ГЕНЕРАЦИЯ И ПЕРЕМЕШИВАНИЕ КАРТ
function dealPokerHand() {
    const suits = ['H', 'D', 'C', 'S']; 
    const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    let deck = [];
    for (let suit of suits) {
        for (let value of values) { deck.push({ value, suit }); }
    }
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return {
        player: [deck[0], deck[1]],        
        board: [deck[2], deck[3], deck[4], deck[5], deck[6]] 
    };
}

// 1. ЭНДПОИНТ: Получить баланс игрока (+1000 стартовых фишек)
app.get('/api/game/balance', (req, res) => {
    const { wallet } = req.query;
    if (!wallet) return res.status(400).json({ error: "No wallet provided" });

    const cleanWallet = wallet.toLowerCase();
    
    if (!users[cleanWallet]) {
        users[cleanWallet] = { balance: 1000 }; 
        console.log(`🎁 Бонус: Игроку ${cleanWallet} начислено 1000 стартовых фишек.`);
    }

    res.json({ balance: users[cleanWallet].balance });
});

// 2. ЭНДПОИНТ: Обработка ДЕПОЗИТА
app.post('/api/game/deposit', (req, res) => {
    const { wallet, txHash } = req.body;
    if (!wallet || !txHash) return res.status(400).json({ error: "Missing data" });

    const cleanWallet = wallet.toLowerCase();
    if (!users[cleanWallet]) { users[cleanWallet] = { balance: 0 }; }

    users[cleanWallet].balance += 1000; 
    console.log(`💰 Депозит! Кошелек ${cleanWallet} отправил tx: ${txHash}. Баланс: ${users[cleanWallet].balance} фишек.`);

    res.json({ success: true, newBalance: users[cleanWallet].balance });
});

// 3. ЭНДПОИНТ: Раздача карт
app.post('/api/game/deal', (req, res) => {
    const { wallet } = req.body;
    if (!wallet) return res.status(400).json({ error: "No wallet provided" });

    const cleanWallet = wallet.toLowerCase();

    if (!users[cleanWallet] || users[cleanWallet].balance < 10) {
        return res.status(400).json({ error: "Недостаточно фишек для ставки! Сделайте депозит." });
    }

    users[cleanWallet].balance -= 10;
    const hand = dealPokerHand();

    console.log(`🎰 Раздача для ${cleanWallet}. Списано 10 фишек. Остаток: ${users[cleanWallet].balance}`);

    res.json({
        player: hand.player,
        board: hand.board,
        newBalance: users[cleanWallet].balance
    });
});

// 4. ЭНДПОИНТ: ВЫВОД СРЕДСТВ обратно на кошелек
app.post('/api/game/withdraw', async (req, res) => {
    const { wallet, amount } = req.body;
    if (!wallet || !amount) return res.status(400).json({ error: "Missing data" });

    const cleanWallet = wallet.toLowerCase();
    const withdrawAmount = parseInt(amount);

    // Проверяем баланс на сервере
    if (!users[cleanWallet] || users[cleanWallet].balance < withdrawAmount) {
        return res.status(400).json({ error: "Недостаточно фишек для вывода!" });
    }

    // Списываем фишки
    users[cleanWallet].balance -= withdrawAmount;
    console.log(`💸 Запрос на вывод: ${cleanWallet} снимает ${withdrawAmount} фишек. Остаток: ${users[cleanWallet].balance}`);

    const ethToPayout = (withdrawAmount / 100000).toString(); // 1000 фишек = 0.01 ETH

    // Если подключен реальный кошелек дилера с газом
    if (dealerWallet) {
        try {
            console.log(`⏳ Блокчейн-касса отправляет ${ethToPayout} ETH на кошелек ${cleanWallet}...`);
            const tx = await dealerWallet.sendTransaction({
                to: wallet,
                value: ethers.utils.parseEther(ethToPayout)
            });
            console.log(`✅ Транзакция выплаты отправлена! Хэш: ${tx.hash}`);
            return res.json({ success: true, newBalance: users[cleanWallet].balance, txHash: tx.hash });
        } catch (error) {
            console.error("❌ Ошибка транзакции блокчейна:", error);
            users[cleanWallet].balance += withdrawAmount; // Возвращаем фишки при ошибке
            return res.status(500).json({ error: "Ошибка блокчейна при выплате. Фишки возвращены на счет." });
        }
    } else {
        // Демо-режим для тестов без газа
        console.log(`🤖 ДЕМО-ВЫВОД: Успешно списано ${withdrawAmount} фишек (эквивалент ${ethToPayout} ETH).`);
        return res.json({ success: true, newBalance: users[cleanWallet].balance, demo: true });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер кассы запущен на http://localhost:${PORT}`);
});