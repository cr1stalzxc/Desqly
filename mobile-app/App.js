import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QrCode, Wifi, WifiOff, Unplug } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import NovaChat from './src/components/NovaChat';
import QrScannerModal from './src/components/QrScannerModal';
import {
  connectToServer,
  disconnectFromServer,
  sendPromptToPc,
} from './src/services/socket';

export default function App() {
  const [serverUrl, setServerUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('http://192.168.100.5:3000');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [status, setStatus] = useState({ connected: false, pcOnline: false });

  useEffect(() => {
    if (!serverUrl) return;
    connectToServer(serverUrl, setStatus);
    return () => disconnectFromServer();
  }, [serverUrl]);

  const handleDisconnect = () => {
    disconnectFromServer();
    setServerUrl('');
    setStatus({ connected: false, pcOnline: false });
  };

  const handlePickTextFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/*'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.length) return null;

    const file = result.assets[0];
    const content = await FileSystem.readAsStringAsync(file.uri);
    const ext = file.name?.endsWith('.json') ? 'json' : 'text';
    return `Файл (${file.name}):\n\`\`\`${ext}\n${content}\n\`\`\``;
  };

  if (scannerOpen) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <QrScannerModal
          onClose={() => setScannerOpen(false)}
          onScanned={(url) => {
            setScannerOpen(false);
            setServerUrl(url);
          }}
        />
      </SafeAreaProvider>
    );
  }

  if (!serverUrl) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={s.root}>
          <StatusBar barStyle="light-content" />
          <View style={s.card}>
            <Text style={s.title}>Desqly</Text>
            <Text style={s.subtitle}>
              Отсканируй QR-код из терминала сервера или введи локальный адрес вручную
            </Text>

            <Pressable onPress={() => setScannerOpen(true)} style={s.primaryBtn}>
              <QrCode color="#F4F8FF" size={22} />
              <Text style={s.primaryBtnText}>Сканировать QR-код</Text>
            </Pressable>

            <View style={s.divider}>
              <View style={s.line} />
              <Text style={s.orText}>или</Text>
              <View style={s.line} />
            </View>

            <TextInput
              style={s.input}
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="http://192.168.1.X:3000"
              placeholderTextColor="#96AAC1"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Pressable
              onPress={() => inputUrl.trim() && setServerUrl(inputUrl.trim())}
              style={s.secondaryBtn}
            >
              <Text style={s.secondaryBtnText}>Подключиться по адресу</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={s.chatContainer}>
        <View style={s.statusBar}>
          <View style={s.statusLeft}>
            {status.pcOnline ? (
              <Wifi color="#4ADE80" size={16} />
            ) : (
              <WifiOff color="#F87171" size={16} />
            )}
            <Text style={s.statusText}>
              {status.pcOnline
                ? 'ПК в сети'
                : status.connected
                  ? 'Хаб онлайн, ПК офлайн'
                  : 'Переподключение...'}
            </Text>
          </View>
          <Pressable onPress={handleDisconnect} style={s.disconnectBtn}>
            <Unplug color="#96AAC1" size={16} />
          </Pressable>
        </View>

        <NovaChat onSend={sendPromptToPc} pickText={handlePickTextFile} />
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E151E',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#172332',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#293B50',
    gap: 16,
  },
  title: { color: '#F4F8FF', fontSize: 32, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#96AAC1', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#247AFF',
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 8,
  },
  primaryBtnText: { color: '#F4F8FF', fontSize: 16, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 },
  line: { flex: 1, height: 1, backgroundColor: '#293B50' },
  orText: { color: '#96AAC1', fontSize: 13 },
  input: {
    backgroundColor: '#0E151E',
    borderWidth: 1,
    borderColor: '#293B50',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#F4F8FF',
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: '#162B45',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#4098FF', fontSize: 15, fontWeight: '600' },
  chatContainer: { flex: 1, backgroundColor: '#0E151E' },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#152131',
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderColor: '#293B50',
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { color: '#F4F8FF', fontSize: 13, fontWeight: '600' },
  disconnectBtn: { padding: 6 },
});
