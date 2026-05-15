/**
 * Генерирует колоду, перемешивает её и раздает карты для раунда
 * @returns {Object} - Карты игрока и борд
 */
function generateNewHand() {
    const suits = ['h', 'd', 'c', 's']; // hearts, diamonds, clubs, spades
    const values = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
    
    let deck = [];
    for (let s of suits) {
        for (let v of values) {
            deck.push(v + s);
        }
    }
    
    // Алгоритм случайной тасовки (Фишера-Йетса) для честной игры
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    return {
        player: [deck.pop(), deck.pop()],
        dealer: [deck.pop(), deck.pop()],
        board: [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()]
    };
}

module.exports = { generateNewHand };