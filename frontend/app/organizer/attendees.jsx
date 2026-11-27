import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { organizerService } from '../../services/endpoints';
import HeaderBar from '../../components/navigation/HeaderBar';
import LuxuryButton from '../../components/common/LuxuryButton';
import EmptyState from '../../components/common/EmptyState';

export default function AttendeesAndScannerScreen() {
  const { eventId } = useLocalSearchParams();
  const [attendees, setAttendees] = useState([]);
  const [summary, setSummary] = useState({ total: 0, checkedIn: 0, pending: 0 });
  const [search, setSearch] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [scanResult, setScanResult] = useState(null); // { valid, message }
  const [scannerOpen, setScannerOpen] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanLock, setScanLock] = useState(false);

  const loadAttendees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizerService.getAttendees(eventId ? { eventId } : {});
      setAttendees(res.attendees || []);
      setSummary(res.summary || { total: 0, checkedIn: 0, pending: 0 });
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadAttendees();
  }, [loadAttendees]);

  const verifyPayload = async (payload) => {
    setVerifying(true);
    try {
      const res = await organizerService.verifyTicket({
        ...payload,
        ...(eventId ? { eventId } : {}),
      });
      setScanResult({ valid: true, message: res.message });
      setManualCode('');
      await loadAttendees();
    } catch (err) {
      setScanResult({
        valid: false,
        message: err.friendlyMessage || err?.response?.data?.message || 'Verification failed.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Camera Permission', 'Camera access is needed to scan QR passes.');
        return;
      }
    }
    setScanLock(false);
    setScannerOpen(true);
  };

  const handleBarcodeScanned = async ({ data }) => {
    if (scanLock) return;
    setScanLock(true);
    setScannerOpen(false);
    if (data && data.startsWith('ESP|')) {
      await verifyPayload({ qrPayload: data });
    } else {
      await verifyPayload({ ticketCode: data });
    }
  };

  const filtered = attendees.filter((a) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      a.holderName?.toLowerCase().includes(q) ||
      a.ticketCode?.toLowerCase().includes(q) ||
      a.event?.title?.toLowerCase().includes(q)
    );
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Guest Registry & Check-In"
        subtitle={`${summary.checkedIn}/${summary.total} Checked In`}
        rightIcon="qr-code-outline"
        onRightPress={openScanner}
      />

      <View style={styles.topPanel}>
        <View style={styles.summaryRow}>
          <View style={styles.sumCard}>
            <Text style={styles.sumNum}>{summary.total}</Text>
            <Text style={styles.sumLbl}>ISSUED</Text>
          </View>
          <View style={styles.sumCard}>
            <Text style={[styles.sumNum, { color: Colors.success }]}>{summary.checkedIn}</Text>
            <Text style={styles.sumLbl}>CHECKED IN</Text>
          </View>
          <View style={styles.sumCard}>
            <Text style={[styles.sumNum, { color: Colors.warmBrown }]}>{summary.pending}</Text>
            <Text style={styles.sumLbl}>AWAITING</Text>
          </View>
        </View>

        {/* Manual / QR Verification Bar */}
        <View style={styles.verifyRow}>
          <TextInput
            value={manualCode}
            onChangeText={setManualCode}
            placeholder="Enter ticket code (e.g. TKT-SEED001)"
            placeholderTextColor="#9A9384"
            autoCapitalize="characters"
            style={styles.codeInput}
          />
          <LuxuryButton
            title="Verify"
            size="sm"
            loading={verifying}
            onPress={() => {
              if (manualCode.trim()) verifyPayload({ ticketCode: manualCode.trim() });
            }}
          />
          <Pressable onPress={openScanner} style={styles.scanBtn}>
            <Ionicons name="scan-outline" size={20} color={Colors.ivory} />
          </Pressable>
        </View>

        {scanResult ? (
          <View
            style={[
              styles.resultBanner,
              scanResult.valid ? styles.resultOk : styles.resultBad,
            ]}
          >
            <Ionicons
              name={scanResult.valid ? 'checkmark-circle' : 'alert-circle'}
              size={18}
              color={scanResult.valid ? Colors.success : Colors.error}
            />
            <Text
              style={[
                styles.resultText,
                { color: scanResult.valid ? Colors.success : Colors.error },
              ]}
            >
              {scanResult.message}
            </Text>
            <Pressable onPress={() => setScanResult(null)}>
              <Ionicons name="close" size={16} color={Colors.textMuted} />
            </Pressable>
          </View>
        ) : null}

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Filter guest list by name, code, or event..."
          placeholderTextColor="#9A9384"
          style={styles.filterInput}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadAttendees}
            tintColor={Colors.forestGreen}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No Attendees Found"
            subtitle="Confirmed guest passes will appear here."
          />
        }
        renderItem={({ item }) => {
          const used = item.status === 'used';
          const cancelled = item.status === 'cancelled';
          return (
            <View style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.guestName}>{item.holderName}</Text>
                <Text style={styles.guestMeta}>
                  {item.ticketCode} · {item.tierName}
                </Text>
                <Text style={styles.guestEvent} numberOfLines={1}>
                  {item.event?.title}
                </Text>
              </View>
              {item.status === 'valid' ? (
                <Pressable
                  onPress={() => verifyPayload({ ticketCode: item.ticketCode })}
                  style={styles.checkBtn}
                >
                  <Text style={styles.checkBtnText}>Check In</Text>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.statusBadge,
                    used && { backgroundColor: Colors.successSoft },
                    cancelled && { backgroundColor: Colors.errorSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      used && { color: Colors.success },
                      cancelled && { color: Colors.error },
                    ]}
                  >
                    {used ? 'VERIFIED' : 'VOID'}
                  </Text>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* Camera QR Scanner Modal */}
      <Modal visible={scannerOpen} animationType="slide">
        <SafeAreaView style={styles.scannerSafe}>
          <View style={styles.scannerHeader}>
            <Text style={styles.scannerTitle}>Scan Guest QR Pass</Text>
            <Pressable onPress={() => setScannerOpen(false)} style={styles.closeScan}>
              <Ionicons name="close" size={22} color={Colors.ivory} />
            </Pressable>
          </View>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScanned}
          >
            <View style={styles.reticleWrap}>
              <View style={styles.reticle} />
              <Text style={styles.reticleHint}>Align EventSphere QR code inside the frame</Text>
            </View>
          </CameraView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  topPanel: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderGold,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sumCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 10,
    alignItems: 'center',
  },
  sumNum: {
    fontFamily: Fonts.serifBold,
    fontSize: 20,
    color: Colors.forestGreen,
  },
  sumLbl: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: Colors.warmBrown,
    marginTop: 2,
  },
  verifyRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  codeInput: {
    flex: 1,
    height: 44,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.textDark,
  },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: Colors.forestGreen,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  resultOk: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.success,
  },
  resultBad: {
    backgroundColor: Colors.errorSoft,
    borderColor: Colors.error,
  },
  resultText: {
    flex: 1,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  filterInput: {
    height: 40,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    color: Colors.textDark,
  },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 14,
    gap: 10,
  },
  guestName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.textDark,
  },
  guestMeta: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.forestGreen,
    marginTop: 2,
  },
  guestEvent: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  checkBtn: {
    backgroundColor: Colors.forestGreen,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.xs,
  },
  checkBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ivory,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
  },
  statusText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  scannerSafe: { flex: 1, backgroundColor: Colors.forestGreen },
  scannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: Colors.forestGreen,
  },
  scannerTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    color: Colors.ivory,
  },
  closeScan: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  reticle: {
    width: 240,
    height: 240,
    borderWidth: 2,
    borderColor: Colors.mutedGold,
    borderRadius: Radius.md,
  },
  reticleHint: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ivory,
    marginTop: 18,
  },
});
