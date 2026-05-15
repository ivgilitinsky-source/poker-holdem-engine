const express = require('express');
const path = require('path');
const { getWalletBalance } = require('./services/blockchain');
const { generateNewHand } = require('./services/game');

const app = express();
const PORT = 7000;

app.use(express.json());

// Отдаем файлы из папки public (наш index.html)
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Роут авторизации игрока
 */
app.post('/api/auth/login', async (req, res) => {
    const { wallet } = req.body;
    if (!wallet) {
        return res.status(400).json({ allowed: false, reason: "Адрес кошелька не указан" });
    }

    console.log(`\n[Вход] Запрос от кошелька: ${wallet}`);
    const balance = await getWalletBalance(wallet);
    console.log(`[Блокчейн] Баланс кошелька: ${balance} ETH`);

    res.json({ allowed: true, balance: balance });
});

/**
 * Роут генерации раздачи
 */
app.post('/api/game/deal', (req, res) => {
    const { wallet } = req.body;
    console.log(`[Игра] Раздача карт для кошелька: ${wallet}`);

    const newHand = generateNewHand();
    
    // Скрываем карты дилера, отдаем только игрока и борд
    res.json({
        player: newHand.player,
        board: newHand.board
    });
});

app.listen(PORT, () => {
    console.log(`\n🚀 КАЗИНО v2 ЗАПУЩЕНО!`);
    console.log(`👉 Перейди во вкладку PORTS, найди порт ${PORT} и открой его в браузере.`);
});