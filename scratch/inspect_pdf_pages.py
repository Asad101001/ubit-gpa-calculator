import pypdf

reader = pypdf.PdfReader("UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf")
print(f"Total pages: {len(reader.pages)}")

for i, page in enumerate(reader.pages):
    text = page.extract_text()
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    first_few = " | ".join(lines[:3]) if lines else "EMPTY PAGE"
    print(f"Page {i+1} ({len(lines)} lines): {first_few[:100]}")

