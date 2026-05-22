from docx import Document

def export_book(title, chapters):
    doc = Document()

    doc.add_heading(title, level=1)

    for chapter in chapters:
        doc.add_heading(chapter["chapter_title"], level=2)
        doc.add_paragraph(chapter["chapter_content"])

    path = f"output/{title}.docx"
    doc.save(path)

    return path