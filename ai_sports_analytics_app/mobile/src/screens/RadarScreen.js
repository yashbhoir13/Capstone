import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import RadarChart from "../components/RadarChart";
import { styles } from "../styles";

const fields = ["matches_played", "average_score", "strike_rate", "fitness_level", "opponent_difficulty"];

function normalize(values) {
  return [
    Math.min(values.matches_played / 180, 1),
    Math.min(values.average_score / 100, 1),
    Math.min(values.strike_rate / 220, 1),
    Math.min(values.fitness_level / 100, 1),
    Math.min(values.opponent_difficulty / 10, 1)
  ];
}

export default function RadarScreen() {
  const [a, setA] = useState({ matches_played: "42", average_score: "48", strike_rate: "146", fitness_level: "86", opponent_difficulty: "4" });
  const [b, setB] = useState({ matches_played: "30", average_score: "41", strike_rate: "130", fitness_level: "79", opponent_difficulty: "6" });
  const [show, setShow] = useState(false);

  const av = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Number(v)]));
  const bv = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Number(v)]));

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Radar Comparison</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Player A Inputs</Text>
        {fields.map((k) => (
          <TextInput key={`a-${k}`} style={styles.input} keyboardType="numeric" value={a[k]} onChangeText={(v) => setA((p) => ({ ...p, [k]: v }))} />
        ))}
        <Text style={styles.label}>Player B Inputs</Text>
        {fields.map((k) => (
          <TextInput key={`b-${k}`} style={styles.input} keyboardType="numeric" value={b[k]} onChangeText={(v) => setB((p) => ({ ...p, [k]: v }))} />
        ))}
        <TouchableOpacity style={styles.button} onPress={() => setShow(true)}>
          <Text style={styles.buttonText}>Show Radar</Text>
        </TouchableOpacity>
      </View>
      {show && (
        <>
          <View style={styles.card}>
            <Text style={styles.resultText}>Player A Radar</Text>
            <RadarChart values={normalize(av)} labels={["Matches", "Avg", "SR", "Fitness", "Opp"]} color="#00C2FF" />
          </View>
          <View style={styles.card}>
            <Text style={styles.resultText}>Player B Radar</Text>
            <RadarChart values={normalize(bv)} labels={["Matches", "Avg", "SR", "Fitness", "Opp"]} color="#5EF38C" />
          </View>
        </>
      )}
    </ScrollView>
  );
}
