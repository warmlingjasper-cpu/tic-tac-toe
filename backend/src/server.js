
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const httpServer = createServer(app);


const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({
        origin: CLIENT_URL
    }));

    const io = new Server(httpServer, {
        cors: {
            origin: CLIENT_URL,
            methods: ['GET', 'POST']
        }
    });


const rooms = {};

const winningCombinations = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

function checkWinner(board) {
    for (const combination of winningCombinations) {
        const [a, b, c] = combination;

        if (
            board[a] &&
            board[a] === board[b] &&
            board[a] === board[c]
        ) {
            return board[a];
        }
    }

    return null;
}

function generateRoomCode() {
    const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    let code;

    do {
        code = '';

        for (let i = 0; i < 6; i++) {
            code += characters[Math.floor(Math.random() * characters.length)];
        }
    } while (rooms[code]);

    return code;
}

app.get('/', (req, res) => {
    res.send('Tic-Tac-Toe server is running!');
});

io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    socket.on('createRoom', () => {
        const roomCode = generateRoomCode();

        rooms[roomCode] = {
            players: [
                {
                    id: socket.id,
                    symbol: 'X'
                }
            ],
            board: Array(9).fill(null),
            currentPlayer: 'X',
            winner: null,
            isDraw: false
        };

        socket.join(roomCode);

        socket.emit('roomCreated', {
            roomCode,
            playerSymbol: 'X'
        });

        console.log(`Room created: ${roomCode}`);
    });

    socket.on('joinRoom', (roomCode) => {
        const code = roomCode.trim().toUpperCase();
        const room = rooms[code];

        if (!room) {
            socket.emit('roomError', 'Room not found.');
            return;
        }

        if (room.players.length >= 2) {
            socket.emit('roomError', 'This room is already full.');
            return;
        }

        room.players.push({
            id: socket.id,
            symbol: 'O'
        });

        socket.join(code);

        socket.emit('roomJoined', {
            roomCode: code,
            playerSymbol: 'O'
        });

        io.to(code).emit('playerJoined', {
            players: room.players.length,
            board: room.board,
            currentPlayer: room.currentPlayer,
            winner: room.winner,
            isDraw: room.isDraw
        });

        console.log(`Player joined room: ${code}`);
    });

    socket.on('makeMove', (index) => {
        for (const roomCode in rooms) {
            const room = rooms[roomCode];

            const player = room.players.find(
                (player) => player.id === socket.id
            );

            if (!player) {
                continue;
            }

            if (
                !Number.isInteger(index) ||
                index < 0 ||
                index > 8 ||
                room.board[index] !== null ||
                room.winner ||
                room.isDraw ||
                player.symbol !== room.currentPlayer
            ) {
                return;
            }

            room.board[index] = player.symbol;

            room.winner = checkWinner(room.board);

            room.isDraw =
                !room.winner &&
                room.board.every((cell) => cell !== null);

            if (!room.winner && !room.isDraw) {
                room.currentPlayer =
                    room.currentPlayer === 'X' ? 'O' : 'X';
            }

            io.to(roomCode).emit('gameUpdated', {
                board: room.board,
                currentPlayer: room.currentPlayer,
                winner: room.winner,
                isDraw: room.isDraw
            });

            return;
        }
    });

    socket.on('restartGame', () => {
        for (const roomCode in rooms) {
            const room = rooms[roomCode];

            const player = room.players.find(
                (player) => player.id === socket.id
            );

            if (!player) {
                continue;
            }

            if (room.players.length !== 2) {
                return;
            }

            room.board = Array(9).fill(null);
            room.currentPlayer = 'X';
            room.winner = null;
            room.isDraw = false;

            io.to(roomCode).emit('gameUpdated', {
                board: room.board,
                currentPlayer: room.currentPlayer,
                winner: room.winner,
                isDraw: room.isDraw
            });

            return;
        }
    });

    socket.on('leaveRoom', () => {
        for (const roomCode in rooms) {
            const room = rooms[roomCode];

            const player = room.players.find(
                (player) => player.id === socket.id
            );

            if (!player) {
                continue;
            }

            const otherPlayers = room.players.filter(
                (player) => player.id !== socket.id
            );

            // Notify the remaining player
            for (const otherPlayer of otherPlayers) {
                io.to(otherPlayer.id).emit('opponentDisconnected');

                const otherSocket = io.sockets.sockets.get(otherPlayer.id);

                if (otherSocket) {
                    otherSocket.leave(roomCode);
                }
            }

            socket.leave(roomCode);

            // Remove the room
            delete rooms[roomCode];

            console.log(`Room closed: ${roomCode}`);

            return;
        }
    });

    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);

        for (const roomCode in rooms) {
            const room = rooms[roomCode];

            const playerIndex = room.players.findIndex(
                (player) => player.id === socket.id
            );

            if (playerIndex !== -1) {
                room.players.splice(playerIndex, 1);

                if (room.players.length === 0) {
                    delete rooms[roomCode];
                    console.log(`Room deleted: ${roomCode}`);
                } else {
                    io.to(roomCode).emit('opponentDisconnected');
                }
            }
        }
    });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});