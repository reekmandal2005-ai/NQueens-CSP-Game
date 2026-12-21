const API_URL = "https://nqueens-csp-backend.onrender.com";

const board = document.getElementById("board");
const boardSize = document.getElementById("board-size");
const queenCount = document.getElementById("queen-count");
const gameStatus = document.getElementById("game-status");
const solveBtn = document.getElementById("solve-btn");
const checkBtn = document.getElementById("check-btn");
const resetBtn = document.getElementById("reset-btn");

const animateBtn = document.getElementById("animate-btn");
const pauseBtn = document.getElementById("pause-btn");
const stepBtn = document.getElementById("step-btn");
const animationStatus = document.getElementById("animation-status");
const stepCountDisplay = document.getElementById("step-count");
const cspVariable = document.getElementById("csp-variable");
const cspDecision = document.getElementById("csp-decision");
const cspConstraint = document.getElementById("csp-constraint");
const cspMessage = document.getElementById("csp-message");
const professionalModeBtn = document.getElementById("professional-mode");
const savageModeBtn = document.getElementById("savage-mode");


const backtracksDisplay = document.getElementById("backtracks");
const nodesDisplay = document.getElementById("nodes");

let n = Number(boardSize.value);
let queens = Array(n).fill(-1);
let conflicts = [];

let animationSteps = [];
let animationIndex = 0;
let animationTimer = null;
let isAnimating = false;
let isPaused = false;

// AI personality settings.
let aiPersonality = "professional";
let lastCspStep = null;

// Check whether two queens attack each other.
function isAttacking(row1, col1, row2, col2) {
    return (
        col1 === col2 ||
        Math.abs(row1 - row2) === Math.abs(col1 - col2)
    );
}

// Find all attacking queen pairs.
function findConflicts() {
    const result = [];

    for (let r1 = 0; r1 < n; r1++) {
        if (queens[r1] === -1) continue;

        for (let r2 = r1 + 1; r2 < n; r2++) {
            if (queens[r2] === -1) continue;

            if (isAttacking(r1, queens[r1], r2, queens[r2])) {
                result.push([r1, r2]);
            }
        }
    }

    return result;
}

// Update game status.
function setStatus(message, type = "") {
    gameStatus.textContent = message;
    gameStatus.className = "status " + type;
}

// Render chessboard.
function renderBoard() {
    board.innerHTML = "";
    board.style.setProperty("--size", n);

    conflicts = findConflicts();

    for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
            const cell = document.createElement("button");

            cell.type = "button";
            cell.className = "cell";

            cell.classList.add(
                (row + col) % 2 === 0 ? "light" : "dark"
            );

            cell.setAttribute(
                "aria-label",
                `Row ${row + 1}, column ${col + 1}`
            );

            const isQueen = queens[row] === col;

            if (isQueen) {
                cell.textContent = "♛";
                cell.classList.add("queen");
            }

            const hasConflict = conflicts.some(
                ([r1, r2]) =>
                    (r1 === row || r2 === row) && isQueen
            );

            if (hasConflict) {
                cell.classList.add("conflict");
            }

            cell.addEventListener("click", () => {
                stopAnimation();

                if (queens[row] === col) {
                    queens[row] = -1;
                } else {
                    queens[row] = col;
                }

                updateGame();
            });

            board.appendChild(cell);
        }
    }

    const count = queens.filter(col => col !== -1).length;

    queenCount.textContent = `${count} / ${n} Queens`;
}

// Update board and statistics.
function updateGame() {
    renderBoard();

    backtracksDisplay.textContent = "0";
    nodesDisplay.textContent = "0";

    const count = queens.filter(col => col !== -1).length;

    if (conflicts.length > 0) {
        setStatus(
            `⚠ ${conflicts.length} attacking pair(s) found. Change your queen positions.`,
            "error"
        );
    } else if (count === n) {
        setStatus(
            "All queens are safely placed! Click Check My Solution.",
            "success"
        );
    } else {
        setStatus(
            `Place ${n - count} more queen(s). No conflicts so far.`
        );
    }
}

// Restart the game.
function resetGame() {
    stopAnimation();
    queens = Array(n).fill(-1);
    stepCountDisplay.textContent = "0 / 0";
    animationStatus.textContent = "Board reset. Ready to visualize CSP.";

    backtracksDisplay.textContent = "0";
    nodesDisplay.textContent = "0";

    setStatus("Board reset. Place your queens!");
    renderBoard();
}

// Check player's solution.
function checkSolution() {
    const count = queens.filter(col => col !== -1).length;

    if (count !== n) {
        setStatus(
            `You need to place all ${n} queens. Currently: ${count}.`,
            "error"
        );
        return;
    }

    conflicts = findConflicts();

    if (conflicts.length > 0) {
        setStatus(
            `Incorrect solution! ${conflicts.length} attacking pair(s) found.`,
            "error"
        );
    } else {
        setStatus(
            `🎉 Congratulations! You solved the ${n}-Queens puzzle!`,
            "success"
        );
    }

    renderBoard();
}

// Ask Python AI to solve the puzzle.
async function solveWithAI() {
    stopAnimation();
    solveBtn.disabled = true;
    solveBtn.textContent = "AI is thinking...";

    setStatus("Connecting to the Python CSP solver...");

    try {
        const response = await fetch(`${API_URL}/api/solve`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ n })
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const result = await response.json();

        if (!result.solved) {
            setStatus(
                `No solution exists for a ${n}×${n} board.`,
                "error"
            );
            return;
        }

        // Display the AI solution.
        queens = result.solution;

        backtracksDisplay.textContent = result.backtracks;
        nodesDisplay.textContent = result.nodes_explored;

        renderBoard();

        setStatus(
            `🎉 AI solved the puzzle! ${result.backtracks} backtracks and ${result.nodes_explored} explored placements.`,
            "success"
        );

    } catch (error) {
        console.error(error);

        setStatus(
            "Cannot connect to AI server. Make sure FastAPI is running on port 8000.",
            "error"
        );

    } finally {
        solveBtn.disabled = false;
        solveBtn.textContent = "♛ AI Solve";
    }
}

// Stop the current animation and restore its controls.
function stopAnimation() {
    if (animationTimer !== null) {
        clearInterval(animationTimer);
        animationTimer = null;
    }

    isAnimating = false;
    isPaused = false;

    if (animateBtn) animateBtn.disabled = false;
    if (pauseBtn) {
        pauseBtn.disabled = true;
        pauseBtn.textContent = "⏸ Pause";
    }
    if (stepBtn) stepBtn.disabled = true;
}

// Finish the animation.
function finishAnimation() {
    stopAnimation();
    animationStatus.textContent = "🎉 CSP animation completed! All queens are safely placed.";
    cspVariable.textContent = "All rows assigned";
    cspDecision.textContent = "Solution found!";
    cspConstraint.textContent = "All constraints satisfied";
    cspMessage.textContent =
        "The AI has successfully placed all queens. No two queens share " +
        "a column or diagonal. The CSP solution is complete.";
    setStatus("🎉 AI successfully completed the N-Queens puzzle!", "success");
}

// Explain the current CSP solver decision.
function updateCSPExplanation(step) {
    lastCspStep = step;

    const row = step.row + 1;
    const col = step.col + 1;

    if (aiPersonality === "savage") {
        if (step.action === "place") {
            const messages = [
                "Queen secured her throne! Nobody mess with her. 👑",
                "Legal move! Even the queen approves. 😎",
                "Another queen enters the chat. Stay calm, board! 😂",
                "AI cooking! This position is looking good. 🔥"
            ];

            cspVariable.textContent = `Row ${row}`;
            cspDecision.textContent = `Queen at (${row}, ${col})`;
            cspConstraint.textContent = "No cheating, column and diagonals!";
            cspMessage.textContent =
                messages[Math.floor(Math.random() * messages.length)];
        } else {
            const messages = [
                "Oops! Dead end. Even AI takes an L sometimes. 💀",
                "Wrong move, bro! Time to reverse that decision. 😂",
                "Queen, please step back. This spot is occupied! 👑",
                "Plot twist! That plan failed. Trying another one. 🤖"
            ];

            cspVariable.textContent = `Row ${row}`;
            cspDecision.textContent = `Undo (${row}, ${col})`;
            cspConstraint.textContent = "Dead end detected! 🚧";
            cspMessage.textContent =
                messages[Math.floor(Math.random() * messages.length)];
        }

        return;
    }

    if (step.action === "place") {
        cspVariable.textContent = `Row ${row}`;
        cspDecision.textContent = `Place queen at (${row}, ${col})`;
        cspConstraint.textContent = "Checking column and diagonals";

        cspMessage.textContent =
            `The AI assigns a queen to Row ${row}, Column ${col}. ` +
            "It checks that this position does not share a column or diagonal " +
            "with any previously placed queen.";
    } else {
        cspVariable.textContent = `Row ${row}`;
        cspDecision.textContent = `Remove queen from (${row}, ${col})`;
        cspConstraint.textContent = "Previous branch reached a dead end";

        cspMessage.textContent =
            `The AI cannot complete the current arrangement. ` +
            `It removes the queen from Row ${row}, Column ${col} ` +
            "and returns to try another available choice. This is backtracking.";
    }
}

// Change AI personality instantly.
function setAIPersonality(personality) {
    aiPersonality = personality;

    professionalModeBtn.classList.toggle(
        "active", personality === "professional"
    );
    savageModeBtn.classList.toggle(
        "active", personality === "savage"
    );

    professionalModeBtn.setAttribute(
        "aria-pressed", String(personality === "professional")
    );
    savageModeBtn.setAttribute(
        "aria-pressed", String(personality === "savage")
    );

    if (lastCspStep) {
        updateCSPExplanation(lastCspStep);
    } else if (personality === "savage") {
        cspMessage.textContent =
            "Savage AI activated! Let's put these queens to work. 🔥";
    } else {
        cspMessage.textContent =
            "Professional AI activated. Ready to explain every CSP decision.";
    }
}

// Display one real solver event.

function applyNextAnimationStep() {
    if (animationIndex >= animationSteps.length) {
        finishAnimation();
        return;
    }

    const step = animationSteps[animationIndex];
    updateCSPExplanation(step);

    if (step.action === "place") {
        queens[step.row] = step.col;
        animationStatus.textContent =
            `Placing queen at Row ${step.row + 1}, Column ${step.col + 1}`;
    } else if (step.action === "backtrack") {
        if (queens[step.row] === step.col) {
            queens[step.row] = -1;
        }

        animationStatus.textContent =
            `↩ Backtracking: removing queen from Row ${step.row + 1}, Column ${step.col + 1}`;
    }

    animationIndex++;

    stepCountDisplay.textContent =
        `${animationIndex} / ${animationSteps.length}`;

    renderBoard();

    if (step.action === "backtrack") {
        setStatus("The CSP solver found a dead end and is backtracking.", "error");
    } else {
        setStatus("The CSP solver is testing a queen placement.");
    }

    if (animationIndex >= animationSteps.length) {
        finishAnimation();
    }
}

// Automatically play the solver's recorded steps.
function startAnimationTimer() {
    if (animationTimer !== null) {
        clearInterval(animationTimer);
    }

    animationTimer = setInterval(() => {
        applyNextAnimationStep();
    }, 500);
}

// Fetch and animate the actual Python CSP solution.
async function animateCSP() {
    stopAnimation();

    animateBtn.disabled = true;
    animationStatus.textContent = "Requesting CSP steps from Python...";

    try {
        const response = await fetch(`${API_URL}/api/solve`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ n })
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const result = await response.json();

        if (!result.solved) {
            animationStatus.textContent =
                `No solution exists for a ${n} × ${n} board.`;
            setStatus("No solution exists for this board size.", "error");
            animateBtn.disabled = false;
            return;
        }

        animationSteps = result.steps;
        animationIndex = 0;
        queens = Array(n).fill(-1);

        backtracksDisplay.textContent = result.backtracks;
        nodesDisplay.textContent = result.nodes_explored;
        stepCountDisplay.textContent = `0 / ${animationSteps.length}`;

        renderBoard();

        isAnimating = true;
        isPaused = false;

        pauseBtn.disabled = false;
        stepBtn.disabled = false;
        pauseBtn.textContent = "⏸ Pause";

        animationStatus.textContent =
            `AI found a solution. Showing ${animationSteps.length} recorded CSP steps.`;

        startAnimationTimer();

    } catch (error) {
        console.error(error);

        animationStatus.textContent =
            "Cannot connect to the Python CSP server.";
        setStatus("Check that the backend is running on port 8000.", "error");

        stopAnimation();
    }
}

// Pause or resume automatic playback.
function toggleAnimationPause() {
    if (!isAnimating) return;

    if (!isPaused) {
        if (animationTimer !== null) {
            clearInterval(animationTimer);
            animationTimer = null;
        }

        isPaused = true;
        pauseBtn.textContent = "▶ Resume";
        animationStatus.textContent = "Animation paused. Use Next Step to continue.";
    } else {
        isPaused = false;
        pauseBtn.textContent = "⏸ Pause";
        animationStatus.textContent = "Animation resumed.";
        startAnimationTimer();
    }
}

// Advance exactly one recorded CSP event.
function nextAnimationStep() {
    if (!isAnimating) return;

    if (animationTimer !== null) {
        clearInterval(animationTimer);
        animationTimer = null;
    }

    isPaused = true;
    pauseBtn.textContent = "▶ Resume";

    applyNextAnimationStep();
}

// Change board size.
boardSize.addEventListener("change", () => {
    n = Number(boardSize.value);
    resetGame();
});

// AI personality button events.
professionalModeBtn.addEventListener("click", () => {
    setAIPersonality("professional");
});

savageModeBtn.addEventListener("click", () => {
    setAIPersonality("savage");
});

// Button events.
solveBtn.addEventListener("click", solveWithAI);
animateBtn.addEventListener("click", animateCSP);
pauseBtn.addEventListener("click", toggleAnimationPause);
stepBtn.addEventListener("click", nextAnimationStep);
checkBtn.addEventListener("click", checkSolution);
resetBtn.addEventListener("click", resetGame);

// Initial game.
renderBoard();
