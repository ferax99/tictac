# 🎮 Tic Tac Toe Multijugador Online

Juego de Tic Tac Toe multijugador con WebSockets y interfaz web moderna.

## 🚀 Características

- ✅ Multijugador en tiempo real con WebSockets
- ✅ Sistema de salas con IDs únicos
- ✅ Interfaz web moderna y responsive
- ✅ Input de nombre de jugador
- ✅ Opción de crear sala (host) o unirse a sala existente
- ✅ Indicadores visuales de turno
- ✅ Detección de ganador y empate
- ✅ Opción de reiniciar juego

## 📋 Requisitos

- Python 3.7 o superior
- pip (gestor de paquetes de Python)

## 🔧 Instalación

1. Crea un entorno virtual (recomendado):
```bash
python3 -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
```

2. Instala las dependencias:
```bash
pip install -r requirements.txt
```

## 🎯 Cómo Ejecutar

1. Inicia el servidor:
```bash
python3 server.py
```

2. Abre tu navegador y ve a:
```
http://localhost:5001
```

3. Para jugar con un amigo:
   - Un jugador crea una sala (obtendrá un ID de sala)
   - El otro jugador se une usando ese ID
   - ¡A jugar!

## 🎮 Cómo Jugar

1. **Ingresa tu nombre** en la pantalla inicial
2. **Elige una opción**:
   - **Crear Sala**: Crea una nueva sala y obtendrás un ID único
   - **Unirse a Sala**: Ingresa el ID de sala que te compartió tu amigo
3. **Espera** a que se una el otro jugador
4. **Juega**: Haz clic en las casillas para colocar tu marca (X o O)
5. **Gana**: Consigue 3 en línea para ganar

## 📁 Estructura del Proyecto

```
.
├── server.py              # Servidor Flask con SocketIO
├── requirements.txt       # Dependencias del proyecto
├── templates/
│   └── index.html         # Interfaz web principal
└── static/
    ├── css/
    │   └── style.css      # Estilos CSS
    └── js/
        └── game.js        # Lógica del cliente
```

## 🛠️ Tecnologías Utilizadas

- **Backend**: Flask, Flask-SocketIO
- **Frontend**: HTML5, CSS3, JavaScript
- **Comunicación**: WebSockets (Socket.IO)

## 📝 Notas

- El servidor se ejecuta en el puerto 5001 por defecto
- Los IDs de sala son de 6 caracteres alfanuméricos
- El juego soporta 2 jugadores por sala
- Puedes reiniciar el juego en cualquier momento

¡Disfruta jugando! 🎉

