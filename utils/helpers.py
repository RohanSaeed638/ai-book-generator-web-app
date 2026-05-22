# def extract_chapters(outline_text):
#     lines = outline_text.split("\n")

#     chapters = []

#     for line in lines:
#         line = line.strip()

#         if line.lower().startswith("chapter"):
#             chapters.append(line)

#     return chapters

import re


def extract_chapters(outline_text):

    lines = outline_text.split("\n")

    chapters = []

    pattern = r"(chapter\s+\d+.*)"

    for line in lines:

        line = line.strip()

        match = re.search(pattern, line, re.IGNORECASE)

        if match:

            clean_title = match.group(1)

            # remove markdown symbols like ###
            clean_title = clean_title.replace("#", "").strip()

            chapters.append(clean_title)

    return chapters