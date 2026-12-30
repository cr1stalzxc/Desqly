import os from 'node:os';
import qrcode from 'qrcode-terminal';

/**
 * Находит локальный IPv4-адрес компьютера в домашней/офисной сети (Wi-Fi или Ethernet),
 * отсеивая внутренний localhost (127.0.0.1) и виртуальные адаптеры (Docker/WSL).
 */
export function getLocalIp() {
    const interfaces = os.networkInterfaces();
    const candidates = [];

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Нам нужен только внешний IPv4 адрес
            if (iface.family === 'IPv4' && !iface.internal) {
                candidates.push(iface.address);
            }
        }
    }

    // В первую очередь ищем стандартные адреса домашних роутеров (192.168.x.x или 10.x.x.x)
    const localNetworkIp = candidates.find(
        (ip) => ip.startsWith('192.168.') || ip.startsWith('10.')
    );

    // Если нашли — возвращаем его, иначе берем первый доступный или localhost
    return localNetworkIp || candidates[0] || 'localhost';
}

/**
 * Выводит в терминал адрес сервера и компактный QR-код для сканирования с телефона
 */
export function printConnectionInfo(port) {
    const ip = getLocalIp();
    const url = `http://${ip}:${port}`;

    console.log('\n=========================================');
    console.log(`Desqly Hub запущен!`);
    console.log(`Адрес для подключения: ${url}`);
    console.log('Отсканируй QR-код через приложение Desqly:');
    console.log('=========================================\n');

    // small: true делает QR-код компактным, чтобы он не «ломался» в консоли
    qrcode.generate(url, { small: true });
}
