// Conexión WebSocket
const socket = io();

// Estado del juego
let currentScreen = 'start-screen';
let playerName = '';
let roomId = '';
let playerSymbol = '';
let currentPlayer = '';
let gameBoard = [['', '', ''], ['', '', ''], ['', '', '']];
let isMyTurn = false;

// Elementos del DOM
const screens = {
    start: document.getElementById('start-screen'),
    createRoom: document.getElementById('create-room-screen'),
    joinRoom: document.getElementById('join-room-screen'),
    waiting: document.getElementById('waiting-screen'),
    game: document.getElementById('game-screen')
};

// Event Listeners
document.getElementById('create-room-btn').addEventListener('click', createRoom);
document.getElementById('join-room-btn').addEventListener('click', showJoinRoom);
document.getElementById('join-room-confirm-btn').addEventListener('click', joinRoom);
document.getElementById('back-to-start-btn').addEventListener('click', showStartScreen);
document.getElementById('leave-room-btn').addEventListener('click', leaveRoom);
document.getElementById('reset-game-btn').addEventListener('click', resetGame);
document.getElementById('leave-game-btn').addEventListener('click', leaveRoom);
document.getElementById('play-again-btn').addEventListener('click', resetGame);

// Eventos del servidor
socket.on('connect', () => {
    console.log('✅ Conectado al servidor');
});

socket.on('disconnect', () => {
    console.log('❌ Desconectado del servidor');
});

socket.on('connect_error', (error) => {
    console.error('❌ Error de conexión:', error);
});

socket.on('error', (data) => {
    console.error('Error del servidor:', data);
    const errorMsg = data.message || 'Ha ocurrido un error';
    
    // Mostrar error en la pantalla correspondiente
    if (currentScreen === 'join-room-screen') {
        const errorMsgEl = document.getElementById('error-message-join');
        if (errorMsgEl) {
            errorMsgEl.textContent = errorMsg;
            errorMsgEl.style.background = '#ffeaea';
            errorMsgEl.style.color = '#e74c3c';
            errorMsgEl.classList.add('show');
        }
    } else {
        showError(errorMsg);
    }
});

socket.on('room_created', (data) => {
    console.log('Sala creada:', data);
    roomId = data.room_id;
    playerSymbol = data.symbol;
    showWaitingScreen();
});

socket.on('player_joined', (data) => {
    console.log('Jugador se unió:', data);
    if (data.players) {
        updatePlayersList(data.players);
        // Si hay 2 jugadores, el juego se iniciará con game_start
        if (data.players.length === 2) {
            // Mostrar mensaje de que el juego está por comenzar
            const waitingText = document.getElementById('waiting-text');
            if (waitingText) {
                waitingText.textContent = '¡Jugador encontrado! Iniciando juego...';
            }
        }
    }
});

socket.on('game_state', (data) => {
    console.log('Estado del juego recibido:', data);
    gameBoard = data.board;
    currentPlayer = data.current_player;
    playerSymbol = data.symbol;
    // Si hay 2 jugadores, mostrar pantalla de juego
    showGameScreen();
    updateGameBoard();
    updateTurnIndicator();
});

socket.on('game_start', (data) => {
    console.log('Juego iniciado:', data);
    roomId = data.room_id || roomId;
    gameBoard = data.board || [['', '', ''], ['', '', ''], ['', '', '']];
    currentPlayer = data.current_player || 'X';
    playerSymbol = data.symbol;
    if (data.players) {
        updatePlayersList(data.players);
    }
    // Iniciar juego inmediatamente
    showGameScreen();
    // Pequeño delay para asegurar que el DOM esté listo
    setTimeout(() => {
        updateGameBoard();
        updateTurnIndicator();
    }, 100);
});

socket.on('move_made', (data) => {
    gameBoard = data.board;
    currentPlayer = data.current_player;
    updateGameBoard();
    updateTurnIndicator();
});

socket.on('game_over', (data) => {
    showGameOver(data.winner, data.message);
});

socket.on('game_reset', (data) => {
    gameBoard = data.board;
    currentPlayer = data.current_player;
    document.getElementById('game-over-modal').classList.remove('show');
    updateGameBoard();
    updateTurnIndicator();
});

socket.on('player_left', (data) => {
    alert(`${data.name} abandonó la sala`);
    showStartScreen();
});

// Funciones
function createRoom() {
    playerName = document.getElementById('player-name').value.trim();
    
    if (!playerName) {
        showError('Por favor ingresa tu nombre');
        return;
    }
    
    hideError();
    showScreen('create-room-screen');
    socket.emit('create_room', { name: playerName });
}

function showJoinRoom() {
    playerName = document.getElementById('player-name').value.trim();
    
    if (!playerName) {
        showError('Por favor ingresa tu nombre');
        return;
    }
    
    hideError();
    showScreen('join-room-screen');
}

function joinRoom() {
    const roomIdInput = document.getElementById('room-id-input').value.trim().toUpperCase();
    
    if (!roomIdInput) {
        showError('Por favor ingresa el ID de la sala', 'error-message-join');
        return;
    }
    
    hideError('error-message-join');
    console.log('Intentando unirse a sala:', roomIdInput);
    
    // Mostrar mensaje de carga sin destruir el formulario
    const errorMsgEl = document.getElementById('error-message-join');
    if (errorMsgEl) {
        errorMsgEl.textContent = 'Conectando a la sala...';
        errorMsgEl.style.background = '#e8f5e9';
        errorMsgEl.style.color = '#2e7d32';
        errorMsgEl.classList.add('show');
    }
    
    socket.emit('join_room', { room_id: roomIdInput, name: playerName });
}

function showStartScreen() {
    showScreen('start-screen');
    roomId = '';
    playerSymbol = '';
    playerName = '';
    document.getElementById('player-name').value = '';
    document.getElementById('room-id-input').value = '';
}

function showWaitingScreen() {
    showScreen('waiting-screen');
    const roomIdDisplay = document.getElementById('room-id-display');
    if (roomIdDisplay && roomId) {
        roomIdDisplay.textContent = roomId;
    }
    updatePlayersList([playerName]);
    
    // Actualizar mensaje de espera
    const waitingText = document.getElementById('waiting-text');
    if (waitingText) {
        waitingText.textContent = 'Esperando a otro jugador...';
    }
}

function showGameScreen() {
    showScreen('game-screen');
    document.getElementById('room-id-game').textContent = roomId;
    initializeGameBoard();
    updateGameBoard();
    updateTurnIndicator();
}

function showScreen(screenId) {
    // Ocultar todas las pantallas
    Object.values(screens).forEach(screen => {
        if (screen) screen.classList.remove('active');
    });
    
    // Mapear IDs a elementos
    const screenMap = {
        'start-screen': screens.start,
        'create-room-screen': screens.createRoom,
        'join-room-screen': screens.joinRoom,
        'waiting-screen': screens.waiting,
        'game-screen': screens.game
    };
    
    const targetScreen = screenMap[screenId];
    if (targetScreen) {
        targetScreen.classList.add('active');
        currentScreen = screenId;
    } else {
        console.error('Pantalla no encontrada:', screenId);
    }
}

function initializeGameBoard() {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            cell.addEventListener('click', () => makeMove(i, j));
            board.appendChild(cell);
        }
    }
}

function updateGameBoard() {
    const cells = document.querySelectorAll('.cell');
    
    cells.forEach(cell => {
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        const value = gameBoard[row][col];
        
        cell.textContent = value;
        cell.className = 'cell';
        
        if (value === 'X') {
            cell.classList.add('x');
        } else if (value === 'O') {
            cell.classList.add('o');
        }
        
        // Deshabilitar celdas ocupadas o si no es mi turno
        if (value !== '' || currentPlayer !== playerSymbol) {
            cell.classList.add('disabled');
        }
    });
}

function makeMove(row, col) {
    if (gameBoard[row][col] !== '' || currentPlayer !== playerSymbol) {
        return;
    }
    
    socket.emit('make_move', { row, col });
}

function updateTurnIndicator() {
    isMyTurn = currentPlayer === playerSymbol;
    const turnMessage = document.getElementById('turn-message');
    
    if (isMyTurn) {
        turnMessage.textContent = `Tu turno (${playerSymbol})`;
        turnMessage.style.background = 'linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)';
    } else {
        const otherSymbol = playerSymbol === 'X' ? 'O' : 'X';
        turnMessage.textContent = `Turno del oponente (${otherSymbol})`;
        turnMessage.style.background = 'linear-gradient(135deg, #95a5a6 0%, #7f8c8d 100%)';
    }
}

function showGameOver(winner, message) {
    const modal = document.getElementById('game-over-modal');
    const title = document.getElementById('game-over-title');
    const msg = document.getElementById('game-over-message');
    
    if (winner) {
        title.textContent = '¡Ganador!';
        title.style.color = winner === playerSymbol ? '#27ae60' : '#e74c3c';
    } else {
        title.textContent = 'Empate';
        title.style.color = '#f39c12';
    }
    
    msg.textContent = message;
    modal.classList.add('show');
}

function resetGame() {
    socket.emit('reset_game');
}

function leaveRoom() {
    if (confirm('¿Estás seguro de que quieres salir?')) {
        socket.disconnect();
        socket.connect();
        showStartScreen();
    }
}

function updatePlayersList(players) {
    const playersList = document.getElementById('players-list');
    playersList.innerHTML = '<strong>Jugadores:</strong>';
    players.forEach((player, index) => {
        const p = document.createElement('p');
        p.textContent = `${index + 1}. ${player}`;
        playersList.appendChild(p);
    });
    
    // Actualizar nombres en la pantalla de juego
    if (players.length >= 1) {
        document.getElementById('player1-name').textContent = players[0];
    }
    if (players.length >= 2) {
        document.getElementById('player2-name').textContent = players[1];
    }
}

function showError(message, elementId = 'error-message') {
    const errorEl = document.getElementById(elementId);
    errorEl.textContent = message;
    errorEl.classList.add('show');
    setTimeout(() => {
        errorEl.classList.remove('show');
    }, 5000);
}

function hideError(elementId = 'error-message') {
    document.getElementById(elementId).classList.remove('show');
}

// Permitir Enter en los inputs
document.getElementById('player-name').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        createRoom();
    }
});

document.getElementById('room-id-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        joinRoom();
    }
});

