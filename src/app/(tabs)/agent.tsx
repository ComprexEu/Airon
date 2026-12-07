import { Ionicons } from '@expo/vector-icons';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, TextInputInstance, View } from 'react-native';
import { ThemedTextInput } from '@/components/ThemedTextInput';
import { AppText } from '@/components/AppText';
import { ProposalCard } from '@/components/ProposalCard';
import { Screen } from '@/components/Screen';
import { showError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeContext';

const STARTER_QUESTIONS = [
  'How is my training going?',
  'Why is my progress stalling and what should I change?',
  'Make me a new plan',
];

type Message = { id: string; role: 'user' | 'assistant'; content: string; proposal_id: string | null };

export default function AgentScreen() {
  const t = useTheme();
  const { prompt } = useLocalSearchParams<{ prompt?: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<TextInputInstance>(null);

  const load = useCallback(async () => {
    // the newest 100 messages, shown oldest first
    const { data, error } = await supabase
      .from('agent_messages')
      .select('id, role, content, proposal_id')
      .order('created_at', { ascending: false })
      .order('role', { ascending: true }) // same time (older messages): the question goes before the answer
      .limit(100);
    if (error) return showError(error, 'Could not load the chat');
    setMessages(data.reverse() as Message[]);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Put the question passed from the Progress screen into the input
  // (updated during render when a new prompt arrives, no useEffect needed)
  const [shownPrompt, setShownPrompt] = useState<string | undefined>(undefined);
  if (prompt !== shownPrompt) {
    setShownPrompt(prompt);
    if (prompt) setInput(prompt);
  }

  /** Sends the typed text, or `preset` when a starter question is tapped. */
  async function send(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || thinking) return;
    setInput('');
    // also clear the native field: on Android the keyboard can put back the word it was still suggesting
    inputRef.current?.clear();
    // show the message "optimistically" right away, before the server answers
    setMessages((prev) => [...prev, { id: `tmp-${Date.now()}`, role: 'user', content: text, proposal_id: null }]);
    setThinking(true);

    const { error } = await supabase.functions.invoke('agent', { body: { message: text } });
    setThinking(false);

    if (error) {
      let msg = 'Could not reach the agent. Check your connection and try again.';
      if (error instanceof FunctionsHttpError) {
        const body = await error.context.json().catch(() => null); // message from the function, e.g. about the limit
        if (body?.error) msg = body.error;
      }
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: 'assistant', content: msg, proposal_id: null }]);
      setInput(text); // the text goes back into the input so it doesn't have to be retyped (NF-05)
      return;
    }
    load(); // fetch the saved messages together with any proposal
  }

  const canSend = !thinking && input.trim() !== '';

  return (
    <Screen
      scroll={false}
      title="Agent"
      subtitle={thinking ? 'typing…' : 'your training coach'}
      right={
        <Pressable onPress={() => router.push('/agent-settings')} hitSlop={10}
          accessibilityRole="button" accessibilityLabel="Agent settings">
          <Ionicons name="options-outline" size={22} color={t.muted} />
        </Pressable>
      }
    >
      {/* 'padding' on both systems: Android apps are edge-to-edge, so the window no longer shrinks for the keyboard */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingVertical: 8, gap: 10 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<StarterQuestions onAsk={send} />}
          renderItem={({ item }) => <MessageBubble message={item} />}
          ListFooterComponent={thinking ? <TypingBubble /> : undefined}
        />

        <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', borderRadius: 24, backgroundColor: t.surface,
            paddingLeft: 16, paddingRight: 5, paddingVertical: 5 }}>
            <ThemedTextInput
              ref={inputRef}
              value={input}
              onChangeText={setInput}
              placeholder="Message the agent…"
              placeholderTextColor={t.muted}
              accessibilityLabel="Message"
              multiline
              maxLength={2000}
              style={{ flex: 1, minHeight: 38, maxHeight: 120, paddingTop: 9, paddingBottom: 9, paddingRight: 8,
                color: t.text, fontFamily: 'Inter_400Regular', fontSize: 15 }}
            />
            <Pressable onPress={() => send()} disabled={!canSend}
              accessibilityRole="button" accessibilityLabel="Send"
              style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.accent,
                alignItems: 'center', justifyContent: 'center', opacity: canSend ? 1 : 0.4 }}>
              <Ionicons name="arrow-up" size={20} color={t.onAccent} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function StarterQuestions({ onAsk }: { onAsk: (question: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 12, paddingHorizontal: 4 }}>
      <AppText muted style={{ textAlign: 'center' }}>
        Ask about your plan, your progress or an exercise, or ask for a new plan.
      </AppText>
      {STARTER_QUESTIONS.map((question) => (
        <Pressable key={question} onPress={() => onAsk(question)} accessibilityRole="button"
          style={({ pressed }) => ({ padding: 14, borderRadius: 14, backgroundColor: t.surface,
            opacity: pressed ? 0.6 : 1 })}>
          <AppText variant="small">{question}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const t = useTheme();
  const isMine = message.role === 'user';
  return (
    <View style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', maxWidth: '85%', gap: 8 }}>
      <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18,
        borderBottomRightRadius: isMine ? 6 : 18, borderBottomLeftRadius: isMine ? 18 : 6,
        backgroundColor: isMine ? t.accent : t.surface }}>
        <AppText style={{ color: isMine ? t.onAccent : t.text, lineHeight: 21 }}>{message.content}</AppText>
      </View>
      {message.proposal_id && <ProposalCard proposalId={message.proposal_id} />}
    </View>
  );
}

function TypingBubble() {
  const t = useTheme();
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18,
      borderBottomLeftRadius: 6, backgroundColor: t.surface }}>
      <AppText muted>•••</AppText>
    </View>
  );
}
