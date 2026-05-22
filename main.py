import time
import pandas as pd

from db import supabase
from services.llm_service import generate_text
from utils.helpers import extract_chapters
from services.notify_service import notify
from utils.doc_export import export_book
from config import (
    POLL_INTERVAL,
    MAX_POLLS
)

# HUMAN-IN-THE-LOOP GATE


def wait_for_approval(table: str, record_id: int, status_field: str, notes_field: str) -> str:
    """
    Poll Supabase until the editor sets status_field to a known value.

    Returns:
        "approved"   — status is 'no_notes_needed'
        "has_notes"  — status is 'yes' AND notes_field is filled
        "timed_out"  — MAX_POLLS reached without a clear signal
    """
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
        notes  = str(record.get(notes_field,  "")).strip()

        if status == "no_notes_needed":
            print(f"    Approved with no notes (poll {poll + 1}).")
            return "approved"

        if status == "yes" and notes:
            print(f"    Notes received (poll {poll + 1}).")
            return "has_notes"

        print(f"    Waiting... status='{status}' (poll {poll + 1}/{MAX_POLLS})")

    print("    Timed out. Proceeding with last generated version.")
    return "timed_out"


# STEP 1 — Read Excel

df = pd.read_excel("input/books.xlsx")


for _, row in df.iterrows():

    title = row["title"]
    notes = row["notes_on_outline_before"]

    # Guard
    if not str(notes).strip():
        print(f"\n[SKIP] '{title}' has no notes_on_outline_before.")
        notify(
            subject=f"[Book Pipeline] Skipped — {title}",
            message=f"'{title}' was skipped because notes_on_outline_before is empty."
        )
        continue

    print(f"\nGenerating book: {title}")

    # STEP 2 — Generate Outline

    def build_outline(title, notes_before, notes_after=""):
        return generate_text(f"""
        Create a detailed book outline.

        Book Title:
        {title}

        Editor Notes:
        {notes_before}
        {"Refinement Notes: " + notes_after if notes_after else ""}

        Requirements:
        - 8 chapters
        - chapter titles
        - short chapter descriptions
        """)

    outline = build_outline(title, notes)

    print("\nOutline Generated\n")

    # STEP 3 — Save Book to Supabase

    book_data = {
        "title": title,
        "notes_on_outline_before": notes,
        "outline": outline,
        "status_outline_notes": "pending_review"
    }

    book_response = supabase.table("books").insert(book_data).execute()
    book_id = book_response.data[0]["id"]

    print("Book saved to Supabase")

    # ── Notify editor outline is ready ───────
    notify(
        subject=f"[Book Pipeline] Outline Ready — {title}",
        message=(
            f"The outline for '{title}' has been generated and saved.\n\n"
            f"Please review it in Supabase (books id={book_id}) and set:\n"
            f"  status_outline_notes = yes | no_notes_needed | no\n"
            f"If yes, also fill notes_on_outline_after."
        )
    )

    # ── Human-in-the-loop: outline review ────
    while True:
        decision = wait_for_approval(
            table="books",
            record_id=book_id,
            status_field="status_outline_notes",
            notes_field="notes_on_outline_after"
        )

        if decision in ("approved", "timed_out"):
            break

        if decision == "has_notes":
            record = (
                supabase.table("books")
                .select("notes_on_outline_after")
                .eq("id", book_id)
                .single()
                .execute()
                .data
            )
            notes_after = record["notes_on_outline_after"]
            print("  Regenerating outline with editor notes...")
            outline = build_outline(title, notes, notes_after)
            supabase.table("books").update({
                "outline": outline,
                "status_outline_notes": "pending_review"   # reset for another round
            }).eq("id", book_id).execute()
            notify(
                subject=f"[Book Pipeline] Outline Regenerated — {title}",
                message=f"Outline for '{title}' was regenerated with your notes. Please re-review (id={book_id})."
            )
            # loop back and wait again

    # STEP 4 — Extract Chapters

    chapter_titles = extract_chapters(outline)
    print(chapter_titles)
    summaries = []

    all_chapters = []

    # STEP 5 — Generate Chapters Sequentially
 
    for idx, chapter_title in enumerate(chapter_titles):

        chapter_number = idx + 1

        print(f"\nGenerating {chapter_title}")

        previous_context = "\n".join(summaries)

        def build_chapter(title, outline, chapter_title, previous_context, chapter_notes=""):
            return generate_text(f"""
            You are writing a complete book.

            Book Title:
            {title}

            Full Outline:
            {outline}

            Previous Chapter Summaries:
            {previous_context}

            Write Chapter {chapter_number}: {chapter_title}
            {"Editor Notes: " + chapter_notes if chapter_notes else ""}

            Requirements:
            - detailed
            - engaging
            - beginner friendly
            - coherent with previous chapters
            """)

        chapter_content = build_chapter(title, outline, chapter_title, previous_context)

        # STEP 6 — Generate Chapter Summary

        summary_prompt = f"""
        Summarize this chapter in 5 concise bullet points.

        Chapter:
        {chapter_content}
        """

        chapter_summary = generate_text(summary_prompt)

        summaries.append(chapter_summary)

        # STEP 7 — Save Chapter

        chapter_data = {
            "book_id": book_id,
            "chapter_number": chapter_number,
            "chapter_title": chapter_title,
            "chapter_content": chapter_content,
            "chapter_summary": chapter_summary,
            "chapter_notes_status": "pending_review",
            "status": "draft"
        }

        ch_response = supabase.table("chapters").insert(chapter_data).execute()
        chapter_id = ch_response.data[0]["id"]

        print(f"{chapter_title} saved")

        # ── Notify editor chapter is ready ────
        notify(
            subject=f"[Book Pipeline] Chapter {chapter_number} Ready — {title}",
            message=(
                f"Chapter {chapter_number} '{chapter_title}' has been generated.\n\n"
                f"Review it in Supabase (chapters id={chapter_id}) and set:\n"
                f"  chapter_notes_status = yes | no_notes_needed | no\n"
                f"If yes, also fill chapter_notes."
            )
        )

        # ── Human-in-the-loop: chapter review ─
        while True:
            decision = wait_for_approval(
                table="chapters",
                record_id=chapter_id,
                status_field="chapter_notes_status",
                notes_field="chapter_notes"
            )

            if decision in ("approved", "timed_out"):
                break

            if decision == "has_notes":
                record = (
                    supabase.table("chapters")
                    .select("chapter_notes")
                    .eq("id", chapter_id)
                    .single()
                    .execute()
                    .data
                )
                chapter_notes = record["chapter_notes"]
                print(f"  Regenerating Chapter {chapter_number} with editor notes...")
                chapter_content = build_chapter(
                    title, outline, chapter_title, previous_context, chapter_notes
                )
                chapter_summary = generate_text(f"""
                Summarize this chapter in 5 concise bullet points.
                Chapter: {chapter_content}
                """)
                summaries[-1] = chapter_summary  # update context chain
                supabase.table("chapters").update({
                    "chapter_content": chapter_content,
                    "chapter_summary": chapter_summary,
                    "chapter_notes_status": "pending_review"
                }).eq("id", chapter_id).execute()
                notify(
                    subject=f"[Book Pipeline] Chapter {chapter_number} Regenerated — {title}",
                    message=f"Chapter {chapter_number} was regenerated. Please re-review (id={chapter_id})."
                )
                # loop back and wait again

        supabase.table("chapters").update({"status": "completed"}).eq("id", chapter_id).execute()

        all_chapters.append({
            "chapter_title": chapter_title,
            "chapter_content": chapter_content
        })

    # STEP 8 — Export DOCX

    doc_path = export_book(title, all_chapters)

    supabase.table("books").update({
        "book_output_status": "completed",
        "output_file_path": doc_path
    }).eq("id", book_id).execute()

    notify(
        subject=f"[Book Pipeline] Book Compiled — {title}",
        message=f"'{title}' has been compiled and saved to: {doc_path}"
    )

    print(f"\nDOCX Exported: {doc_path}")

print("\nBOOK GENERATION COMPLETE")