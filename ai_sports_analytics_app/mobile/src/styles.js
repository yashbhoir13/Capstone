import { StyleSheet } from "react-native";

export const palette = {
  bg: "#0D1321",
  card: "#1D2D44",
  accent: "#00C2FF",
  accent2: "#5EF38C",
  text: "#F0EBD8",
  muted: "#B8C0CC"
};

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg, padding: 14 },
  title: { color: palette.text, fontSize: 24, fontWeight: "700", marginBottom: 10 },
  subtitle: { color: palette.muted, fontSize: 14, marginBottom: 14 },
  card: {
    backgroundColor: palette.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12
  },
  label: { color: palette.text, fontSize: 13, marginBottom: 4 },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10
  },
  button: {
    backgroundColor: palette.accent,
    padding: 12,
    borderRadius: 10,
    alignItems: "center"
  },
  buttonText: { color: "#001219", fontWeight: "700" },
  resultText: { color: palette.text, fontSize: 14, marginBottom: 4 }
});
