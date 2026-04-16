import argparse
import json

import pandas as pd

from src.pipeline import predict_customer_behavior


def main() -> None:
    parser = argparse.ArgumentParser(description="Run prediction with trained customer behavior model.")
    parser.add_argument("--model_path", type=str, default="models/best_model.joblib", help="Path to model artifact.")
    parser.add_argument("--input_json", type=str, required=True, help="JSON string for one input row.")
    args = parser.parse_args()

    input_dict = json.loads(args.input_json)
    input_df = pd.DataFrame([input_dict])
    prediction = predict_customer_behavior(input_df, model_path=args.model_path)
    print({"prediction": prediction.tolist()})


if __name__ == "__main__":
    main()
