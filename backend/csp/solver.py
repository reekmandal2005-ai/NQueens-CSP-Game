def is_safe(row, col, queens):
    """Check column and diagonal constraints."""
    for other_row, other_col in queens.items():
        if other_col == col:
            return False

        if abs(row - other_row) == abs(col - other_col):
            return False

    return True


def get_conflicts(row, col, queens):
    """Explain why a column cannot be used."""
    conflicts = []

    for other_row, other_col in queens.items():
        if other_col == col:
            conflicts.append({
                "type": "column",
                "with_row": other_row,
                "with_col": other_col
            })

        elif abs(row - other_row) == abs(col - other_col):
            conflicts.append({
                "type": "diagonal",
                "with_row": other_row,
                "with_col": other_col
            })

    return conflicts


def solve_n_queens(n):
    """Solve N-Queens using CSP, MRV and backtracking."""

    if not isinstance(n, int) or isinstance(n, bool) or n < 1 or n > 12:
        raise ValueError("Board size must be between 1 and 12.")

    queens = {}
    steps = []
    backtracks = 0
    nodes_explored = 0

    def backtrack():
        nonlocal backtracks, nodes_explored

        if len(queens) == n:
            return True

        # Calculate domains for every unassigned row.
        mrv_domains = []

        for row in range(n):
            if row in queens:
                continue

            domain = [
                col for col in range(n)
                if is_safe(row, col, queens)
            ]

            mrv_domains.append({
                "row": row,
                "domain": domain,
                "domain_size": len(domain)
            })

        # MRV: choose the row with the smallest domain.
        selected = min(
            mrv_domains,
            key=lambda item: item["domain_size"]
        )

        best_row = selected["row"]
        best_domain = selected["domain"]

        # No valid position: backtrack.
        if not best_domain:
            return False

        # Explain rejected positions for the selected row.
        rejected = []

        for col in range(n):
            if col not in best_domain:
                rejected.append({
                    "col": col,
                    "conflicts": get_conflicts(best_row, col, queens)
                })

        # Try each valid position.
        for col in best_domain:
            nodes_explored += 1
            queens[best_row] = col

            steps.append({
                "action": "place",
                "row": best_row,
                "col": col,
                "domain": best_domain.copy(),
                "mrv_domains": mrv_domains.copy(),
                "rejected": rejected.copy(),
                "candidate_count": len(best_domain),
                "reason": (
                    "MRV selected this row because it has "
                    "the fewest available positions."
                )
            })

            if backtrack():
                return True

            del queens[best_row]
            backtracks += 1

            steps.append({
                "action": "backtrack",
                "row": best_row,
                "col": col,
                "domain": best_domain.copy(),
                "mrv_domains": mrv_domains.copy(),
                "rejected": rejected.copy(),
                "candidate_count": len(best_domain),
                "reason": (
                    "This choice led to a dead end. "
                    "The AI removes the queen and tries another position."
                )
            })

        return False

    solved = backtrack()

    solution = (
        [queens[row] for row in range(n)]
        if solved else None
    )

    return {
        "solved": solved,
        "n": n,
        "solution": solution,
        "backtracks": backtracks,
        "nodes_explored": nodes_explored,
        "steps": steps
    }
