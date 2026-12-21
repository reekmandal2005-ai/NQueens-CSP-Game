from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.csp.solver import solve_n_queens

app = FastAPI(
    title="N-Queens CSP Game API",
    description="AI-powered N-Queens game using CSP, MRV and Backtracking",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SolveRequest(BaseModel):
    n: int = Field(default=4, ge=1, le=12)


@app.get("/")
def home():
    return {
        "message": "Welcome to N-Queens CSP Game API",
        "creator": "REEK MANDAL",
        "status": "running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/api/solve")
def solve_game(request: SolveRequest):
    try:
        return solve_n_queens(request.n)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
