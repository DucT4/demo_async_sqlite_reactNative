import AsyncStorage from "@react-native-async-storage/async-storage";

const USERNAME_KEY = "username";
const THEME_KEY = "theme";

export type ThemeMode = "light" | "dark";

export type AppSettings = {
  username: string;
  theme: ThemeMode;
};

const DEFAULT_SETTINGS: AppSettings = {
  username: "",
  theme: "light",
};

export async function getSettings(): Promise<AppSettings> {
  const values = await AsyncStorage.multiGet([USERNAME_KEY, THEME_KEY]);
  const settings = Object.fromEntries(values);

  return {
    username: settings[USERNAME_KEY] ?? DEFAULT_SETTINGS.username,
    theme: settings[THEME_KEY] === "dark" ? "dark" : "light",
  };
}

export async function saveUsername(username: string): Promise<void> {
  await AsyncStorage.setItem(USERNAME_KEY, username);
}

export async function saveTheme(theme: ThemeMode): Promise<void> {
  await AsyncStorage.setItem(THEME_KEY, theme);
}

export async function resetSettings(): Promise<void> {
  await AsyncStorage.multiRemove([USERNAME_KEY, THEME_KEY]);
}
