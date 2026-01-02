#!/usr/bin/env python3
"""
Servidor de Tic Tac Toe con WebSockets
"""

from flask import Flask, render_template, request
from flask_socketio import SocketIO, emit, join_room, leave_room
import random
import string

app = Flask(__name__)
app.config['SECRET_KEY'] = 'tic-tac-toe-secret-key'
socketio = SocketIO(app, cors_allowed_origins="*")

# Almacenamiento de salas y jugadores
rooms = {}  # {room_id: {players: [], board: [], current_player: str, game_over: bool}}
players = {}  # {session_id: {name: str, room_id: str, symbol: str}}

def generate_room_id():
    """Genera un ID de sala único de 6 caracteres"""
    while True:
        room_id = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if room_id not in rooms:
            return room_id

@app.route('/')
def index():
    """Página principal"""
    return render_template('index.html')

@socketio.on('connect')
def handle_connect():
    """Maneja la conexión de un cliente"""
    print(f"Cliente conectado: {request.sid}")

@socketio.on('disconnect')
def handle_disconnect():
    """Maneja la desconexión de un cliente"""
    session_id = request.sid
    if session_id in players:
        player = players[session_id]
        room_id = player['room_id']
        
        if room_id in rooms:
            room = rooms[room_id]
            # Remover jugador de la sala
            room['players'] = [p for p in room['players'] if p['session_id'] != session_id]
            
            # Si la sala queda vacía, eliminarla
            if len(room['players']) == 0:
                del rooms[room_id]
            else:
                # Notificar a los demás jugadores
                socketio.emit('player_left', {'name': player['name']}, room=room_id)
        
        del players[session_id]
    
    print(f"Cliente desconectado: {session_id}")

@socketio.on('create_room')
def handle_create_room(data):
    """Crea una nueva sala"""
    session_id = request.sid
    player_name = data.get('name', 'Jugador').strip()
    
    if not player_name:
        emit('error', {'message': 'El nombre no puede estar vacío'})
        return
    
    room_id = generate_room_id()
    
    # Crear sala
    rooms[room_id] = {
        'players': [{'session_id': session_id, 'name': player_name, 'symbol': 'X'}],
        'board': [['' for _ in range(3)] for _ in range(3)],
        'current_player': 'X',
        'game_over': False
    }
    
    # Guardar información del jugador
    players[session_id] = {
        'name': player_name,
        'room_id': room_id,
        'symbol': 'X'
    }
    
    join_room(room_id)
    emit('room_created', {
        'room_id': room_id, 
        'symbol': 'X',
        'players': [player_name]
    })
    print(f"Sala creada: {room_id} por {player_name}")

@socketio.on('join_room')
def handle_join_room(data):
    """Une un jugador a una sala existente"""
    session_id = request.sid
    room_id = data.get('room_id', '').strip().upper()
    player_name = data.get('name', 'Jugador').strip()
    
    if not player_name:
        emit('error', {'message': 'El nombre no puede estar vacío'})
        return
    
    if not room_id:
        emit('error', {'message': 'El ID de sala no puede estar vacío'})
        return
    
    if room_id not in rooms:
        emit('error', {'message': 'Sala no encontrada'})
        return
    
    room = rooms[room_id]
    
    if len(room['players']) >= 2:
        emit('error', {'message': 'La sala está llena'})
        return
    
    # Agregar segundo jugador
    symbol = 'O'
    room['players'].append({'session_id': session_id, 'name': player_name, 'symbol': symbol})
    
    # Guardar información del jugador
    players[session_id] = {
        'name': player_name,
        'room_id': room_id,
        'symbol': symbol
    }
    
    join_room(room_id)
    
    # Obtener lista de nombres de jugadores
    players_list = [p['name'] for p in room['players']]
    
    # Notificar a todos en la sala que un jugador se unió
    socketio.emit('player_joined', {
        'name': player_name,
        'symbol': symbol,
        'players': players_list,
        'room_id': room_id
    }, room=room_id)
    
    # Si hay 2 jugadores, iniciar el juego inmediatamente para ambos
    if len(room['players']) == 2:
        # Enviar estado del juego a ambos jugadores
        for p in room['players']:
            socketio.emit('game_start', {
                'board': room['board'],
                'current_player': room['current_player'],
                'game_over': room['game_over'],
                'symbol': p['symbol'],
                'players': players_list,
                'room_id': room_id
            }, room=p['session_id'])
    
    print(f"{player_name} se unió a la sala {room_id}. Total jugadores: {len(room['players'])}")

@socketio.on('make_move')
def handle_make_move(data):
    """Maneja un movimiento del jugador"""
    session_id = request.sid
    
    if session_id not in players:
        emit('error', {'message': 'No estás en una sala'})
        return
    
    player = players[session_id]
    room_id = player['room_id']
    
    if room_id not in rooms:
        emit('error', {'message': 'Sala no encontrada'})
        return
    
    room = rooms[room_id]
    
    # Verificar que el juego no haya terminado
    if room['game_over']:
        emit('error', {'message': 'El juego ya terminó'})
        return
    
    # Verificar que sea el turno del jugador
    if room['current_player'] != player['symbol']:
        emit('error', {'message': 'No es tu turno'})
        return
    
    # Verificar que haya 2 jugadores
    if len(room['players']) < 2:
        emit('error', {'message': 'Esperando a otro jugador'})
        return
    
    row = data.get('row')
    col = data.get('col')
    
    if row is None or col is None:
        emit('error', {'message': 'Coordenadas inválidas'})
        return
    
    if row < 0 or row > 2 or col < 0 or col > 2:
        emit('error', {'message': 'Coordenadas fuera de rango'})
        return
    
    # Verificar que la casilla esté vacía
    if room['board'][row][col] != '':
        emit('error', {'message': 'Casilla ya ocupada'})
        return
    
    # Realizar movimiento
    room['board'][row][col] = player['symbol']
    
    # Verificar si hay ganador
    winner = check_winner(room['board'])
    if winner:
        room['game_over'] = True
        socketio.emit('game_over', {
            'winner': winner,
            'board': room['board'],
            'message': f'¡{player["name"]} ({winner}) ha ganado!'
        }, room=room_id)
    elif check_draw(room['board']):
        room['game_over'] = True
        socketio.emit('game_over', {
            'winner': None,
            'board': room['board'],
            'message': '¡Empate!'
        }, room=room_id)
    else:
        # Cambiar turno
        room['current_player'] = 'O' if room['current_player'] == 'X' else 'X'
        socketio.emit('move_made', {
            'row': row,
            'col': col,
            'symbol': player['symbol'],
            'board': room['board'],
            'current_player': room['current_player']
        }, room=room_id)

@socketio.on('reset_game')
def handle_reset_game():
    """Reinicia el juego"""
    session_id = request.sid
    
    if session_id not in players:
        emit('error', {'message': 'No estás en una sala'})
        return
    
    player = players[session_id]
    room_id = player['room_id']
    
    if room_id not in rooms:
        emit('error', {'message': 'Sala no encontrada'})
        return
    
    room = rooms[room_id]
    
    # Reiniciar juego
    room['board'] = [['' for _ in range(3)] for _ in range(3)]
    room['current_player'] = 'X'
    room['game_over'] = False
    
    socketio.emit('game_reset', {
        'board': room['board'],
        'current_player': room['current_player']
    }, room=room_id)

def check_winner(board):
    """Verifica si hay un ganador"""
    # Filas
    for row in board:
        if row[0] == row[1] == row[2] != '':
            return row[0]
    
    # Columnas
    for col in range(3):
        if board[0][col] == board[1][col] == board[2][col] != '':
            return board[0][col]
    
    # Diagonales
    if board[0][0] == board[1][1] == board[2][2] != '':
        return board[0][0]
    if board[0][2] == board[1][1] == board[2][0] != '':
        return board[1][1]
    
    return None

def check_draw(board):
    """Verifica si hay empate"""
    for row in board:
        if '' in row:
            return False
    return True

if __name__ == '__main__':
    print("="*50)
    print("Servidor de Tic Tac Toe iniciado")
    print("="*50)
    print("Accede a: http://localhost:5001")
    print("="*50)
    socketio.run(app, host='0.0.0.0', port=5001, debug=True)

