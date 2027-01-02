import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Menu,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowUpRight,
  Search,
  MessageSquare,
  Monitor,
  FolderSearch,
  Terminal,
  Cpu,
  Paperclip,
} from "lucide-react-native";

const cards = [
  ["Управление ПК", Monitor, "Поставь громкость на 50% и "],
  ["Поиск файлов", FolderSearch, "Найди на рабочем столе файл "],
  ["Запуск программ", Terminal, "Запусти на компьютере "],
  ["Статус системы", Cpu, "Проверь нагрузку на процессор и память"],
];

const blue = "#4098FF",
  white = "#F4F8FF",
  muted = "#96AAC1";

function Logo({ size = 26 }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {["#A6E5FF", "#66C9FF", "#399AFF", "#2573FF", "#387EFF", "#66B5FF"].map(
        (color, i) => (
          <View
            key={color}
            style={{
              position: "absolute",
              width: size,
              height: size,
              alignItems: "center",
              transform: [{ rotate: `${i * 60}deg` }],
            }}
          >
            <View
              style={{
                width: size * 0.2,
                height: size * 0.4,
                borderRadius: size,
                backgroundColor: color,
              }}
            />
          </View>
        )
      )}
    </View>
  );
}

function Answer({ value }) {
  return (
    <View style={{ gap: 14 }}>
      <View style={s.row}>
        <Logo />
        <Text style={s.bold}>Desqly AI</Text>
      </View>
      {value.split(String.fromCharCode(96).repeat(3)).map((part, i) =>
        i % 2 ? (
          <ScrollView horizontal key={i} style={s.code}>
            <Text
              selectable
              style={[
                s.text,
                {
                  fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
                  fontSize: 13,
                  color: "#B5D9FF",
                  padding: 14,
                },
              ]}
            >
              {part.trim()}
            </Text>
          </ScrollView>
        ) : part.trim() ? (
          <Text selectable key={i} style={s.text}>
            {part.trim()}
          </Text>
        ) : null
      )}
    </View>
  );
}

const demo = "Деморежим (функция onSend не передана). Пример ответа от ПК:\n```text\nГромкость установлена на 50%.\nАктивные процессы в норме.\n```";


export default function NovaChat({ onSend, pickText }) {
  const [threads, setThreads] = useState([]);
  const [id, select] = useState(0),
    [history, show] = useState(false);
  const [query, search] = useState(""),
    [draft, edit] = useState("");
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const scroll = useRef(null),
    input = useRef(null);
  const messages = threads.find((t) => t.id === id)?.messages ?? [];
  const today = new Date().toDateString();

  function open(next) {
    select(next);
    show(false);
    search("");
    fail("");
    if (next !== id || !next) edit("");
  }

  async function send() {
    if (!draft.trim() || busy) return;
    const question = draft.trim();
    const list = [...messages, { role: "user", content: question }];
    const current = id || Date.now();
    select(current);
    wait(true);
    edit("");
    fail("");
    setThreads((prev) => [
      { id: current, date: today, messages: list },
      ...prev.filter((t) => t.id !== current),
    ]);
    try {
      const answer = onSend ? await onSend(list) : demo;
      if (!answer?.trim()) throw Error();
      setThreads((prev) =>
        prev.map((t) =>
          t.id === current
            ? {
                ...t,
                messages: [
                  ...list,
                  { role: "assistant", content: answer },
                ],
              }
            : t
        )
      );
    } catch (err) {
      setThreads((prev) =>
        prev
          .filter((t) => t.id !== current || messages.length > 0)
          .map((t) => (t.id === current ? { ...t, messages } : t))
      );
      edit(question);
      fail(err?.message || "Не удалось получить ответ от ПК. Отправьте ещё раз.");
    } finally {
      wait(false);
    }
  }

  return (
    <SafeAreaView style={s.root} edges={["bottom", "left", "right"]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={s.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            s.row,
            {
              justifyContent: "space-between",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderColor: "#293B50",
            },
          ]}
        >
          <Pressable
            accessibilityLabel={history ? "Назад" : "История"}
            style={s.btn}
            onPress={() => show(!history)}
          >
            {history ? <ChevronLeft color={white} /> : <Menu color={white} />}
          </Pressable>
          <View style={s.row}>
            {!history && <Logo />}
            <Text style={[s.bold, { fontSize: 20 }]}>
              {history ? "История" : "Desqly"}
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Новый чат"
            onPress={() => open(0)}
            style={[s.btn, { backgroundColor: "#162B45" }]}
          >
            <Plus color={blue} />
          </Pressable>
        </View>
        {history ? (
          <ScrollView keyboardShouldPersistTaps="handled">
            <View
              style={[
                s.row,
                s.panel,
                { marginVertical: 24, paddingHorizontal: 14 },
              ]}
            >
              <Search color={muted} size={20} />
              <TextInput
                style={[s.text, { flex: 1, minHeight: 50 }]}
                placeholder="Поиск по чатам"
                placeholderTextColor={muted}
                value={query}
                onChangeText={search}
              />
            </View>
            {!threads.some((t) =>
              t.messages[0].content.toLowerCase().includes(query.toLowerCase())
            ) && (
              <Text style={s.text}>
                {threads.length
                  ? "Чаты не найдены"
                  : "Здесь появятся ваши чаты"}
              </Text>
            )}
            {["СЕГОДНЯ", "РАНЕЕ"].map((title, i) => {
              const rows = threads.filter(
                (t) =>
                  (t.date === today) === (i === 0) &&
                  t.messages[0].content
                    .toLowerCase()
                    .includes(query.toLowerCase())
              );
              return rows.length ? (
                <View key={title}>
                  <Text style={{ color: muted, marginVertical: 16 }}>
                    {title}
                  </Text>
                  {rows.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => open(t.id)}
                      style={[
                        s.row,
                        {
                          padding: 16,
                          minHeight: 64,
                          borderRadius: 14,
                          backgroundColor:
                            t.id === id ? "#162B45" : "transparent",
                        },
                      ]}
                    >
                      <MessageSquare color={blue} size={20} />
                      <Text numberOfLines={1} style={[s.text, { flex: 1 }]}>
                        {t.messages[0].content}
                      </Text>
                      <ChevronRight color={muted} size={18} />
                    </Pressable>
                  ))}
                </View>
              ) : null;
            })}
          </ScrollView>
        ) : (
          <>
            <ScrollView
              key={id}
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() =>
                messages.length && scroll.current?.scrollToEnd()
              }
              contentContainerStyle={{
                flexGrow: 1,
                paddingVertical: 24,
                gap: 24,
              }}
            >
              {!messages.length ? (
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      padding: 30,
                      backgroundColor: "#14273F",
                      borderRadius: 90,
                    }}
                  >
                    <Logo size={80} />
                  </View>
                  <Text style={[s.bold, { fontSize: 35, marginTop: 24 }]}>
                    Чем помочь?
                  </Text>
                  <Text
                    style={{
                      color: muted,
                      marginTop: 12,
                      fontSize: 15,
                      textAlign: "center",
                    }}
                  >
                    Выберите команду для ПК или напишите запрос
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      width: "100%",
                      marginTop: 44,
                      rowGap: 10,
                    }}
                  >
                    {cards.map(([label, Icon, prompt]) => (
                      <Pressable
                        key={label}
                        onPress={() => {
                          edit(prompt);
                          input.current?.focus();
                        }}
                        style={[
                          s.panel,
                          {
                            width: "48.6%",
                            minHeight: 98,
                            padding: 14,
                            justifyContent: "space-between",
                          },
                        ]}
                      >
                        <View
                          style={[s.row, { justifyContent: "space-between" }]}
                        >
                          <Icon color={blue} />
                          <ArrowUpRight color={muted} size={18} />
                        </View>
                        <Text style={[s.bold, { fontSize: 15 }]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : (
                messages.map((m, i) =>
                  m.role === "user" ? (
                    <View key={i} style={s.bubble}>
                      <Text selectable style={s.text}>
                        {m.content}
                      </Text>
                    </View>
                  ) : (
                    <Answer key={i} value={m.content} />
                  )
                )
              )}
              {busy &&
                messages.length > 0 &&
                messages[messages.length - 1].role === "user" && (
                  <ActivityIndicator color={blue} />
                )}
            </ScrollView>
            {!!error && (
              <Text style={{ color: "#FFACAC", marginBottom: 6 }}>{error}</Text>
            )}
            <View
              style={[
                s.panel,
                {
                  padding: 10,
                  borderColor: "#355579",
                  backgroundColor: "#152131",
                  marginBottom: 8,
                  borderRadius: 21,
                },
              ]}
            >
              <TextInput
                multiline
                editable={!busy}
                ref={input}
                value={draft}
                onChangeText={edit}
                placeholder="Команда для ПК..."
                placeholderTextColor={muted}
                style={[
                  s.text,
                  { minHeight: 40, maxHeight: 120, paddingHorizontal: 6 },
                ]}
              />
              <View style={[s.row, { justifyContent: "space-between" }]}>
                {pickText ? (
                  <Pressable
                    style={s.btn}
                    accessibilityLabel="Вставить текст файла"
                    disabled={busy}
                    onPress={async () => {
                      try {
                        const text = await pickText();
                        if (text)
                          edit((old) => [old, text].filter(Boolean).join("\n"));
                      } catch {
                        fail("Не удалось открыть файл");
                      }
                    }}
                  >
                    <Paperclip color={muted} />
                  </Pressable>
                ) : (
                  <View />
                )}
                <Pressable
                  accessibilityLabel="Отправить"
                  disabled={busy || !draft.trim()}
                  onPress={send}
                  style={[s.btn, { backgroundColor: "#247AFF" }]}
                >
                  <ArrowUp color={white} />
                </Pressable>
              </View>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0E151E", paddingHorizontal: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  btn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  panel: {
    borderRadius: 16,
    backgroundColor: "#172332",
    borderWidth: 1,
    borderColor: "#293B50",
  },
  code: {
    backgroundColor: "#0A1018",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#293B50",
  },
  text: { color: white, fontSize: 16, lineHeight: 24 },
  bold: { color: white, fontSize: 17, fontWeight: "700" },
  bubble: {
    backgroundColor: "#19447B",
    alignSelf: "flex-end",
    maxWidth: "84%",
    padding: 16,
    borderRadius: 18,
  },
});
