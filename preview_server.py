import argparse
from datetime import date
import json
import os
from pathlib import Path
import re
from threading import Lock
from time import monotonic, sleep
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


API_BASE = "https://api.my-doc.kz/api/"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class GatewayError(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status = status
        self.code = code


class MyDocGateway:
    def __init__(self):
        self.opener = build_opener(NoRedirect())
        self.lock = Lock()
        self.next_request = 0
        self.cache = {}

    def read(self, endpoint, params=None):
        token = os.environ.get("MYDOC_API_TOKEN")
        if not token:
            raise GatewayError(503, "not_configured")

        query = urlencode(params or {})
        key = (endpoint, query)
        if not self.lock.acquire(timeout=8):
            raise GatewayError(503, "busy")
        try:
            now = monotonic()
            cached = self.cache.get(key)
            if cached and now < cached[0]:
                return cached[1]

            sleep(max(0, self.next_request - now))
            self.next_request = monotonic() + 2.1
            request = Request(API_BASE + endpoint + ("?" + query if query else ""),
                              headers={"Authorization": token, "Accept": "application/json"})
            try:
                with self.opener.open(request, timeout=12) as response:
                    payload = json.load(response)
            except HTTPError as exc:
                if exc.code == 429:
                    retry = exc.headers.get("Retry-After", "")
                    self.next_request = max(self.next_request, monotonic() + (int(retry) if retry.isdecimal() else 5))
                    raise GatewayError(503, "busy") from None
                raise GatewayError(502, "upstream_unavailable") from None
            except (URLError, TimeoutError, ValueError):
                raise GatewayError(502, "upstream_unavailable") from None

            if not isinstance(payload, dict) or payload.get("IsSuccess") is not True:
                raise GatewayError(502, "upstream_unavailable")

            data = payload.get("Data")
            if len(self.cache) >= 256:
                self.cache.clear()
            self.cache[key] = (monotonic() + (180 if endpoint == "branches" else 20), data)
            return data
        finally:
            self.lock.release()

    def branches(self):
        return project_rows(self.read("branches"), ("id", "name"))

    def services(self, branch_id):
        data = self.read("bookingservices", {"branch_id": branch_id})
        return project_rows(data.get("services") if isinstance(data, dict) else None, ("id", "name"))

    def staff(self, branch_id, service_id):
        data = self.read("bookingstaff", {"branch_id": branch_id, "service_ids": service_id})
        return project_rows(data, ("id", "fullname", "position"))

    def route(self, path, query):
        if path == "branches":
            if query:
                raise GatewayError(400, "invalid_request")
            return self.branches()
        fields = {
            "services": ("branch_id",),
            "staff": ("branch_id", "service_id"),
            "availability": ("branch_id", "service_id", "staff_id"),
        }
        if path not in fields:
            raise GatewayError(404, "not_found")

        selected = {}
        allowed = set(fields[path]) | ({"date"} if path == "availability" else set())
        if query.keys() - allowed:
            raise GatewayError(400, "invalid_request")
        for field in fields[path]:
            values = query.get(field, [])
            if len(values) != 1 or not re.fullmatch(r"[1-9][0-9]{0,9}", values[0]):
                raise GatewayError(400, "invalid_request")
            selected[field] = int(values[0])
        params = {"branch_id": selected["branch_id"]}
        if path != "services":
            params["service_ids"] = selected["service_id"]
        if path == "availability":
            params["staff_id"] = selected["staff_id"]
            dates = query.get("date", [])
            if dates:
                try:
                    if len(dates) != 1 or date.fromisoformat(dates[0]).isoformat() != dates[0]:
                        raise ValueError
                except ValueError:
                    raise GatewayError(400, "invalid_request") from None
                params["datetime"] = dates[0]

        if not any(str(row["id"]) == str(params["branch_id"]) for row in self.branches()):
            raise GatewayError(404, "not_found")
        services = self.services(params["branch_id"])
        if path == "services":
            return services
        if not any(str(row["id"]) == str(params["service_ids"]) for row in services):
            raise GatewayError(404, "not_found")
        staff = self.staff(params["branch_id"], params["service_ids"])
        if path == "staff":
            return staff
        if not any(str(row["id"]) == str(params["staff_id"]) for row in staff):
            raise GatewayError(404, "not_found")
        data = self.read("bookingavailability", params)
        if not isinstance(data, dict) or not isinstance(data.get("available_dates"), list):
            raise GatewayError(502, "upstream_unavailable")
        return {
            "date": data.get("date"),
            "available_dates": data["available_dates"],
            "slots": project_rows(data.get("slots"), ("from_time", "to_time")),
        }


def project_rows(data, fields):
    if not isinstance(data, list) or not all(isinstance(row, dict) for row in data):
        raise GatewayError(502, "upstream_unavailable")
    return [{field: row.get(field) for field in fields} for row in data]


class PreviewHandler(SimpleHTTPRequestHandler):
    gateway = MyDocGateway()

    def do_GET(self):
        url = urlsplit(self.path)
        if not url.path.startswith("/api/mydoc/"):
            return super().do_GET()
        try:
            query = parse_qs(url.query, keep_blank_values=True, max_num_fields=8)
            data = self.gateway.route(url.path.removeprefix("/api/mydoc/"), query)
            self.send_json(200, {"data": data})
        except GatewayError as exc:
            self.send_json(exc.status, {"error": exc.code})
        except ValueError:
            self.send_json(400, {"error": "invalid_request"})

    def send_json(self, status, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--directory", default=str(Path(__file__).parent / "dist"))
    args = parser.parse_args()

    def handler(*request):
        return PreviewHandler(*request, directory=args.directory)

    ThreadingHTTPServer((args.host, args.port), handler).serve_forever()
