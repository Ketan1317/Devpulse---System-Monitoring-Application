"""Run bounded, independent HTTP and MySQL availability probes once."""

import json
import logging
import os
import re
import subprocess
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit


class ProbeError(Exception):
    def __init__(self, reason, retryable=False):
        super().__init__(reason)
        self.retryable = retryable


def required(name):
    value = os.environ.get(name)
    if not value:
        raise ValueError(f"Set {name} to a nonempty value")
    return value


def integer(name, default, minimum, maximum):
    value = os.environ.get(name) or str(default)
    if not re.fullmatch(r"[0-9]{1,5}", value) or not minimum <= int(value) <= maximum:
        raise ValueError(f"{name} must be an integer from {minimum} to {maximum}")
    return int(value)


def health_url():
    value = required("KEEP_ALIVE_HEALTH_URL")
    try:
        url = urlsplit(value)
        loopback_http = url.scheme == "http" and url.hostname in {"localhost", "127.0.0.1", "::1"}
        if (url.hostname and url.username is None and not url.query and not url.fragment
                and url.path.endswith("/actuator/health") and not any(c.isspace() for c in value)
                and (url.scheme == "https" or loopback_http)):
            return value
    except ValueError:
        pass
    raise ValueError("KEEP_ALIVE_HEALTH_URL must be an HTTPS /actuator/health URL (HTTP for loopback only)")


def run_command(command, timeout):
    try:
        return subprocess.run(command, capture_output=True, stdin=subprocess.DEVNULL, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise ProbeError("timeout", retryable=True) from None
    except OSError:
        raise ProbeError(f"{command[0]}_could_not_start") from None


def check_http(url, timeout):
    result = run_command([
        "curl", "-q", "--silent", "--globoff", "--proto", "=https,http",
        "--max-time", str(timeout), "--max-filesize", "4096",
        "--header", "Accept: application/json", "--header", "Cache-Control: no-cache",
        "--write-out", "\n%{http_code}\n%header{retry-after}",
        "--url", url,
    ], timeout + 1)
    if result.returncode == 28:
        raise ProbeError("timeout", retryable=True)
    if result.returncode:
        raise ProbeError(f"curl_exit_{result.returncode}", result.returncode in {5, 6, 7, 18, 52, 55, 56})
    body, status, retry_after = result.stdout.rsplit(b"\n", 2)
    code = int(status)
    if code != 200:
        retryable = not retry_after and (code == 408 or 500 <= code <= 599)
        raise ProbeError(f"http_{code}", retryable)
    try:
        health = json.loads(body)
    except (ValueError, RecursionError):
        raise ProbeError("invalid_health_response") from None
    if not isinstance(health, dict) or not isinstance(health.get("status"), str):
        raise ProbeError("invalid_health_response")
    if health["status"] != "UP":
        raise ProbeError("health_status_not_up", retryable=not retry_after)
    return "http_200 health_status=UP"


def mysql_option(value):
    escapes = str.maketrans({"\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b"})
    return '"' + value.translate(escapes) + '"'


def mysql_command(directory, timeout):
    host = required("KEEP_ALIVE_DB_HOST")
    user = required("KEEP_ALIVE_DB_USER")
    password = required("KEEP_ALIVE_DB_PASSWORD")
    port = integer("KEEP_ALIVE_DB_PORT", 3306, 1, 65535)
    ca_file = Path("/etc/ssl/certs/ca-certificates.crt")
    if pem := os.environ.get("KEEP_ALIVE_DB_CA_PEM"):
        ca_file = directory / "mysql-ca.pem"
        ca_file.write_text(pem + "\n", encoding="utf-8")
    if not ca_file.is_file():
        raise ValueError("Set KEEP_ALIVE_DB_CA_PEM when the system CA bundle is unavailable")

    options = directory / "mysql.cnf"
    options.touch(mode=0o600)
    options.write_text(f"[client]\nuser={mysql_option(user)}\npassword={mysql_option(password)}\n", encoding="utf-8")
    return [
        "mysql", f"--defaults-file={options}", "--protocol=TCP", f"--host={host}", f"--port={port}",
        "--ssl-mode=VERIFY_IDENTITY", f"--ssl-ca={ca_file}", f"--connect-timeout={timeout}",
        "--skip-reconnect", "--batch", "--skip-column-names", "--execute=SELECT 1",
    ]


def check_database(command, timeout):
    result = run_command(command, timeout)
    if result.returncode:
        error = re.search(rb"\bERROR (\d+)", result.stderr)
        code = int(error[1]) if error else None
        raise ProbeError(f"mysql_error_{code}" if code else f"mysql_exit_{result.returncode}",
                         code in {1053, 2002, 2003, 2005, 2006, 2013, 2055})
    if result.stdout.strip() != b"1":
        raise ProbeError("unexpected_query_result")
    return "select_1_ok"


def probe(service, check, retries):
    started = time.monotonic()
    for attempt in range(1, retries + 2):
        attempt_started = time.monotonic()
        try:
            result = check()
        except ProbeError as error:
            elapsed = (time.monotonic() - attempt_started) * 1000
            logging.warning("service=%s attempt=%d result=%s response_ms=%.0f", service, attempt, error, elapsed)
            if not error.retryable or attempt > retries:
                break
            delay = 2 ** (attempt - 1)
            logging.info("service=%s retry_in_seconds=%d", service, delay)
            time.sleep(delay)
        else:
            elapsed = (time.monotonic() - attempt_started) * 1000
            logging.info("service=%s attempt=%d availability=up response_ms=%.0f result=%s",
                         service, attempt, elapsed, result)
            return True
    logging.error("service=%s availability=down elapsed_ms=%.0f", service, (time.monotonic() - started) * 1000)
    return False


def main():
    logging.basicConfig(level=logging.INFO, format="%(asctime)sZ %(levelname)s %(message)s")
    logging.Formatter.converter = time.gmtime
    try:
        url = health_url()
        http_timeout = integer("KEEP_ALIVE_HTTP_TIMEOUT_SECONDS", 20, 1, 30)
        db_timeout = integer("KEEP_ALIVE_DB_TIMEOUT_SECONDS", 5, 1, 10)
        retries = integer("KEEP_ALIVE_RETRIES", 2, 0, 2)
        with TemporaryDirectory(prefix="devpulse-keep-alive-") as directory:
            command = mysql_command(Path(directory), db_timeout)
            backend_ok = probe("backend", lambda: check_http(url, http_timeout), retries)
            database_ok = probe("database", lambda: check_database(command, db_timeout), retries)
    except ValueError as error:
        logging.error("configuration_error=%s", error)
        return 2
    except OSError:
        logging.error("configuration_error=could_not_prepare_database_client_files")
        return 2
    return 0 if backend_ok and database_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
