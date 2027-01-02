import { io } from 'socket.io-client';

let socket = null;

export function connectToServer(serverUrl, onStatusChange) {
  if (socket) {
    socket.disconnect();
  }

  socket = io(serverUrl, {
    query: { role: 'controller' },
    transports: ['websocket'],
    autoConnect: false, // Сначала подпишемся на события, потом подключимся
  });

  socket.on('connect', () => {
    onStatusChange((prev) => ({ ...prev, connected: true }));
  });

  socket.on('disconnect', () => {
    onStatusChange({ connected: false, pcOnline: false });
  });

  socket.on('agent_status', (data) => {
    onStatusChange((prev) => ({
      ...prev,
      connected: true,
      pcOnline: Boolean(data?.online),
    }));
  });

  socket.on('error_msg', (err) => {
    console.warn('[Desqly Hub Error]:', err?.message);
  });

  socket.connect();
}

export function disconnectFromServer() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function sendPromptToPc(history) {
  return new Promise((resolve, reject) => {
    if (!socket || !socket.connected) {
      reject(new Error('Нет связи с сервером Desqly'));
      return;
    }

    const requestId = `req-${Date.now()}`;
    let isDone = false;

    const cleanup = () => {
      socket?.off('agent_response', onResponse);
      socket?.off('error_msg', onError);
    };

    const timer = setTimeout(() => {
      if (isDone) return;
      isDone = true;
      cleanup();
      reject(new Error('ПК не ответил вовремя (таймаут 30 сек)'));
    }, 30000);

    const onResponse = (data) => {
      const responseId = data?.id || data?.Id;
      if (responseId && responseId !== requestId) return;

      if (isDone) return;
      isDone = true;
      clearTimeout(timer);
      cleanup();

      if (typeof data?.result === 'string' && data.result.startsWith('done(')) {
        resolve('Запрос отправлен, ожидайте');
        return;
      }

      const text =
        typeof data === 'string'
          ? data
          : data?.answer ||
          data?.Answer ||
          data?.message ||
          data?.result ||
          JSON.stringify(data);

      resolve(text);
    };

    const onError = (err) => {
      if (isDone) return;
      isDone = true;
      clearTimeout(timer);
      cleanup();
      reject(new Error(err?.message || 'Ошибка выполнения на ПК'));
    };

    socket.on('agent_response', onResponse);
    socket.on('error_msg', onError);

    socket.emit('ai:command', {
      id: requestId,
      action: 'AI_PROMPT',
      payload: { messages: history },
    });
  });
}
