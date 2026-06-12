import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getSettings,
  resetSettings,
  saveTheme,
  saveUsername,
  ThemeMode,
} from "../storage/async-storage";
import {
  createTodo,
  deleteTodo,
  getTodos,
  initDatabase,
  Todo,
  toggleTodo,
  updateTodo,
} from "../storage/sqlite";

const colors = {
  light: {
    background: "#F4F7FB",
    card: "#FFFFFF",
    text: "#182230",
    secondaryText: "#667085",
    border: "#D0D5DD",
    input: "#FFFFFF",
    primary: "#2563EB",
    success: "#12B76A",
    danger: "#D92D20",
    muted: "#EAECF0",
  },
  dark: {
    background: "#101828",
    card: "#1D2939",
    text: "#F9FAFB",
    secondaryText: "#98A2B3",
    border: "#475467",
    input: "#344054",
    primary: "#84ADFF",
    success: "#32D583",
    danger: "#FDA29B",
    muted: "#344054",
  },
};

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [username, setUsername] = useState("");
  const [todoTitle, setTodoTitle] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const palette = colors[theme];
  const completedCount = useMemo(
    () => todos.filter((todo) => todo.is_done === 1).length,
    [todos]
  );

  const refreshTodos = useCallback(async () => {
    setTodos(await getTodos());
  }, []);

  useEffect(() => {
    async function loadApp() {
      try {
        const [settings] = await Promise.all([getSettings(), initDatabase()]);
        setUsername(settings.username);
        setTheme(settings.theme);
        await refreshTodos();
      } catch (error) {
        Alert.alert("Không thể mở dữ liệu", getErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadApp();
  }, [refreshTodos]);

  async function handleSaveUsername() {
    try {
      setIsSaving(true);
      await saveUsername(username.trim());
      setUsername(username.trim());
      Alert.alert("Đã lưu", "Username đã được lưu bằng AsyncStorage.");
    } catch (error) {
      Alert.alert("Lưu thất bại", getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleThemeChange(isDark: boolean) {
    const nextTheme: ThemeMode = isDark ? "dark" : "light";
    setTheme(nextTheme);

    try {
      await saveTheme(nextTheme);
    } catch (error) {
      setTheme(isDark ? "light" : "dark");
      Alert.alert("Lưu theme thất bại", getErrorMessage(error));
    }
  }

  function handleResetSettings() {
    Alert.alert(
      "Reset setting?",
      "Username và theme đã lưu trong AsyncStorage sẽ bị xóa.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            try {
              await resetSettings();
              setUsername("");
              setTheme("light");
            } catch (error) {
              Alert.alert("Reset thất bại", getErrorMessage(error));
            }
          },
        },
      ]
    );
  }

  async function handleAddTodo() {
    const title = todoTitle.trim();
    if (!title) return;

    try {
      setIsSaving(true);
      await createTodo(title);
      setTodoTitle("");
      await refreshTodos();
    } catch (error) {
      Alert.alert("Thêm todo thất bại", getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggle(todo: Todo) {
    try {
      await toggleTodo(todo.id, todo.is_done === 0);
      await refreshTodos();
    } catch (error) {
      Alert.alert("Cập nhật thất bại", getErrorMessage(error));
    }
  }

  function startEditing(todo: Todo) {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
  }

  async function handleUpdateTodo() {
    const title = editingTitle.trim();
    if (editingId === null || !title) return;

    try {
      await updateTodo(editingId, title);
      setEditingId(null);
      setEditingTitle("");
      await refreshTodos();
    } catch (error) {
      Alert.alert("Sửa todo thất bại", getErrorMessage(error));
    }
  }

  function handleDelete(todo: Todo) {
    Alert.alert("Xóa todo?", `\"${todo.title}\" sẽ bị xóa khỏi SQLite.`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteTodo(todo.id);
            await refreshTodos();
          } catch (error) {
            Alert.alert("Xóa thất bại", getErrorMessage(error));
          }
        },
      },
    ]);
  }

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text selectable style={{ color: palette.secondaryText }}>
          Đang đọc dữ liệu offline...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: palette.background }}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 28 },
        ]}
      >
        <View style={styles.heading}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text selectable style={[styles.title, { color: palette.text }]}>
              Todo Offline
            </Text>
            <Text selectable style={{ color: palette.secondaryText }}>
              AsyncStorage + SQLite CRUD Demo
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: palette.muted }]}>
            <Text
              selectable
              style={{ color: palette.text, fontWeight: "700", fontVariant: ["tabular-nums"] }}
            >
              {completedCount}/{todos.length}
            </Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text selectable style={[styles.sectionTitle, { color: palette.text }]}>
            Setting - AsyncStorage
          </Text>
          <Text selectable style={{ color: palette.secondaryText }}>
            Dữ liệu key-value vẫn còn sau khi đóng ứng dụng.
          </Text>

          <TextInput
            accessibilityLabel="Username"
            onChangeText={setUsername}
            placeholder="Nhập tên người dùng"
            placeholderTextColor={palette.secondaryText}
            style={[
              styles.input,
              { backgroundColor: palette.input, borderColor: palette.border, color: palette.text },
            ]}
            value={username}
          />

          <Pressable
            disabled={isSaving}
            onPress={handleSaveUsername}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: palette.primary, opacity: pressed || isSaving ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.primaryButtonText}>Lưu username</Text>
          </Pressable>

          <View style={styles.settingRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text selectable style={[styles.label, { color: palette.text }]}>
                Dark mode
              </Text>
              <Text selectable style={{ color: palette.secondaryText }}>
                Theme hiện tại: {theme}
              </Text>
            </View>
            <Switch value={theme === "dark"} onValueChange={handleThemeChange} />
          </View>

          <Pressable onPress={handleResetSettings} style={styles.textButton}>
            <Text style={{ color: palette.danger, fontWeight: "700" }}>Reset setting</Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text selectable style={[styles.sectionTitle, { color: palette.text }]}>
            Todo - SQLite
          </Text>
          <Text selectable style={{ color: palette.secondaryText }}>
            Mỗi todo được lưu trong bảng todos của database.
          </Text>

          <View style={styles.addRow}>
            <TextInput
              accessibilityLabel="Todo title"
              onChangeText={setTodoTitle}
              onSubmitEditing={handleAddTodo}
              placeholder="Ví dụ: Học SQLite"
              placeholderTextColor={palette.secondaryText}
              returnKeyType="done"
              style={[
                styles.input,
                styles.flexInput,
                { backgroundColor: palette.input, borderColor: palette.border, color: palette.text },
              ]}
              value={todoTitle}
            />
            <Pressable
              disabled={!todoTitle.trim() || isSaving}
              onPress={handleAddTodo}
              style={({ pressed }) => [
                styles.addButton,
                {
                  backgroundColor: palette.primary,
                  opacity: pressed || !todoTitle.trim() || isSaving ? 0.55 : 1,
                },
              ]}
            >
              <Text style={styles.primaryButtonText}>Thêm</Text>
            </Pressable>
          </View>

          {todos.length === 0 ? (
            <View style={[styles.empty, { borderColor: palette.border }]}>
              <Text selectable style={{ color: palette.secondaryText }}>
                Chưa có todo. Hãy thêm công việc đầu tiên.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {todos.map((todo) => {
                const isEditing = editingId === todo.id;
                const isDone = todo.is_done === 1;

                return (
                  <View
                    key={todo.id}
                    style={[styles.todoItem, { backgroundColor: palette.background }]}
                  >
                    {isEditing ? (
                      <>
                        <TextInput
                          autoFocus
                          onChangeText={setEditingTitle}
                          onSubmitEditing={handleUpdateTodo}
                          style={[
                            styles.input,
                            { backgroundColor: palette.input, borderColor: palette.border, color: palette.text },
                          ]}
                          value={editingTitle}
                        />
                        <View style={styles.actions}>
                          <ActionButton color={palette.success} label="Lưu" onPress={handleUpdateTodo} />
                          <ActionButton
                            color={palette.secondaryText}
                            label="Hủy"
                            onPress={() => setEditingId(null)}
                          />
                        </View>
                      </>
                    ) : (
                      <>
                        <Pressable onPress={() => handleToggle(todo)} style={styles.todoMain}>
                          <View
                            style={[
                              styles.checkbox,
                              {
                                backgroundColor: isDone ? palette.success : "transparent",
                                borderColor: isDone ? palette.success : palette.border,
                              },
                            ]}
                          >
                            {isDone && <Text style={styles.checkmark}>✓</Text>}
                          </View>
                          <View style={{ flex: 1, gap: 3 }}>
                            <Text
                              selectable
                              style={[
                                styles.todoTitle,
                                {
                                  color: isDone ? palette.secondaryText : palette.text,
                                  textDecorationLine: isDone ? "line-through" : "none",
                                },
                              ]}
                            >
                              {todo.title}
                            </Text>
                            <Text selectable style={{ color: palette.secondaryText, fontSize: 12 }}>
                              ID #{todo.id} · {formatDate(todo.created_at)}
                            </Text>
                          </View>
                        </Pressable>
                        <View style={styles.actions}>
                          <ActionButton color={palette.primary} label="Sửa" onPress={() => startEditing(todo)} />
                          <ActionButton color={palette.danger} label="Xóa" onPress={() => handleDelete(todo)} />
                        </View>
                      </>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ActionButton({ color, label, onPress }: { color: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.actionButton}>
      <Text style={{ color, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Đã có lỗi không xác định.";
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  content: { paddingHorizontal: 18, gap: 18 },
  heading: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.8 },
  badge: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  card: { borderRadius: 22, padding: 18, gap: 14, boxShadow: "0 8px 24px rgba(16, 24, 40, 0.08)" },
  sectionTitle: { fontSize: 20, fontWeight: "800" },
  label: { fontSize: 16, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  primaryButton: { minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  settingRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 4 },
  textButton: { alignSelf: "flex-start", paddingVertical: 6 },
  addRow: { flexDirection: "row", gap: 10 },
  flexInput: { flex: 1 },
  addButton: { minWidth: 76, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  empty: { borderWidth: 1, borderStyle: "dashed", borderRadius: 14, padding: 20, alignItems: "center" },
  todoItem: { borderRadius: 16, padding: 14, gap: 10 },
  todoMain: { flexDirection: "row", alignItems: "center", gap: 12 },
  checkbox: { width: 25, height: 25, borderWidth: 2, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  checkmark: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  todoTitle: { fontSize: 16, fontWeight: "700" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  actionButton: { paddingHorizontal: 10, paddingVertical: 6 },
});
