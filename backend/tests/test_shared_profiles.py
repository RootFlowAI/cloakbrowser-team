"""Team access, joining a live browser, and independent viewer lifetimes."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from unittest.mock import AsyncMock, MagicMock

import pytest
import websockets
from starlette.websockets import WebSocketDisconnect

from backend import main
from backend.browser_manager import BrowserManager, RunningProfile


USER = {"Authorization": "Bearer test-user"}


def test_participant_receives_only_shared_fields(app_client, monkeypatch):
    profile = app_client.post("/api/profiles", json={
        "name": "Shared", "proxy": "http://user:secret@localhost:1234", "notes": "Private",
        "launch_args": ["--private"], "extension_paths": ["/private"]
    }).json()
    pid = profile["id"]
    running = RunningProfile(pid, MagicMock(), 5100, 100, 6100, viewer_count=2)
    monkeypatch.setitem(main.browser_mgr.running, pid, running)
    assert app_client.get("/api/profiles", headers=USER).json() == [{
        "id": pid, "name": "Shared", "status": "running", "viewer_count": 2, "viewer_mode": "vnc",
    }]
    assert app_client.post(f"/api/profiles/{pid}/launch", headers=USER).json() == {
        "profile_id": pid, "status": "running",
    }
    admin = app_client.get("/api/profiles").json()[0]
    assert admin["proxy"] == profile["proxy"]
    assert admin["viewer_count"] == 2
    assert admin["cdp_url"]


@pytest.mark.parametrize("method,path", [
    ("POST", "/profiles"), ("POST", "/profiles/test-proxy"), ("POST", "/profiles/reorder"),
    ("GET", "/profiles/a"), ("PUT", "/profiles/a"), ("DELETE", "/profiles/a"),
    ("POST", "/profiles/a/duplicate"), ("POST", "/profiles/a/reset"), ("POST", "/profiles/a/stop"),
    ("GET", "/profiles/a/status"), ("GET", "/profiles/a/screenshot"), ("GET", "/profiles/a/cdp"),
    ("GET", "/profiles/a/cdp/json/version/"), ("GET", "/profiles/a/files"),
    ("POST", "/profiles/a/files"), ("GET", "/profiles/a/files/b"), ("DELETE", "/profiles/a/files/b"),
    ("GET", "/profiles/a/clipboard"), ("POST", "/profiles/a/clipboard"),
    ("GET", "/settings"), ("PUT", "/settings"), ("POST", "/shutdown"), ("POST", "/open-external"),
])
def test_participant_cannot_manage(app_client, method, path):
    assert app_client.request(method, "/api" + path, headers=USER).status_code == 403


@pytest.mark.parametrize("path", ["cdp", "cdp/devtools/browser/abc"])
def test_participant_cannot_attach_debugger(app_client, path):
    with pytest.raises(WebSocketDisconnect) as exc:
        with app_client.websocket_connect(f"/api/profiles/a/{path}", headers=USER):
            pytest.fail("CDP socket was accepted")
    assert exc.value.code == 4403


def test_one_start_for_concurrent_requests(app_client, sample_profile, monkeypatch):
    pid = sample_profile["id"]
    running = RunningProfile(pid, MagicMock(), 5100, 100, 6100)
    monkeypatch.setattr(main.browser_mgr, "running", {})

    async def launch(_profile):
        await asyncio.sleep(0.08)
        main.browser_mgr.running[pid] = running
        return running

    start = AsyncMock(side_effect=launch)
    monkeypatch.setattr(main.browser_mgr, "launch", start)
    with ThreadPoolExecutor(max_workers=10) as pool:
        requests = [pool.submit(app_client.post, f"/api/profiles/{pid}/launch", headers=USER) for _ in range(10)]
        assert all(request.result(timeout=4).status_code == 200 for request in requests)
    start.assert_awaited_once()


async def test_cancelled_waiter_and_failed_launch_can_retry(docker_runtime, sample_profile):
    manager = BrowserManager(docker_runtime)
    started = asyncio.Event()
    finish = asyncio.Event()

    async def launch(_profile):
        started.set()
        await finish.wait()
        raise ValueError("configuration error")

    manager.launch = AsyncMock(side_effect=launch)
    first = asyncio.create_task(manager.open_profile(sample_profile))
    await asyncio.wait_for(started.wait(), 1)
    second = asyncio.create_task(manager.open_profile(sample_profile))
    first.cancel()
    with pytest.raises(asyncio.CancelledError):
        await first
    finish.set()
    with pytest.raises(ValueError):
        await second
    manager.launch.assert_awaited_once()
    assert not manager.is_active(sample_profile["id"])
    manager.launch = AsyncMock(return_value=RunningProfile(sample_profile["id"], MagicMock(), 5100))
    assert (await manager.open_profile(sample_profile)).cdp_port == 5100


@pytest.fixture()
def echo_vnc(sample_profile, monkeypatch):
    pid = sample_profile["id"]
    running = RunningProfile(pid, MagicMock(), 5100, 100, 6100)
    monkeypatch.setitem(main.browser_mgr.running, pid, running)

    @asynccontextmanager
    async def connect(*args, **kwargs):
        # Echo each connection independently, exercising the full ASGI proxy.
        messages = asyncio.Queue()
        yield MagicMock(send=messages.put, recv=messages.get, subprotocol="binary")

    monkeypatch.setattr(websockets, "connect", connect)
    return running


def test_viewers_disconnect_independently(app_client, echo_vnc):
    running = echo_vnc
    pid = running.profile_id
    url = f"/api/profiles/{pid}/vnc"
    with app_client.websocket_connect(url, headers=USER) as first:
        first.send_bytes(b"one")
        assert first.receive_bytes() == b"one"
        with app_client.websocket_connect(url, headers=USER) as second:
            second.send_bytes(b"two")
            assert second.receive_bytes() == b"two"
            assert running.viewer_count == 2
        assert running.viewer_count == 1
        first.send_bytes(b"still connected")
        assert first.receive_bytes() == b"still connected"
    assert running.viewer_count == 0
    assert main.browser_mgr.running[pid] is running


def test_logout_disconnects_only_the_current_login(app_client, echo_vnc):
    app_client.headers.pop("authorization")
    url = f"/api/profiles/{echo_vnc.profile_id}/vnc"
    app_client.post("/api/auth/login", json={"token": "test-user"})
    with app_client.websocket_connect(url) as first:
        first.send_bytes(b"first")
        assert first.receive_bytes() == b"first"
        app_client.cookies.clear()
        app_client.post("/api/auth/login", json={"token": "test-user"})
        with app_client.websocket_connect(url) as second:
            second.send_bytes(b"second")
            assert second.receive_bytes() == b"second"
            assert app_client.post("/api/auth/logout").status_code == 200
            with pytest.raises(WebSocketDisconnect):
                second.receive_bytes()
            assert echo_vnc.viewer_count == 1
            first.send_bytes(b"still here")
            assert first.receive_bytes() == b"still here"
