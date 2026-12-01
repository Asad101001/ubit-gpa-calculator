import re

with open("scratch/academic_report.html", "r", encoding="utf-8") as f:
    text = f.read()

breaks = re.findall(r'class="[^"]*page-break[^"]*"', text)
print("Count of explicit page-break classes in HTML:", len(breaks))

# Let's see what sections exist
sections = re.findall(r'<div class="inst-header"[^>]*>[\s\S]*?</div>', text)
print(f"Total inst-header blocks: {len(sections)}")
for i, s in enumerate(sections):
    title = re.search(r'<h1[^>]*>([\s\S]*?)</h1>', s)
    if title:
        print(f"  Section {i+1}: {title.group(1).strip()}")

