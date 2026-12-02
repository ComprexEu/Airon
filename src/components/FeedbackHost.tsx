import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmRequest, connectFeedback, Toast, ToastType } from '@/lib/feedback';
import { Theme } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeContext';

/** Mounted once in the root layout; shows the toasts and confirm dialogs requested by any screen. */
export function FeedbackHost() {
  const [currentToast, setCurrentToast] = useState<Toast | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);

  useEffect(() => connectFeedback({ onToast: setCurrentToast, onConfirm: setConfirmRequest }), []);

  function answerConfirm(isConfirmed: boolean) {
    confirmRequest?.resolve(isConfirmed);
    setConfirmRequest(null);
  }

  return (
    <>
      {currentToast && <ToastView key={currentToast.id} toast={currentToast} onHide={() => setCurrentToast(null)} />}
      <ConfirmDialog request={confirmRequest} onAnswer={answerConfirm} />
    </>
  );
}

// ---------- Toast ----------

const TOAST_ICONS: Record<ToastType, React.ComponentProps<typeof Ionicons>['name']> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

/** Errors stay longer, because they usually tell the user what to do. */
const toastDuration = (type: ToastType) => (type === 'error' ? 5000 : 3000);
const toastIconColor = (type: ToastType, t: Theme) => (type === 'error' ? t.danger : t.accent);

function ToastView({ toast, onHide }: { toast: Toast; onHide: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const visibility = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(visibility, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 4 }).start();
    const timer = setTimeout(hide, toastDuration(toast.type));
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function hide() {
    Animated.timing(visibility, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => onHide());
  }

  const slideIn = visibility.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 1000,
        opacity: visibility, transform: [{ translateY: slideIn }] }}>
      <Pressable onPress={hide} accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16,
          backgroundColor: t.surface, borderWidth: 1, borderColor: t.line,
          shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <Ionicons name={TOAST_ICONS[toast.type]} size={22} color={toastIconColor(toast.type, t)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 15, color: t.text }}>{toast.title}</Text>
          {toast.message ? (
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: t.muted }}>{toast.message}</Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ---------- Confirm dialog ----------

function ConfirmDialog({ request, onAnswer }: {
  request: ConfirmRequest | null;
  onAnswer: (isConfirmed: boolean) => void;
}) {
  const t = useTheme();
  const isDestructive = request?.isDestructive ?? false;
  const buttonText = { fontFamily: 'Inter_600SemiBold', fontSize: 16 };

  return (
    <Modal visible={request !== null} transparent animationType="fade" statusBarTranslucent
      onRequestClose={() => onAnswer(false)}>
      <Pressable onPress={() => onAnswer(false)}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 28 }}>
        {/* an inner Pressable, so a tap on the card does not count as a tap on the backdrop */}
        <Pressable style={{ borderRadius: 20, padding: 20, gap: 8, backgroundColor: t.surface }}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 18, color: t.text }}>{request?.title}</Text>
          {request?.message ? (
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, color: t.muted }}>
              {request.message}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={() => onAnswer(false)} accessibilityRole="button"
              style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: t.line,
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={[buttonText, { color: t.text }]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => onAnswer(true)} accessibilityRole="button"
              style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 14,
                backgroundColor: isDestructive ? t.danger : t.accent,
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={[buttonText, { color: isDestructive ? t.bg : t.onAccent }]}>
                {request?.confirmText ?? 'OK'}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
