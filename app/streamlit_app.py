from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import streamlit as st

from src.pipeline import predict_customer_behavior, train_end_to_end

st.set_page_config(page_title="Intelligent Customer Behavior Prediction System", layout="wide")
st.title("Intelligent Customer Behavior Prediction System")

st.markdown(
    """
Upload a dataset, train multiple ML models, compare performance, and run predictions
with the best tuned model.
"""
)

uploaded_file = st.file_uploader("Upload CSV dataset", type=["csv"])
target_column = st.text_input("Target column name", value="target")

if uploaded_file is not None and st.button("Train Model Pipeline"):
    raw_df = pd.read_csv(uploaded_file)
    temp_path = Path("data") / "uploaded_dataset.csv"
    temp_path.parent.mkdir(parents=True, exist_ok=True)
    raw_df.to_csv(temp_path, index=False)

    with st.spinner("Training in progress... this may take a few minutes."):
        metadata = train_end_to_end(csv_path=str(temp_path), target_column=target_column)

    st.success("Training completed.")
    st.subheader("Best Model Summary")
    st.json(
        {
            "best_base_model": metadata["best_base_model"],
            "best_hyperparameters": metadata["best_hyperparameters"],
            "tuned_metrics": metadata["tuned_metrics"],
        }
    )

    st.subheader("Artifacts")
    st.write(metadata["artifacts"])

st.subheader("Single Prediction")
input_json = st.text_area(
    "Enter one customer record as JSON",
    value='{"feature_1": 10, "feature_2": 20, "feature_3": 1}',
)

if st.button("Predict Customer Behavior"):
    try:
        input_dict = json.loads(input_json)
        input_df = pd.DataFrame([input_dict])
        prediction = predict_customer_behavior(input_df)
        st.success(f"Predicted class: {prediction[0]}")
    except Exception as exc:
        st.error(f"Prediction failed: {exc}")
