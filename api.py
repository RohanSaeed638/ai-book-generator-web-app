"""
api.py  —  FastAPI wrapper around the book generation pipeline
=============================================================
Endpoints:
  POST /books/start          — start pipeline for one book
  POST /books/{id}/approve   — editor approves outline or chapter
  GET  /books/{id}/stream    — SSE stream of pipeline events
  GET  /books                — list all books
  GET  /books/{id}           — single book + chapters

Run:
  uvicorn api:app --reload --port 8000
"""

import asyncio
import threading
import time
import queue
from typing import AsyncGenerator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from db import supabase
from services.llm_service import generate_text
from services.notify_service import notify
from utils.helpers import extract_chapters
from utils.doc_export import export_book
from config import POLL_INTERVAL, MAX_POLLS


app = FastAPI(title="Book Generation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # tighten this in production
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
# SSE EVENT BUS
# Each book_id gets its own queue that the
# pipeline thread pushes events into and the
# SSE endpoint drains for the client.
# ─────────────────────────────────────────────

_event_queues: dict[str, queue.Queue] = {}


def get_queue(book_id: str) -> queue.Queue:
    if book_id not in _event_queues:
        _event_queues[book_id] = queue.Queue()
    return _event_queues[book_id]


def push_event(book_id: str, event: str, data: str):
    """Push an SSE event string into the book's queue."""
    msg = f"event: {event}\ndata: {data}\n\n"
    get_queue(book_id).put(msg)


# ─────────────────────────────────────────────
# REQUEST / RESPONSE MODELS
# ─────────────────────────────────────────────

class StartBookRequest(BaseModel):
    title: str
    notes_on_outline_before: str


class ApproveRequest(BaseModel):
    # For outline approval
    status_outline_notes: str | None = None      # "no_notes_needed" | "yes"
    notes_on_outline_after: str | None = None

    # For chapter approval  
    chapter_id: str | None = None
    chapter_notes_status: str | None = None      # "no_notes_needed" | "yes"
    chapter_notes: str | None = None


# ─────────────────────────────────────────────
# PIPELINE (runs in background thread)
# ─────────────────────────────────────────────

def run_pipeline(book_id: str, title: str, notes: str):
    """
    Full book generation pipeline.
    Identical logic to main.py but pushes SSE events
    instead of just printing, and reads approval from DB
    instead of hardcoded status.
    """

    def emit(event: str, data: str):
        print(f"  [{event}] {data}")
        push_event(book_id, event, data)

    def wait_for_approval(table: str, record_id: str,
                          status_field: str, notes_field: str) -> str:
        for poll in range(MAX_POLLS):
            time.sleep(POLL_INTERVAL)
            record = (
                supabase.table(table)
                .select(f"{status_field}, {notes_field}")
                .eq("id", record_id)
                .single()
                .execute()
                .data
            )
            status = str(record.get(status_field, "")).strip().lower()
            notes  = str(record.get(notes_field, "")).strip()

            emit("polling", f"poll {poll + 1}/{MAX_POLLS} — status={status}")

            if status == "no_notes_needed":
                return "approved"
            if status == "yes" and notes:
                return "has_notes"

        return "timed_out"

    # ── helpers ──────────────────────────────

    def build_outline(notes_before, notes_after=""):
        return generate_text(f"""
        Create a detailed book outline.
        Book Title: {title}
        Editor Notes: {notes_before}
        {"Refinement Notes: " + notes_after if notes_after else ""}
        Requirements:
        - 8 chapters
        - chapter titles
        - short chapter descriptions
        """)

    def build_chapter(chapter_title, chapter_number, outline,
                      previous_context, chapter_notes=""):
        return generate_text(f"""
        You are writing a complete book.
        Book Title: {title}
        Full Outline: {outline}
        Previous Chapter Summaries: {previous_context}
        Write Chapter {chapter_number}: {chapter_title}
        {"Editor Notes: " + chapter_notes if chapter_notes else ""}
        Requirements:
        - detailed, engaging, beginner friendly
        - coherent with previous chapters
        """)

    # ── STAGE 1: Outline ─────────────────────

    try:
        emit("outline_started", f"Generating outline for '{title}'")
        outline = build_outline(notes)

        supabase.table("books").update({
            "outline": outline,
            "status_outline_notes": "pending_review"
        }).eq("id", book_id).execute()

        emit("outline_ready", "Outline generated — awaiting editor review")
        notify(
            subject=f"[Book Pipeline] Outline Ready — {title}",
            message=(
                f"Outline for '{title}' is ready (id={book_id}).\n"
                f"Set status_outline_notes = yes | no_notes_needed"
            )
        )

        # Outline gating loop
        while True:
            decision = wait_for_approval(
                "books", book_id,
                "status_outline_notes", "notes_on_outline_after"
            )

            if decision in ("approved", "timed_out"):
                emit("outline_approved", f"Outline accepted ({decision})")
                break

            if decision == "has_notes":
                record = (
                    supabase.table("books")
                    .select("notes_on_outline_after")
                    .eq("id", book_id).single().execute().data
                )
                notes_after = record["notes_on_outline_after"]
                emit("outline_regenerating", "Regenerating outline with editor notes")
                outline = build_outline(notes, notes_after)
                supabase.table("books").update({
                    "outline": outline,
                    "status_outline_notes": "pending_review"
                }).eq("id", book_id).execute()
                emit("outline_ready", "Outline regenerated — awaiting re-review")
                notify(
                    subject=f"[Book Pipeline] Outline Regenerated — {title}",
                    message=f"Re-review outline for '{title}' (id={book_id})"
                )

    except Exception as e:
        emit("error", f"Outline stage failed: {e}")
        supabase.table("books").update({"status_outline_notes": "error"}).eq("id", book_id).execute()
        return

    # ── STAGE 2: Chapters ────────────────────

    chapter_titles = extract_chapters(outline)
    if not chapter_titles:
        emit("error", "Could not extract chapters from outline")
        return

    emit("chapters_started", f"Extracted {len(chapter_titles)} chapters")

    summaries: list[str] = []
    all_chapters: list[dict] = []

    for idx, chapter_title in enumerate(chapter_titles):
        chapter_number = idx + 1
        emit("chapter_generating", f"Chapter {chapter_number}: {chapter_title}")

        try:
            previous_context = "\n".join(summaries)
            chapter_content = build_chapter(
                chapter_title, chapter_number, outline, previous_context
            )

            chapter_summary = generate_text(f"""
            Summarize this chapter in 5 concise bullet points.
            Chapter: {chapter_content}
            """)
            summaries.append(chapter_summary)

            ch_resp = supabase.table("chapters").insert({
                "book_id": book_id,
                "chapter_number": chapter_number,
                "chapter_title": chapter_title,
                "chapter_content": chapter_content,
                "chapter_summary": chapter_summary,
                "chapter_notes_status": "pending_review",
                "status": "draft"
            }).execute()
            chapter_id = ch_resp.data[0]["id"]

            emit("chapter_ready", f"Chapter {chapter_number} ready — awaiting review|{chapter_id}")
            notify(
                subject=f"[Book Pipeline] Chapter {chapter_number} Ready — {title}",
                message=(
                    f"Chapter {chapter_number} '{chapter_title}' generated (id={chapter_id}).\n"
                    f"Set chapter_notes_status = yes | no_notes_needed"
                )
            )

            # Chapter gating loop
            while True:
                decision = wait_for_approval(
                    "chapters", chapter_id,
                    "chapter_notes_status", "chapter_notes"
                )

                if decision in ("approved", "timed_out"):
                    emit("chapter_approved", f"Chapter {chapter_number} accepted ({decision})")
                    break

                if decision == "has_notes":
                    record = (
                        supabase.table("chapters")
                        .select("chapter_notes")
                        .eq("id", chapter_id).single().execute().data
                    )
                    chapter_notes = record["chapter_notes"]
                    emit("chapter_regenerating", f"Regenerating Chapter {chapter_number}")
                    chapter_content = build_chapter(
                        chapter_title, chapter_number, outline,
                        previous_context, chapter_notes
                    )
                    chapter_summary = generate_text(f"""
                    Summarize in 5 bullet points. Chapter: {chapter_content}
                    """)
                    summaries[-1] = chapter_summary
                    supabase.table("chapters").update({
                        "chapter_content": chapter_content,
                        "chapter_summary": chapter_summary,
                        "chapter_notes_status": "pending_review"
                    }).eq("id", chapter_id).execute()
                    emit("chapter_ready", f"Chapter {chapter_number} regenerated — re-review|{chapter_id}")
                    notify(
                        subject=f"[Book Pipeline] Chapter {chapter_number} Regenerated — {title}",
                        message=f"Re-review Chapter {chapter_number} (id={chapter_id})"
                    )

            supabase.table("chapters").update({"status": "completed"}).eq("id", chapter_id).execute()
            all_chapters.append({"chapter_title": chapter_title, "chapter_content": chapter_content})

        except Exception as e:
            emit("error", f"Chapter {chapter_number} failed: {e}")
            continue

    # ── STAGE 3: Export ──────────────────────

    try:
        emit("compiling", "Compiling final DOCX")
        doc_path = export_book(title, all_chapters)

        supabase.table("books").update({
            "final_review_notes_status": "completed"
        }).eq("id", book_id).execute()

        emit("completed", f"Book compiled — {doc_path}")
        notify(
            subject=f"[Book Pipeline] Book Compiled — {title}",
            message=f"'{title}' saved to {doc_path}"
        )

    except Exception as e:
        emit("error", f"Export failed: {e}")

    finally:
        # Signal SSE stream to close
        push_event(book_id, "done", "pipeline finished")


# ─────────────────────────────────────────────
# ENDPOINTS
# ─────────────────────────────────────────────

@app.post("/books/start")
def start_book(body: StartBookRequest):
    """Start the pipeline for a new book."""

    if not body.notes_on_outline_before.strip():
        raise HTTPException(400, "notes_on_outline_before is required")

    # Create DB record first so we have an ID
    resp = supabase.table("books").insert({
        "title": body.title,
        "notes_on_outline_before": body.notes_on_outline_before,
        "status_outline_notes": "pending"
    }).execute()

    book_id = resp.data[0]["id"]

    # Kick off pipeline in background thread so endpoint returns immediately
    thread = threading.Thread(
        target=run_pipeline,
        args=(book_id, body.title, body.notes_on_outline_before),
        daemon=True
    )
    thread.start()

    return {"book_id": book_id, "status": "pipeline_started"}


@app.post("/books/{book_id}/approve")
def approve(book_id: str, body: ApproveRequest):
    """
    Editor approval endpoint.
    For outline: send status_outline_notes + optional notes_on_outline_after.
    For chapter: send chapter_id + chapter_notes_status + optional chapter_notes.
    """

    # Outline approval
    if body.status_outline_notes:
        update = {"status_outline_notes": body.status_outline_notes}
        if body.notes_on_outline_after:
            update["notes_on_outline_after"] = body.notes_on_outline_after
        supabase.table("books").update(update).eq("id", book_id).execute()
        return {"updated": "outline", "status": body.status_outline_notes}

    # Chapter approval
    if body.chapter_id and body.chapter_notes_status:
        update = {"chapter_notes_status": body.chapter_notes_status}
        if body.chapter_notes:
            update["chapter_notes"] = body.chapter_notes
        supabase.table("chapters").update(update).eq("id", body.chapter_id).execute()
        return {"updated": "chapter", "chapter_id": body.chapter_id, "status": body.chapter_notes_status}

    raise HTTPException(400, "Provide either status_outline_notes or chapter_id + chapter_notes_status")


@app.get("/books/{book_id}/stream")
async def stream(book_id: str):
    """SSE endpoint — connect from React to receive live pipeline events."""

    async def event_generator() -> AsyncGenerator[str, None]:
        q = get_queue(book_id)
        while True:
            try:
                # Non-blocking get with short timeout so we can stay async-friendly
                msg = await asyncio.get_event_loop().run_in_executor(
                    None, lambda: q.get(timeout=1)
                )
                yield msg
                if "event: done" in msg:
                    break
            except Exception:
                # Queue empty — send keepalive comment and wait
                yield ": keepalive\n\n"
                await asyncio.sleep(1)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",       # needed for nginx
        }
    )


@app.get("/books")
def list_books():
    """List all books."""
    resp = supabase.table("books").select("*").order("created_at", desc=True).execute()
    return resp.data


@app.get("/books/{book_id}")
def get_book(book_id: str):
    """Get a single book with all its chapters."""
    book = supabase.table("books").select("*").eq("id", book_id).single().execute().data
    chapters = (
        supabase.table("chapters")
        .select("*")
        .eq("book_id", book_id)
        .order("chapter_number")
        .execute()
        .data
    )
    return {**book, "chapters": chapters}