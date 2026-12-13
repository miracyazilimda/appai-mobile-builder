import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { deleteApiKey, getApiKey, saveApiKey } from './src/apiKeyStorage';
import { generateAppDesign } from './src/gemini';

type Tab = 'Prompt' | 'Preview' | 'Build';

const suggestions = [
  'Fitness takip uygulaması',
  'AI müşteri destek asistanı',
  'Restoran sipariş uygulaması',
];

const starterFiles = [
  { name: 'App.tsx', detail: 'Ana ekran ve navigasyon' },
  { name: 'theme.ts', detail: 'Renkler ve tipografi' },
  { name: 'api.ts', detail: 'Yapay zekâ servisi' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Prompt');
  const [prompt, setPrompt] = useState('');
  const [brief, setBrief] = useState(
    'Yapay zekâ destekli bir mobil uygulama tasarımı'
  );
  const [generated, setGenerated] = useState(false);
  const [modal, setModal] = useState<'android' | 'ios' | 'settings' | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyError, setApiKeyError] = useState('');
  const [apiKeyBusy, setApiKeyBusy] = useState(false);
  const [design, setDesign] = useState('');
  const [generationError, setGenerationError] = useState('');
  const [generating, setGenerating] = useState(false);

  const wordCount = useMemo(() => prompt.trim().split(/\s+/).filter(Boolean).length, [prompt]);

  useEffect(() => {
    getApiKey()
      .then(setApiKey)
      .catch((error: unknown) => {
        setApiKeyError(error instanceof Error ? error.message : 'API anahtarı okunamadı.');
      });
  }, []);

  const storeApiKey = async () => {
    const newKey = apiKeyInput.trim();
    if (!newKey) {
      setApiKeyError('Google AI Studio API anahtarını gir.');
      return;
    }
    setApiKeyBusy(true);
    setApiKeyError('');
    try {
      await saveApiKey(newKey);
      setApiKey(newKey);
      setApiKeyInput('');
      setModal(null);
    } catch (error) {
      setApiKeyError(error instanceof Error ? error.message : 'API anahtarı kaydedilemedi.');
    } finally {
      setApiKeyBusy(false);
    }
  };

  const removeApiKey = async () => {
    setApiKeyBusy(true);
    setApiKeyError('');
    try {
      await deleteApiKey();
      setApiKey(null);
      setApiKeyInput('');
    } catch (error) {
      setApiKeyError(error instanceof Error ? error.message : 'API anahtarı silinemedi.');
    } finally {
      setApiKeyBusy(false);
    }
  };

  const generate = async () => {
    if (!prompt.trim()) return;
    if (!apiKey) {
      setApiKeyError('Taslak oluşturmak için önce Gemini API anahtarını ekle.');
      setModal('settings');
      return;
    }
    setGenerating(true);
    setGenerationError('');
    try {
      const generatedDesign = await generateAppDesign(apiKey, prompt.trim());
      setDesign(generatedDesign);
      setBrief(prompt.trim());
      setGenerated(true);
      setTab('Preview');
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Gemini isteği başarısız oldu.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoMark}>A</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.brand}>AppAI</Text>
            <Text style={styles.subtitle}>AI uygulama tasarımcısı</Text>
          </View>
          <Pressable
            style={styles.settingsButton}
            accessibilityLabel="Gemini API ayarları"
            onPress={() => {
              setApiKeyError('');
              setModal('settings');
            }}
          >
            <Text style={styles.settingsButtonText}>⚙</Text>
          </Pressable>
          <View style={[styles.status, !apiKey && styles.statusMissing]}>
            <View style={[styles.statusDot, !apiKey && styles.statusDotMissing]} />
            <Text style={[styles.statusText, !apiKey && styles.statusTextMissing]}>
              {apiKey ? 'Gemini hazır' : 'API anahtarı'}
            </Text>
          </View>
        </View>

        <View style={styles.tabs}>
          {(['Prompt', 'Preview', 'Build'] as Tab[]).map((item) => (
            <Pressable
              key={item}
              style={[styles.tab, tab === item && styles.tabActive]}
              onPress={() => setTab(item)}
            >
              <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>
                {item === 'Prompt' ? 'Fikir' : item === 'Preview' ? 'Önizleme' : 'Derle'}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'Prompt' && (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>YENİ PROJE</Text>
              <Text style={styles.title}>Ne inşa etmek istiyorsun?</Text>
              <Text style={styles.description}>
                Fikirini anlat; AppAI ekranları, akışı ve yapı taşlarını tasarlayacak.
              </Text>
            </View>

            <View style={styles.promptCard}>
              <TextInput
                style={styles.input}
                multiline
                value={prompt}
                onChangeText={setPrompt}
                placeholder="Örneğin: Kullanıcıların egzersiz planı oluşturduğu, ilerleme grafiği ve AI koçu olan bir sağlık uygulaması..."
                placeholderTextColor="#9BA3AF"
                textAlignVertical="top"
              />
              <View style={styles.inputFooter}>
                <Text style={styles.wordCount}>{wordCount} kelime</Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.generate,
                    (!prompt.trim() || generating || pressed) && styles.generatePressed,
                  ]}
                  onPress={generate}
                  disabled={!prompt.trim() || generating}
                >
                  {generating ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.generateText}>Gemini ile tasarla →</Text>
                  )}
                </Pressable>
              </View>
            </View>
            {generationError ? <Text style={styles.errorText}>{generationError}</Text> : null}
            {!apiKey && (
              <Pressable
                style={styles.apiHint}
                onPress={() => {
                  setApiKeyError('');
                  setModal('settings');
                }}
              >
                <Text style={styles.apiHintText}>Gemini API anahtarı ekleyerek başla →</Text>
              </Pressable>
            )}

            <Text style={styles.sectionTitle}>Başlangıç örnekleri</Text>
            <View style={styles.suggestions}>
              {suggestions.map((item) => (
                <Pressable
                  key={item}
                  style={styles.chip}
                  onPress={() => setPrompt(item)}
                >
                  <Text style={styles.chipText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}

        {tab === 'Preview' && (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.projectHead}>
              <View>
                <Text style={styles.eyebrow}>PROJE TASLAĞI</Text>
                <Text style={styles.projectTitle}>AI Studio</Text>
              </View>
              <View style={styles.autoBadge}>
                <Text style={styles.autoBadgeText}>AI</Text>
              </View>
            </View>

            {generated ? (
              <View style={styles.responseCard}>
                <View style={styles.responseHead}>
                  <View style={styles.responseIcon}>
                    <Text style={styles.responseIconText}>✦</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.responseTitle}>Gemini tasarım yanıtı</Text>
                    <Text style={styles.responseSubtitle}>Ürün fikir taslağı</Text>
                  </View>
                </View>
                <ScrollView
                  style={styles.responseScroll}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                >
                  <Text selectable style={styles.responseText}>{design}</Text>
                </ScrollView>
              </View>
            ) : (
              <View style={styles.summaryCard}>
                <Text style={styles.sectionTitle}>Uygulama amacı</Text>
                <Text style={styles.summaryText}>{brief}</Text>
              </View>
            )}

            <View style={styles.phoneFrame}>
              <View style={styles.phoneBar}>
                <Text style={styles.phoneTime}>9:41</Text>
                <Text style={styles.phoneSignal}>● ● ●</Text>
              </View>
              <View style={styles.mockScreen}>
                <Text style={styles.mockKicker}>BUGÜN</Text>
                <Text style={styles.mockTitle}>
                  Merhaba!{'\n'}Harika bir gün.
                </Text>
                <View style={styles.mockCard}>
                  <View style={styles.mockIcon}>
                    <Text style={styles.mockIconText}>✦</Text>
                  </View>
                  <Text style={styles.mockCardTitle}>Akıllı öneri</Text>
                  <Text style={styles.mockCardText}>
                    Hedeflerine göre kişiselleştirilmiş plan
                  </Text>
                </View>
                <View style={styles.mockRow}>
                  <View style={styles.mockMetric}>
                    <Text style={styles.mockMetricValue}>82%</Text>
                    <Text style={styles.mockMetricLabel}>İlerleme</Text>
                  </View>
                  <View style={styles.mockMetric}>
                    <Text style={styles.mockMetricValue}>12</Text>
                    <Text style={styles.mockMetricLabel}>Görev</Text>
                  </View>
                </View>
              </View>
            </View>

          </ScrollView>
        )}

        {tab === 'Build' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.eyebrow}>DERLEME</Text>
            <Text style={styles.title}>Mobil paketleri hazırla</Text>
            <Text style={styles.description}>
              React Native + Expo ile Android ve iOS için üretilebilir bir proje yapısı.
            </Text>

            <View style={styles.fileCard}>
              <Text style={styles.sectionTitle}>Oluşturulan dosyalar</Text>
              {starterFiles.map((file) => (
                <View key={file.name} style={styles.fileRow}>
                  <View style={styles.fileIcon}>
                    <Text style={styles.fileIconText}>‹›</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fileName}>{file.name}</Text>
                    <Text style={styles.fileDetail}>{file.detail}</Text>
                  </View>
                  <Text style={styles.check}>✓</Text>
                </View>
              ))}
            </View>

            <View style={styles.buildGrid}>
              <Pressable style={styles.buildCard} onPress={() => setModal('android')}>
                <View style={[styles.platformIcon, { backgroundColor: '#E6F7EC' }]}>
                  <Text style={[styles.platformIconText, { color: '#21864A' }]}>▶</Text>
                </View>
                <Text style={styles.platformTitle}>Android</Text>
                <Text style={styles.platformFormat}>APK</Text>
              </Pressable>
              <Pressable style={styles.buildCard} onPress={() => setModal('ios')}>
                <View style={[styles.platformIcon, { backgroundColor: '#EDF2FF' }]}>
                  <Text style={[styles.platformIconText, { color: '#4D63C6' }]}>●</Text>
                </View>
                <Text style={styles.platformTitle}>iOS</Text>
                <Text style={styles.platformFormat}>IPA</Text>
              </Pressable>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <Modal visible={modal !== null} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setModal(null)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <View style={styles.modalHandle} />
            {modal === 'settings' ? (
              <>
                <Text style={styles.modalTitle}>Gemini API anahtarı</Text>
                <Text style={styles.modalText}>
                  Google AI Studio’dan aldığın anahtarı ekle. Anahtar bu cihazda şifreli saklanır ve Google’a istek gönderirken kullanılır.
                </Text>
                <Text style={styles.apiKeyHelp}>API anahtarı: aistudio.google.com/apikey</Text>
                <TextInput
                  style={styles.apiKeyInput}
                  value={apiKeyInput}
                  onChangeText={setApiKeyInput}
                  placeholder={apiKey ? 'Kayıtlı anahtar var · değiştirmek için yeni anahtar gir' : 'AIza...'}
                  placeholderTextColor="#9BA3AF"
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                  textContentType="password"
                />
                {apiKey ? (
                  <Text style={styles.savedKeyText}>✓ Gemini API anahtarı bu cihazda kayıtlı</Text>
                ) : null}
                {apiKeyError ? <Text style={styles.errorText}>{apiKeyError}</Text> : null}
                <Pressable
                  style={[styles.modalButton, apiKeyBusy && styles.generatePressed]}
                  onPress={storeApiKey}
                  disabled={apiKeyBusy}
                >
                  {apiKeyBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalButtonText}>Güvenli kaydet</Text>
                  )}
                </Pressable>
                {apiKey ? (
                  <Pressable
                    style={styles.removeKeyButton}
                    onPress={removeApiKey}
                    disabled={apiKeyBusy}
                  >
                    <Text style={styles.removeKeyText}>Kayıtlı anahtarı sil</Text>
                  </Pressable>
                ) : null}
              </>
            ) : (
              <>
            <Text style={styles.modalTitle}>
              {modal === 'android' ? 'Android APK oluştur' : 'iOS IPA oluştur'}
            </Text>
            <Text style={styles.modalText}>
              {modal === 'android'
                ? 'Projeyi terminalde derleyerek APK paketi oluşturabilirsin.'
                : 'IPA oluşturmak için macOS, Apple Developer hesabı ve imzalama sertifikası gerekir.'}
            </Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>
                {modal === 'android'
                  ? 'npx eas build --platform android --profile preview'
                  : 'npx eas build --platform ios --profile preview'}
              </Text>
            </View>
            <Pressable style={styles.modalButton} onPress={() => setModal(null)}>
              <Text style={styles.modalButtonText}>Tamam</Text>
            </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  root: { flex: 1 },
  header: {
    height: 74,
    paddingHorizontal: 20,
    alignItems: 'center',
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ECEEF2',
    backgroundColor: '#FFFFFF',
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#181A20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logoMark: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  brand: { color: '#17191F', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { color: '#8B919C', fontSize: 12, marginTop: 2 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8F3',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusMissing: { backgroundColor: '#FFF5E8' },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#42A968', marginRight: 6 },
  statusDotMissing: { backgroundColor: '#E39A35' },
  statusText: { color: '#3E7E56', fontSize: 12, fontWeight: '700' },
  statusTextMissing: { color: '#9A6624' },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  settingsButtonText: { color: '#535963', fontSize: 18 },
  tabs: {
    height: 54,
    paddingHorizontal: 18,
    paddingTop: 8,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: '#25272D' },
  tabText: { color: '#9AA0AA', fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#25272D' },
  content: { padding: 20, paddingBottom: 40 },
  hero: { marginBottom: 18 },
  eyebrow: {
    color: '#777F8C',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  title: { color: '#17191F', fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  description: { color: '#747B87', fontSize: 15, lineHeight: 22, marginTop: 8 },
  promptCard: {
    height: 210,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
  },
  input: { flex: 1, color: '#24272D', fontSize: 15, lineHeight: 22 },
  inputFooter: { height: 52, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  wordCount: { color: '#AAAEB6', fontSize: 12, marginBottom: 10 },
  generate: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#202329',
    alignItems: 'center',
    justifyContent: 'center',
  },
  generatePressed: { opacity: 0.5 },
  generateText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  errorText: {
    color: '#B53A3A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  apiHint: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingVertical: 8,
  },
  apiHintText: { color: '#4D63C6', fontSize: 13, fontWeight: '700' },
  sectionTitle: { color: '#272A30', fontSize: 14, fontWeight: '800', marginBottom: 10 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: '#E3E5E9',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  chipText: { color: '#656C77', fontSize: 12, fontWeight: '600' },
  projectHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  projectTitle: { color: '#17191F', fontSize: 26, fontWeight: '800' },
  autoBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAE8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoBadgeText: { color: '#645CC8', fontWeight: '900' },
  phoneFrame: {
    alignSelf: 'center',
    width: 260,
    height: 420,
    borderRadius: 34,
    backgroundColor: '#17191F',
    padding: 8,
  },
  phoneBar: {
    height: 30,
    paddingHorizontal: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  phoneTime: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  phoneSignal: { color: '#FFFFFF', fontSize: 7 },
  mockScreen: {
    flex: 1,
    backgroundColor: '#F8F9FB',
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    padding: 18,
  },
  mockKicker: { color: '#9DA3AD', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  mockTitle: { color: '#202329', fontSize: 24, fontWeight: '800', marginTop: 8, lineHeight: 29 },
  mockCard: {
    marginTop: 18,
    height: 150,
    borderRadius: 18,
    backgroundColor: '#24272D',
    padding: 16,
  },
  mockIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockIconText: { color: '#24272D', fontSize: 18 },
  mockCardTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 14 },
  mockCardText: { color: '#BEC2C9', fontSize: 11, marginTop: 5 },
  mockRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  mockMetric: {
    flex: 1,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockMetricValue: { color: '#25282E', fontSize: 18, fontWeight: '900' },
  mockMetricLabel: { color: '#9AA0A9', fontSize: 9, marginTop: 3 },
  responseCard: {
    width: '100%',
    maxHeight: 300,
    marginBottom: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDE2EC',
    padding: 16,
  },
  responseHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  responseIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#25272D',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  responseIconText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  responseTitle: { color: '#25272D', fontSize: 14, fontWeight: '800' },
  responseSubtitle: { color: '#979DA7', fontSize: 11, marginTop: 2 },
  responseScroll: { maxHeight: 220 },
  responseText: { color: '#424750', fontSize: 13, lineHeight: 21 },
  summaryCard: {
    marginTop: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8EAEE',
    padding: 16,
  },
  summaryText: { color: '#686F7A', fontSize: 13, lineHeight: 20 },
  readyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  readyDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4BAD70', marginRight: 7 },
  readyText: { color: '#4B8061', fontSize: 12, fontWeight: '700' },
  fileCard: {
    marginTop: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8EAEE',
    padding: 16,
  },
  fileRow: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F1F3',
  },
  fileIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F1F3F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  fileIconText: { color: '#747B86', fontSize: 11, fontWeight: '800' },
  fileName: { color: '#30343A', fontSize: 13, fontWeight: '800' },
  fileDetail: { color: '#9A9FA8', fontSize: 11, marginTop: 2 },
  check: { color: '#4AA36A', fontSize: 16, fontWeight: '900' },
  buildGrid: { flexDirection: 'row', gap: 12, marginTop: 12 },
  buildCard: {
    flex: 1,
    height: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8EAEE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformIconText: { fontSize: 17, fontWeight: '900' },
  platformTitle: { color: '#30343A', fontSize: 15, fontWeight: '800', marginTop: 10 },
  platformFormat: { color: '#9AA0A9', fontSize: 11, marginTop: 3 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,22,26,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9DCE2',
    alignSelf: 'center',
    marginBottom: 18,
  },
  modalTitle: { color: '#22252A', fontSize: 20, fontWeight: '800' },
  modalText: { color: '#777F8A', fontSize: 14, lineHeight: 21, marginTop: 8 },
  apiKeyHelp: { color: '#4D63C6', fontSize: 12, fontWeight: '700', marginTop: 10 },
  apiKeyInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#E1E4E9',
    borderRadius: 11,
    paddingHorizontal: 13,
    color: '#30343A',
    fontSize: 14,
    marginTop: 16,
  },
  savedKeyText: { color: '#43885C', fontSize: 12, fontWeight: '700', marginTop: 10 },
  removeKeyButton: { alignItems: 'center', paddingVertical: 13 },
  removeKeyText: { color: '#B53A3A', fontSize: 13, fontWeight: '700' },
  codeBox: {
    backgroundColor: '#F1F3F6',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  codeText: { color: '#474B52', fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  modalButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#202329',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  modalButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
