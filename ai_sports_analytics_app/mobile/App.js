import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import HomeScreen from "./src/screens/HomeScreen";
import PredictionScreen from "./src/screens/PredictionScreen";
import ComparisonScreen from "./src/screens/ComparisonScreen";
import TeamWinScreen from "./src/screens/TeamWinScreen";
import AnalyticsScreen from "./src/screens/AnalyticsScreen";
import RecommendationScreen from "./src/screens/RecommendationScreen";
import RadarScreen from "./src/screens/RadarScreen";

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: false
          }}
        >
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Predict" component={PredictionScreen} />
          <Tab.Screen name="Compare" component={ComparisonScreen} />
          <Tab.Screen name="Radar" component={RadarScreen} />
          <Tab.Screen name="Team Win" component={TeamWinScreen} />
          <Tab.Screen name="Analytics" component={AnalyticsScreen} />
          <Tab.Screen name="Recommend" component={RecommendationScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
