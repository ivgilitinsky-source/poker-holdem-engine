const { ethers } = require("ethers");

// Список надежных публичных RPC-узлов для Sepolia
const RPC_URLS = [
    "https://ethereum-sepolia-rpc.publicnode.com",
    "https://rpc.ankr.com/eth_sepolia",
    "https://1rpc.io/sepolia"
];

async function getProvider() {
    for (let url of RPC_URLS) {
        try {
            const provider = new ethers.JsonRpcProvider(url, null, { staticNetwork: true });
            await provider.getBlockNumber(); // Быстрая проверка связи
            return provider;
        } catch (e) {
            console.log(`⚠️ Узел ${url} не ответил, переключаемся...`);
        }
    }
    throw new Error("Все узлы блокчейна временно недоступны.");
}

/**
 * Проверяет баланс кошелька игрока
 * @param {string} walletAddress - Адрес MetaMask
 * @returns {Promise<number>} - Баланс в ETH
 */
async function getWalletBalance(walletAddress) {
    try {
        const provider = await getProvider();
        const balance = await provider.getBalance(walletAddress);
        return parseFloat(ethers.formatEther(balance));
    } catch (error) {
        console.error("Ошибка в Blockchain Service:", error.message);
        return 0; // Возвращаем 0, если сеть полностью легла
    }
}

module.exports = { getWalletBalance };