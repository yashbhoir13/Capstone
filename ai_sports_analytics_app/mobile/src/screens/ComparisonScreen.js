import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { BarChart } from "react-native-chart-kit";
import { api } from "../api";
import { palette, styles } from "../styles";

const keys = ["matches_played", "average_score", "strike_rate", "fitness_level", "opponent_difficulty"];

export default function ComparisonScreen() {
  const [a, setA] = useState({ matches_played: "40", average_score: "45", strike_rate: "142", fitness_level: "84", opponent_difficulty: "5" });
  const [b, setB] = useState({ matches_played: "30", average_score: "39", strike_rate: "129", fitness_level: "78", opponent_difficulty: "6" });
  const [result, setResult] = useState(null);

  const compare = async () => {
    const payload = {
      player_a: Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Number(v)])),
      player_b: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Number(v)]))
    };
    const { data } = await api.post("/compare/players", payload);
    setResult(data);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Player Comparison</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Player A</Text>
        {keys.map((k) => (
          <TextInput key={`a-${k}`} style={styles.input} value={a[k]} keyboardType="numeric" onChangeText={(v) => setA((p) => ({ ...p, [k]: v }))} />
        ))}
        <Text style={styles.label}>Player B</Text>
        {keys.map((k) => (
          <TextInput key={`b-${k}`} style={styles.input} value={b[k]} keyboardType="numeric" onChangeText={(v) => setB((p) => ({ ...p, [k]: v }))} />
        ))}
        <TouchableOpacity style={styles.button} onPress={compare}>
          <Text style={styles.buttonText}>Compare</Text>
        </TouchableOpacity>
      </View>
      {result && (
        <View style={styles.card}>
          <Text style={styles.resultText}>Likely Better: Player {result.likely_better_player}</Text>
          <BarChart
            width={320}
            height={220}
            fromZero
            chartConfig={{
              backgroundGradientFrom: palette.card,
              backgroundGradientTo: palette.card,
              color: (o = 1) => `rgba(94,243,140,${o})`,
              labelColor: () => "#fff"
            }}
            data={{
              labels: ["A Runs", "B Runs", "A Win%", "B Win%"],
              datasets: [
                {
                  data: [
                    result.player_a_prediction.expected_runs_or_goals,
                    result.player_b_prediction.expected_runs_or_goals,
                    result.player_a_prediction.win_contribution_pct,
                    result.player_b_prediction.win_contribution_pct
                  ]
                }
              ]
            }}
          />
        </View>
      )}
    </ScrollView>
  );
}
