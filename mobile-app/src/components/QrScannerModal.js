import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';

export default function QrScannerModal({ onClose, onScanned }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  const handleBarCodeScanned = ({ data }) => {
    if (scanned) return;
    if (typeof data === 'string' && data.startsWith('http')) {
      setScanned(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onScanned(data.trim());
    }
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Сканируйте QR из терминала</Text>
        <Pressable onPress={onClose} style={s.closeBtn}>
          <X color="#F4F8FF" size={24} />
        </Pressable>
      </View>

      {!permission ? (
        <View style={s.center}>
          <Text style={s.text}>Запрос доступа к камере...</Text>
        </View>
      ) : !permission.granted ? (
        <View style={s.center}>
          <Text style={s.text}>Нужен доступ к камере для сканирования QR-кода сервера</Text>
          <Pressable onPress={requestPermission} style={s.permBtn}>
            <Text style={s.permBtnText}>Разрешить камеру</Text>
          </Pressable>
        </View>
      ) : (
        <View style={s.cameraBox}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarCodeScanned}
          />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0E151E', paddingTop: 54 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { color: '#F4F8FF', fontSize: 18, fontWeight: '700' },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#172332',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  text: { color: '#96AAC1', fontSize: 16, textAlign: 'center' },
  permBtn: {
    backgroundColor: '#247AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  permBtnText: { color: '#F4F8FF', fontWeight: '700', fontSize: 16 },
  cameraBox: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000',
  },
});
