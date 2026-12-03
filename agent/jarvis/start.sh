#!/bin/bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PYTHONUNBUFFERED=1
if [ -f "$DIR/../runtime.env" ]; then set -a; . "$DIR/../runtime.env"; set +a; fi
export JARVIS_PORT=${JARVIS_PORT:-8780}
if [ -d "$HOME/.local/bin" ]; then
    export PATH="$HOME/.local/bin:$PATH"
fi

OS_NAME="$(uname -s)"
if ! command -v git >/dev/null 2>&1; then
    echo "K.R.Y.Z.E.N requires Git." >&2
    exit 1
fi
if [ "$OS_NAME" = "Darwin" ]; then
    if ! command -v sandbox-exec >/dev/null 2>&1; then
        echo "K.R.Y.Z.E.N requires macOS sandbox-exec and Git." >&2
        exit 1
    fi
else
    if ! command -v bwrap >/dev/null 2>&1; then
        echo "K.R.Y.Z.E.N requires Bubblewrap and Git." >&2
        exit 1
    fi
fi

select_python() {
    local candidates=()
    [ -n "${KRYZEN_PYTHON:-}" ] && candidates+=("$KRYZEN_PYTHON")
    for bin_name in python3.14 python3.13 python3.12 python3.11 python3; do
        if command -v "$bin_name" >/dev/null 2>&1; then
            candidates+=("$(command -v "$bin_name")")
        fi
    done
    for uv_py in "$HOME"/.local/share/uv/python/cpython-3.1[1-9]*/bin/python3*; do
        [ -x "$uv_py" ] && candidates+=("$uv_py")
    done
    if command -v uv >/dev/null 2>&1; then
        local uv_found
        uv_found="$(UV_CACHE_DIR=/tmp/uv-cache uv python find '>=3.11' 2>/dev/null || true)"
        [ -n "$uv_found" ] && candidates+=("$uv_found")
    fi
    for extra in /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
        [ -x "$extra" ] && candidates+=("$extra")
    done
    for py in "${candidates[@]}"; do
        if "$py" -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 11) else 1)' >/dev/null 2>&1; then
            echo "$py"
            return 0
        fi
    done
    return 1
}

PYTHON_BIN="$(select_python)" || {
    echo "K.R.Y.Z.E.N requires Python 3.11 or later. Install via: uv python install 3.12" >&2
    exit 1
}

"$PYTHON_BIN" -B "$DIR/bootstrap.py"
echo "Starting K.R.Y.Z.E.N ($PYTHON_BIN on $OS_NAME)..."
exec "$PYTHON_BIN" "$DIR/server.py"
