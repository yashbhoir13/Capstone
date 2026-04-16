from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

# Ensure project root is on path when running via Streamlit.
PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.cricket_data import DEFAULT_CRICSHEET_ZIP_URL, build_player_dataset_from_zip, download_cricsheet_zip
from src.cricket_multitask import TASKS, predict_task, save_task_model, train_task_model

st.set_page_config(page_title="Cricket Multi-Task Predictor", layout="wide")
st.title("Cricket Multi-Task Prediction App (Public Dataset)")

st.markdown(
    """
This app uses public Cricsheet data and supports:
- win prediction
- performance tier prediction
- fantasy points prediction
- injury risk prediction
"""
)

dataset_source = st.text_input("Cricsheet ZIP URL", value=DEFAULT_CRICSHEET_ZIP_URL)
max_matches = st.slider("Max matches to parse", min_value=20, max_value=200, value=120, step=10)

if st.button("1) Download + Build Player Dataset"):
    with st.spinner("Downloading and preparing dataset..."):
        zip_path = download_cricsheet_zip(url=dataset_source, output_path="data/raw/cricsheet_recent.zip")
        df = build_player_dataset_from_zip(zip_path=zip_path, max_matches=max_matches)
    st.success(f"Prepared dataset with {len(df)} player-match rows.")
    st.dataframe(df.head(20))

st.subheader("2) Train Task Model")
task_key = st.selectbox("Choose prediction task", list(TASKS.keys()))

if st.button("Train Selected Task"):
    dataset_path = Path("data/processed/cricket_player_dataset.csv")
    if not dataset_path.exists():
        st.error("Please build dataset first.")
    else:
        df = pd.read_csv(dataset_path)
        with st.spinner("Training model..."):
            model, metrics = train_task_model(df, task_key=task_key)
            model_path = save_task_model(model, task_key=task_key)
        st.success(f"Model trained and saved: {model_path}")
        st.json(metrics)

st.subheader("3) Predict on New Player Input")
default_payload = {
    "batting_runs": 32,
    "balls_faced": 24,
    "fours": 3,
    "sixes": 1,
    "dismissals": 1,
    "strike_rate": 133.3,
    "balls_bowled": 12,
    "runs_conceded": 20,
    "wickets": 1,
    "economy_rate": 10.0,
    "workload": 36,
    "player_of_match": 0,
    "team": "India",
}

payload_text = st.text_area("Input player features as JSON", value=json.dumps(default_payload))
if st.button("Predict"):
    try:
        payload = json.loads(payload_text)
        input_df = pd.DataFrame([payload])
        pred = predict_task(task_key=task_key, input_df=input_df)
        st.success(f"Prediction for `{task_key}`: {pred[0]}")
    except Exception as exc:
        st.error(f"Prediction failed: {exc}")
