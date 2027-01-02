import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: '*', // Разрешаем подключения с любых адресов (нужно для телефона в локальной сети)
    },
});

let agentSocket = null;
let controllerSocket = null;

io.on('connection', (socket) => {
    const role = socket.handshake.query.role;


    if (role === 'agent') {
        if (agentSocket && agentSocket.connected) {
            socket.emit('error_msg', { message: 'Agent slot is already busy' });
            socket.disconnect();
            return;
        }

        agentSocket = socket;
        console.log(`[AGENT] ПК подключен (id: ${socket.id})`);

        if (controllerSocket && controllerSocket.connected) {
            controllerSocket.emit('agent_status', { online: true });
        }
    } else if (role === 'controller') {
        if (controllerSocket && controllerSocket.connected) {
            socket.emit('error_msg', { message: 'PC is already controlled by another phone' });
            socket.disconnect();
            return;
        }

        controllerSocket = socket;
        console.log(`[CONTROLLER] Телефон подключен (id: ${socket.id})`);

        socket.emit('agent_status', {
            online: Boolean(agentSocket && agentSocket.connected),
        });
    } else {
        console.log(`[UNKNOWN] Попытка входа с неизвестной ролью: ${role}`);
        socket.disconnect();
        return;
    }

    socket.on('ai:command', (payload) => {
        if (socket.id !== controllerSocket?.id) return;
        if (!agentSocket || !agentSocket.connected) {
            socket.emit('error_msg', { message: 'PC is offline' });
            return;
        }
        console.log('[COMMAND] Телефон -> ПК:', JSON.stringify(payload, null, 2));
        agentSocket.emit('ai:command', payload);
    });

    socket.on('agent_response', (data) => {
        if (socket.id !== agentSocket?.id) return;

        if (controllerSocket && controllerSocket.connected) {
            console.log('[RESPONSE] ПК -> Телефон:', data);
            controllerSocket.emit('agent_response', data);
        }
    });

    socket.on('ai:done', (data) => {
        if (socket.id !== agentSocket?.id) return;

        console.log('[RESPONSE] ПК -> Телефон: ', data)
    })

    socket.on('disconnect', () => {
        if (socket.id === agentSocket?.id) {
            agentSocket = null;
            console.log('[AGENT] ПК отключился');
            if (controllerSocket && controllerSocket.connected) {
                controllerSocket.emit('agent_status', { online: false });
            }
        }

        if (socket.id === controllerSocket?.id) {
            controllerSocket = null;
            console.log('[CONTROLLER] Телефон отключился');
        }
    });
});

export { httpServer };
