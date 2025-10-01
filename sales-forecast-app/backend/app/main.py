
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import pandas as pd
from io import BytesIO
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

app = FastAPI(title="Sales Forecast API", version="1.0.0")

# CORS (allow all for simplicity; restrict in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TrainConfig(BaseModel):
    rows: List[Dict[str, Any]]
    target_col: str = "qty"
    store_col: Optional[str] = None
    sku_col: Optional[str] = None
    date_col: Optional[str] = None
    # optional attributes
    stock_col: Optional[str] = None
    age_col: Optional[str] = None
    gender_col: Optional[str] = None
    family_col: Optional[str] = None
    sole_col: Optional[str] = None

@app.get("/")
def health():
    return {"message": "Backend is running"}

def read_tabular(file_name: str, raw: bytes) -> pd.DataFrame:
    buf = BytesIO(raw)
    try:
        if file_name.lower().endswith(('.xlsx', '.xls')):
            return pd.read_excel(buf)
        elif file_name.lower().endswith('.csv'):
            return pd.read_csv(buf)
        else:
            # try excel as fallback
            return pd.read_excel(buf)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {exc}")

@app.post("/ingest")
async def ingest(
    file: UploadFile = File(...),
    date_col: str = Form(...),
    store_col: str = Form(...),
    sku_col: str = Form(...),
    qty_col: str = Form(...),
    stock_col: str = Form(""),
    age_col: str = Form(""),
    gender_col: str = Form(""),
    family_col: str = Form(""),
    sole_col: str = Form(""),
):
    """
    Accepts an Excel/CSV file and returns parsed rows (records) and the columns used.
    Optional columns are included when present.
    """
    raw = await file.read()
    df = read_tabular(file.filename, raw)

    required = [date_col, store_col, sku_col, qty_col]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing required columns in file: {', '.join(missing)}")

    used = [c for c in [date_col, store_col, sku_col, qty_col, stock_col, age_col, gender_col, family_col, sole_col] if c and c in df.columns]
    df = df[used].copy()

    # convert date to ISO if present
    if date_col in df.columns:
        df[date_col] = pd.to_datetime(df[date_col], errors="coerce").dt.strftime("%Y-%m-%d")

    rows = df.to_dict(orient="records")
    return {"rows": rows, "cols": used}

@app.post("/train")
async def train(cfg: TrainConfig):
    if not cfg.rows:
        raise HTTPException(status_code=400, detail="No rows received")
    df = pd.DataFrame(cfg.rows)

    if cfg.target_col not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{cfg.target_col}' not in data")

    # Basic summary
    total_sold = float(pd.to_numeric(df[cfg.target_col], errors="coerce").fillna(0).sum())
    avg_sales = float(pd.to_numeric(df[cfg.target_col], errors="coerce").fillna(0).mean())

    # Naive 'forecast' for next season: average per period * number of periods * 1.1 uplift
    n_periods = max(1, len(df))
    forecast = int(round(avg_sales * n_periods * 1.1))

    # Grouping examples
    by_store = None
    if cfg.store_col and cfg.store_col in df.columns:
        by_store = (df.groupby(cfg.store_col)[cfg.target_col]
                      .sum()
                      .sort_values(ascending=False)
                      .head(20)
                      .to_dict())

    by_sku = None
    if cfg.sku_col and cfg.sku_col in df.columns:
        by_sku = (df.groupby(cfg.sku_col)[cfg.target_col]
                    .sum()
                    .sort_values(ascending=False)
                    .head(20)
                    .to_dict())

    return {
        "models_trained": 1,
        "summary": {
            "total_sold": int(round(total_sold)),
            "avg_sales": round(avg_sales, 2),
            "forecast_next_season": forecast
        },
        "groups": {
            "by_store": by_store,
            "by_sku": by_sku
        }
    }
