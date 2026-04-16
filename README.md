# Intelligent Customer Behavior Prediction System

End-to-end Data Science portfolio project for customer behavior prediction with:
- robust preprocessing
- full EDA visualization suite
- feature engineering and selection
- multi-model training and comparison
- hyperparameter tuning and cross-validation
- prediction API function
- optional Streamlit deployment

## Project Structure

```text
project/
│
├── data/
│   └── processed/
├── notebooks/
├── src/
│   ├── __init__.py
│   ├── preprocessing.py
│   ├── feature_engineering.py
│   ├── eda.py
│   ├── model.py
│   ├── evaluation.py
│   └── pipeline.py
├── app/
│   └── streamlit_app.py
├── train.py
├── predict.py
├── requirements.txt
└── README.md
```

## 1) Dataset Handling

You can use CSV datasets from:

- Kaggle: [Telco Customer Churn](https://www.kaggle.com/blastchar/telco-customer-churn)
- UCI Repository: [Bank Marketing](https://archive.ics.uci.edu/ml/datasets/bank+marketing)
- UCI Repository: [Online Shoppers Purchasing Intention](https://archive.ics.uci.edu/ml/datasets/Online+Shoppers+Purchasing+Intention+Dataset)

Place your dataset in `data/` (for example `data/customer_data.csv`).

Dataset is loaded with Pandas in `src/preprocessing.py` through:
- `load_dataset(csv_path)`

## 2) Data Preprocessing

Implemented in `src/preprocessing.py`:
- Missing values handling via `SimpleImputer`
- Duplicate removal via `drop_duplicates()`
- Categorical encoding via `OneHotEncoder`
- Feature scaling via `StandardScaler`
- Outlier detection via:
  - IQR method
  - Z-score method

Main cleaning entry point:
- `clean_dataset(df, config)`

## 3) Exploratory Data Analysis (EDA)

Implemented in `src/eda.py`:
- Correlation matrix heatmap
- Distribution plots
- Pair plot
- Feature importance plot (Random Forest based)

Generated figures are saved in `reports/figures/`.

## 4) Feature Engineering

Implemented in `src/feature_engineering.py`:
- Meaningful derived features (ratios, aggregations)
- Feature selection utilities:
  - `SelectKBest`
  - PCA
  - feature importance ranking helper

## 5) Machine Learning Models

Implemented in `src/model.py`:
- Logistic Regression
- Decision Tree
- Random Forest
- Support Vector Machine
- Gradient Boosting

## 6) Model Evaluation

Implemented in `src/evaluation.py`:
- Accuracy
- Precision
- Recall
- F1 Score
- Confusion Matrix
- ROC Curve (binary classification)

Model comparison table is saved to:
- `reports/metrics/model_comparison.csv`

## 7) Prediction System

Implemented in `src/pipeline.py`:
- `predict_customer_behavior(input_data, model_path="models/best_model.joblib")`

Example:

```python
import pandas as pd
from src.pipeline import predict_customer_behavior

sample = pd.DataFrame([{"age": 35, "monthly_spend": 420, "tenure": 18}])
pred = predict_customer_behavior(sample)
print(pred)
```

## 8) Model Optimization

Implemented in `src/model.py` and orchestrated in `src/pipeline.py`:
- Cross-validation via `cross_val_score`
- Hyperparameter tuning via `GridSearchCV`

Best model and metadata are persisted to:
- `models/best_model.joblib`
- `models/model_metadata.json`

## 9) Deployment (Streamlit)

Simple UI in `app/streamlit_app.py` supports:
- Uploading dataset
- Training full pipeline
- Viewing model outputs
- Running single-record prediction

### Cricket Public Dataset App (Your requested setup)

Use `app/cricket_streamlit_app.py` for cricket with public data from Cricsheet.

Features:
- Auto-download recent cricket CSV dataset from Cricsheet
- Build player-level feature table
- Train separate models for:
  - `win_prediction`
  - `performance_tier`
  - `points_prediction`
  - `injury_risk`
- Predict from JSON player input

## 10) Installation

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

## 11) Run the Project

### Train from CLI

```bash
python train.py --data_path data/customer_data.csv --target target
```

### Predict from CLI

```bash
python predict.py --input_json "{\"age\":35,\"monthly_spend\":420,\"tenure\":18}"
```

### Run Streamlit App

```bash
streamlit run app/streamlit_app.py
```

### Run Cricket App (Public Dataset)

```bash
streamlit run app/cricket_streamlit_app.py
```

## 12) Expected Final Outputs

After training, the project produces:
- best-performing tuned model artifact
- EDA and evaluation visualizations
- model comparison metrics
- prediction-ready API/function and CLI

## Notes for Portfolio Presentation

To make this portfolio-ready:
- add a notebook in `notebooks/` documenting business context and insights
- include problem framing and feature rationale
- include model error analysis and fairness checks
- attach screenshots from Streamlit and metric figures in your portfolio page
