"""One-time, read-only OAuth check. Run with Python 3 on the browser's machine."""
import argparse
import json
import secrets
import time
import webbrowser
from getpass import getpass
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

CALLBACK = "/api/auth/callback/hevy"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def check(config, code):
    client = build_opener(NoRedirect)
    form = urlencode(dict(grant_type="authorization_code", code=code,
                          client_id=config["HEVY_CLIENT_ID"],
                          client_secret=config["HEVY_CLIENT_SECRET"]))
    with client.open("https://hevy.com/api/token", form.encode(), timeout=15) as res:
        token = json.load(res)["access_token"]
    results = ["Hevy authorization succeeded."]
    for endpoint in ("body_measurements", "workouts"):
        req = Request("https://api.hevyapp.com/v1/" + endpoint,
                      headers={"Authorization": "Bearer " + token})
        try:
            with client.open(req, timeout=15) as res:
                data = json.load(res)
            rows = data.get(endpoint) if isinstance(data, dict) else data
            status = "readable"
            if isinstance(rows, list):
                status += ", records returned" if rows else ", empty first page"
            results.append(endpoint + " " + status)
        except HTTPError as exc:
            results.append(endpoint + " HTTP " + str(exc.code))
        except Exception:
            results.append(endpoint + " check failed")
    return "\n".join(results)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, message, location=None):
        self.send_response(status)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        if location:
            self.send_header("Location", location)
        self.end_headers()
        self.wfile.write(message.encode())

    def do_GET(self):
        url = urlsplit(self.path)
        if self.headers.get_all("Host") != [self.server.authority]:
            return self.reply(403, "Invalid host")
        if url.path == "/connect":
            query = urlencode(dict(client_id=self.server.config["HEVY_CLIENT_ID"],
                                   redirect_uri=self.server.redirect_uri, state=self.server.state))
            return self.reply(302, "", "https://hevy.com/oauth/authorize?" + query)
        if url.path != CALLBACK:
            return self.reply(404, "Unknown path")
        params = parse_qs(url.query)
        if params.get("state") != [self.server.state]:
            return self.reply(403, "Invalid authorization state")
        self.server.done = True
        if "error" in params or len(params.get("code", [])) != 1:
            result = "Authorization declined or incomplete."
        else:
            try:
                result = check(self.server.config, params["code"][0])
            except HTTPError as exc:
                result = "Token exchange failed. HTTP " + str(exc.code)
            except Exception:
                result = "Token exchange failed."
        print(result, flush=True)
        self.reply(200, result + "\nClose this tab. No tokens were saved.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--forwarded-port", type=int, help="Registered browser-side localhost port")
    args = parser.parse_args()
    env = Path(__file__).resolve().parent.parent / ".env"
    config = {}
    if env.is_file():
        for line in env.read_text().splitlines():
            key, _, value = line.partition("=")
            if key in ("HEVY_CLIENT_ID", "HEVY_CLIENT_SECRET", "HEVY_REDIRECT_URI"):
                config[key] = value.strip().strip("\"'")
    for key in ("HEVY_CLIENT_ID", "HEVY_CLIENT_SECRET"):
        if not config.get(key):
            config[key] = getpass(key + " (hidden): ")
    redirect = config.get("HEVY_REDIRECT_URI", "http://localhost:3000" + CALLBACK)
    if args.forwarded_port is not None:
        if not 1 <= args.forwarded_port <= 65535:
            parser.error("Invalid forwarded port")
        redirect = f"http://localhost:{args.forwarded_port}" + CALLBACK
    if redirect != f"http://localhost:{urlsplit(redirect).port}" + CALLBACK:
        raise SystemExit("Unexpected redirect URI")
    root = redirect[:-len(CALLBACK)]
    with HTTPServer(("127.0.0.1", 3000), Handler) as server:
        server.authority = urlsplit(root).netloc
        server.redirect_uri = redirect
        server.config = config
        server.state = secrets.token_urlsafe(32)
        server.done = False
        server.timeout = 2
        deadline = time.monotonic() + 900
        print("Open " + root + "/connect within 15 minutes.", flush=True)
        if not env.is_file():
            webbrowser.open(root + "/connect")
        while not server.done and time.monotonic() < deadline:
            server.handle_request()
