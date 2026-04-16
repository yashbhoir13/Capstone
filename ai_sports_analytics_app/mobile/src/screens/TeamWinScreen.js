import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { PieChart } from "react-native-chart-kit";
import { api } from "../api";
import { palette, styles } from "../styles";

const fields = [
  "team_a_strength",
  "team_b_strength",
  "team_a_form",
  "team_b_form",
  "team_a_avg_fitness",
  "team_b_avg_fitness"
];

export default function TeamWinScreen() {
  const [form, setForm] = useState({
    team_a_strength: "82",
    team_b_strength: "75",
    team_a_form: "78",
    team_b_form: "73",
    team_a_avg_fitness: "86",
    team_b_avg_fitness: "80"
  });
  const [result, setResult] = useState(null);

  const predict = async () => {
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)]));
    const { data } = await api.post("/predict/team-win", payload);
    setResult(data);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Team Winning Probability</Text>
      <View style={styles.card}>
        {fields.map((k) => (
          <TextInput key={k} style={styles.input} keyboardType="numeric" value={form[k]} onChangeText={(v) => setForm((p) => ({ ...p, [k]: v }))} />
        ))}
        <TouchableOpacity style={styles.button} onPress={predict}>
          <Text style={styles.buttonText}>Predict Winner</Text>
        </TouchableOpacity>
      </View>
      {result && (
        <View style={styles.card}>
          <Text style={styles.resultText}>Predicted Winner: {result.predicted_winner}</Text>
          <PieChart
            data={[
              { name: "Team A", probability: result.team_a_win_probability, color: "#00C2FF", legendFontColor: "#fff", legendFontSize: 13 },
              { name: "Team B", probability: result.team_b_win_probability, color: "#5EF38C", legendFontColor: "#fff", legendFontSize: 13 }
            ]}
            width={320}
            height={220}
            accessor="probability"
            backgroundColor="transparent"
            chartConfig={{ color: () => palette.text }}
            paddingLeft="20"
          />
        </View>
      )}
    </ScrollView>
  );
}
