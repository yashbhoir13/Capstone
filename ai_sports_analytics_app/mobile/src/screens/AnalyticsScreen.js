import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { api } from "../api";
import { palette, styles } from "../styles";

export default function AnalyticsScreen() {
  const [playerName, setPlayerName] = useState("Player_12");
  const [trend, setTrend] = useState(null);

  const fetchTrend = async () => {
    const { data } = await api.get(`/analytics/trend/${playerName}`);
    setTrend(data);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Performance Analytics</Text>
      <View style={styles.card}>
        <TextInput style={styles.input} value={playerName} onChangeText={setPlayerName} />
        <TouchableOpacity style={styles.button} onPress={fetchTrend}>
          <Text style={styles.buttonText}>Load Trend</Text>
        </TouchableOpacity>
      </View>
      {trend && (
        <>
          <View style={styles.card}>
            <Text style={styles.resultText}>Runs/Goals Per Match Trend</Text>
            <LineChart
              width={320}
              height={220}
              data={{
                labels: trend.match_numbers.slice(0, 10).map((n) => String(n)),
                datasets: [{ data: trend.runs_or_goals_trend.slice(0, 10) }]
              }}
              chartConfig={{
                backgroundGradientFrom: palette.card,
                backgroundGradientTo: palette.card,
                color: (o = 1) => `rgba(0,194,255,${o})`,
                labelColor: () => "#fff"
              }}
            />
          </View>
          <View style={styles.card}>
            <Text style={styles.resultText}>Player Rating Trend</Text>
            <LineChart
              width={320}
              height={220}
              data={{
                labels: trend.match_numbers.slice(0, 10).map((n) => String(n)),
                datasets: [{ data: trend.rating_trend.slice(0, 10) }]
              }}
              chartConfig={{
                backgroundGradientFrom: palette.card,
                backgroundGradientTo: palette.card,
                color: (o = 1) => `rgba(94,243,140,${o})`,
                labelColor: () => "#fff"
              }}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}
