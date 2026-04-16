import React from "react";
import { Text, View } from "react-native";
import { styles } from "../styles";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>AI Sports Analytics</Text>
      <Text style={styles.subtitle}>Player Performance Prediction App</Text>
      <View style={styles.card}>
        <Text style={styles.resultText}>- Player Prediction</Text>
        <Text style={styles.resultText}>- Player Comparison</Text>
        <Text style={styles.resultText}>- Team Win Prediction</Text>
        <Text style={styles.resultText}>- Performance Analytics</Text>
        <Text style={styles.resultText}>- Player Recommendation</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.resultText}>
          Modern sports-themed dashboard with ML-powered insights for coaches and analysts.
        </Text>
      </View>
    </View>
  );
}
