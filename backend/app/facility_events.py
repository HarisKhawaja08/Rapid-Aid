"""Wake connected facility inboxes after the assignment transaction commits."""
import asyncio
from collections import defaultdict
from contextlib import contextmanager
from threading import Lock

_waiters = defaultdict(set)
_lock = Lock()


@contextmanager
def subscribe(facility_id):
    event = asyncio.Event()
    listener = (asyncio.get_running_loop(), event)
    with _lock:
        _waiters[facility_id].add(listener)
    try:
        yield event
    finally:
        with _lock:
            _waiters[facility_id].discard(listener)
            if not _waiters[facility_id]:
                del _waiters[facility_id]


def assigned(facility_ids):
    with _lock:
        for facility_id in facility_ids:
            for loop, event in _waiters.get(facility_id, ()):
                loop.call_soon_threadsafe(event.set)
