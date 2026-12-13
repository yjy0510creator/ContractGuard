import re
import threading
import time
from collections import defaultdict

_lock = threading.Lock()
_counters: dict[tuple[str, str, str], int] = defaultdict(int)
_latency_sum: dict[str, float] = defaultdict(float)


def normalize_path(path: str) -> str:
    path = re.sub(r"/contracts/\d+", "/contracts/{id}", path)
    path = re.sub(r"/job/[a-f0-9]+", "/job/{job_id}", path)
    return path


def record(method: str, path: str, status: int, seconds: float) -> None:
    key = (method, normalize_path(path), str(status))
    with _lock:
        _counters[key] += 1
        _latency_sum[key[1]] += seconds


def render() -> str:
    lines = [
        "# HELP contractguard_http_requests_total Total HTTP requests.",
        "# TYPE contractguard_http_requests_total counter",
    ]
    with _lock:
        for (method, path, status), value in sorted(_counters.items()):
            lines.append(
                f'contractguard_http_requests_total{{method="{method}",path="{path}",status="{status}"}} {value}'
            )
        lines.extend(
            [
                "# HELP contractguard_http_request_duration_seconds_sum Total request time.",
                "# TYPE contractguard_http_request_duration_seconds_sum counter",
            ]
        )
        for path, value in sorted(_latency_sum.items()):
            lines.append(
                f'contractguard_http_request_duration_seconds_sum{{path="{path}"}} {value:.6f}'
            )
        lines.extend(
            [
                "# HELP contractguard_http_requests_in_flight Current in-flight requests.",
                "# TYPE contractguard_http_requests_in_flight gauge",
                "contractguard_http_requests_in_flight 0",
                f"# generated_at {int(time.time())}",
            ]
        )
    return "\n".join(lines) + "\n"
