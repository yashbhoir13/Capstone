import argparse
import json

from src.pipeline import train_end_to_end


def main() -> None:
    parser = argparse.ArgumentParser(description="Train customer behavior prediction system.")
    parser.add_argument("--data_path", type=str, required=True, help="Path to input CSV dataset.")
    parser.add_argument("--target", type=str, required=True, help="Target column name.")
    parser.add_argument("--test_size", type=float, default=0.2, help="Test split ratio.")
    args = parser.parse_args()

    metadata = train_end_to_end(
        csv_path=args.data_path,
        target_column=args.target,
        test_size=args.test_size,
    )
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()
