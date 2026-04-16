import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { BarChart } from "react-native-chart-kit";
import { api } from "../api";
import { palette, styles } from "../styles";

const chartConfig = {
  backgroundGradientFrom: palette.card,
  backgroundGradientTo: palette.card,
  decimalPlaces: 1,
  color: (opacity = 1) => `rgba(0, 194, 255, ${opacity})`,
  labelColor: () => "#fff"
};

export default function PredictionScreen() {
  const [form, setForm] = useState({
    matches_played: "35",
    average_score: "42",
    strike_rate: "138",
    fitness_level: "80",
    opponent_difficulty: "6"
  });
  const [result, setResult] = useState(null);

  const onPredict = async () => {
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)]));
    const { data } = await api.post("/predict/player", payload);
    setResult(data);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Player Prediction</Text>
      <View style={styles.card}>
        {Object.keys(form).map((key) => (
          <View key={key}>
            <Text style={styles.label}>{key.replaceAll("_", " ")}</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={form[key]}
              onChangeText={(v) => setForm((prev) => ({ ...prev, [key]: v }))}
            />
          </View>
        ))}
        <TouchableOpacity style={styles.button} onPress={onPredict}>
          <Text style={styles.buttonText}>Predict</Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={styles.card}>
          <Text style={styles.resultText}>Expected Runs/Goals: {result.expected_runs_or_goals}</Text>
          <Text style={styles.resultText}>Performance Rating: {result.performance_rating}</Text>
          <Text style={styles.resultText}>Win Contribution: {result.win_contribution_pct}%</Text>
          <BarChart
            width={320}
            height={220}
            chartConfig={chartConfig}
            fromZero
            data={{
              labels: ["Runs", "Win%"],
              datasets: [{ data: [result.expected_runs_or_goals, result.win_contribution_pct] }]
            }}
          />
        </View>
      )}
    </ScrollView>
  );
}
