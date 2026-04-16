import React, { useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { api } from "../api";
import { styles } from "../styles";

export default function RecommendationScreen() {
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    api.get("/recommendations/top-players?limit=10").then((res) => setPlayers(res.data.players));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Player Recommendation</Text>
      <FlatList
        data={players}
        keyExtractor={(item) => item.player_name}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <Text style={styles.resultText}>
              #{index + 1} {item.player_name}
            </Text>
            <Text style={styles.resultText}>Expected Runs/Goals: {item.expected_runs}</Text>
            <Text style={styles.resultText}>Rating: {item.performance_rating}</Text>
            <Text style={styles.resultText}>Win Contribution: {item.win_contribution_pct}%</Text>
          </View>
        )}
      />
    </View>
  );
}
