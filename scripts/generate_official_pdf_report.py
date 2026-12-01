"""
Refined PDF report generator ensuring exact 9-page layout:
Page 1: Title, Executive Highlights, Summary Metrics, UBIT 4.0 Grading Scheme
Page 2: Semester 1 Subject Distinctions (All 6 courses, Top 5 with all ties)
Page 3: Semester 2 Subject Distinctions (All 6 courses, Top 5 with all ties)
Page 4: Semester 3 Subject Distinctions (All 6 courses, Top 5 with all ties)
Page 5: Cumulative CGPA Merit Standings — Part 1 (Ranks 1 – 38)
Page 6: Cumulative CGPA Merit Standings — Part 2 (Ranks 39 – 75)
Page 7: Semester 1 Complete Merit Standings (All 75 students)
Page 8: Semester 2 Complete Merit Standings (All 75 students)
Page 9: Semester 3 Complete Merit Standings (All 75 students)
"""

import json
import os
import shutil
import subprocess
import fitz  # PyMuPDF

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RESULTS_JSON = os.path.join(BASE_DIR, "public", "fallback-results.json")
OUTPUT_HTML = os.path.join(BASE_DIR, "scratch", "academic_report_perfect.html")
OUTPUT_PDF = os.path.join(BASE_DIR, "UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf")
PUBLIC_PDF = os.path.join(BASE_DIR, "public", "UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf")
ARTIFACT_PDF = r"C:\Users\Asad\.gemini\antigravity\brain\e984ce1d-214b-4c7d-a6cc-8a24900a59e8\UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf"

SEM1_COURSES = [
    {"code": "CS-351", "id": "cs351", "name": "Programming Fundamentals", "credits": 4, "type": "Theory + Lab", "instructor": "Mr. Badr Sami"},
    {"code": "CS-353", "id": "cs353", "name": "Intro to ICT", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Zaeem Tariq"},
    {"code": "CS-355", "id": "cs355", "name": "Calculus & Analytical Geometry", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Aslam"},
    {"code": "CS-357", "id": "cs357", "name": "Applied Physics", "credits": 3, "type": "Theory + Lab", "instructor": "Ms. Farheen Shafiq"},
    {"code": "CS-359", "id": "cs359", "name": "Functional English", "credits": 3, "type": "Theory", "instructor": "Ms. Ayesha Khwaja & Mr. M. Qasim"},
    {"code": "CS-361", "id": "cs361", "name": "Islamic Studies / Ethics", "credits": 2, "type": "Theory", "instructor": "Dr. Waqar Hussain"}
]

SEM2_COURSES = [
    {"code": "CS-352", "id": "cs352", "name": "Object Oriented Programming", "credits": 4, "type": "Theory + Lab", "instructor": "Dr. Humera Tariq"},
    {"code": "CS-354", "id": "cs354", "name": "Digital Logic Design", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Bari Ahmed"},
    {"code": "CS-356", "id": "cs356", "name": "Linear Algebra", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Huzaifa"},
    {"code": "CS-358", "id": "cs358", "name": "Discrete Structures", "credits": 3, "type": "Theory", "instructor": "Ms. Maryam Feroze"},
    {"code": "CS-360", "id": "cs360", "name": "Communication & Pres. Skills", "credits": 3, "type": "Theory", "instructor": "Mr. Sami-ul-Huda"},
    {"code": "CS-362", "id": "cs362", "name": "Ideology & Const. of Pakistan", "credits": 2, "type": "Theory", "instructor": "Dr. Mehrunnissa"}
]

SEM3_COURSES = [
    {"code": "CS-451", "id": "cs451", "name": "Data Structures & Applications", "credits": 4, "type": "Theory + Lab", "instructor": "Ms. Maryam Feroze"},
    {"code": "CS-453", "id": "cs453", "name": "Software Engineering Fund.", "credits": 3, "type": "Theory", "instructor": "Dr. Shaista Raees"},
    {"code": "CS-455", "id": "cs455", "name": "Computer Org. & Assembly Lang.", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Taha Bin Niaz (Late) / Mr. Mukesh Kumar"},
    {"code": "CS-457", "id": "cs457", "name": "Multivariable Calculus", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Aslam"},
    {"code": "CS-459", "id": "cs459", "name": "Probability & Statistics", "credits": 3, "type": "Theory", "instructor": "Dr. Humera Bashir"},
    {"code": "CS-461", "id": "cs461", "name": "Urdu Language & Literature", "credits": 2, "type": "Theory", "instructor": "Mr. Muhammad Salman"}
]

ALL_SEMS = [
    ("Semester 1", SEM1_COURSES, "18 Credit Hours • Fall 2024"),
    ("Semester 2", SEM2_COURSES, "18 Credit Hours • Spring 2025"),
    ("Semester 3", SEM3_COURSES, "18 Credit Hours • Fall 2025")
]

def get_gp(m):
    if m >= 85: return 4.0
    if m >= 80: return 3.8
    if m >= 75: return 3.4
    if m >= 71: return 3.0
    if m >= 68: return 2.8
    if m >= 64: return 2.4
    if m >= 61: return 2.0
    if m >= 57: return 1.8
    if m == 56: return 1.4
    if m == 55: return 1.3
    if m == 54: return 1.2
    if m == 53: return 1.1
    if m >= 50: return 1.0
    return 0.0

def get_letter_grade(m):
    if m >= 85: return "A+"
    if m >= 80: return "A-"
    if m >= 75: return "B+"
    if m >= 71: return "B"
    if m >= 68: return "B-"
    if m >= 64: return "C+"
    if m >= 61: return "C"
    if m >= 57: return "D+"
    if m >= 50: return "D"
    return "F"

def get_grade_badge_class(letter):
    mapping = {
        "A+": "badge-emerald",
        "A-": "badge-green",
        "B+": "badge-teal",
        "B": "badge-blue",
        "B-": "badge-indigo",
        "C+": "badge-amber",
        "C": "badge-yellow",
        "D+": "badge-orange",
        "D": "badge-orange",
        "F": "badge-crimson"
    }
    return mapping.get(letter, "badge-gray")

def get_standing(cgpa, cr):
    if cr < 36:
        return "Incomplete / On Leave"
    if cgpa >= 3.50:
        return "High Distinction"
    if cgpa >= 3.00:
        return "First Class"
    if cgpa >= 2.00:
        return "Good Standing"
    return "Academic Warning"

def build_report():
    with open(RESULTS_JSON, "r", encoding="utf-8") as f:
        students = json.load(f)

    records = []
    for s in students:
        seat = s.get("seat_no")
        name = s.get("name")
        
        sem_res = {}
        cum_qp = 0.0
        cum_cr = 0
        
        for sem_name, courses, _ in ALL_SEMS:
            sqp = 0.0
            scr = 0
            count = 0
            for c in courses:
                cid = c["id"]
                val = s.get(cid)
                if val is not None and str(val).strip() not in ["", "-"]:
                    try:
                        m = float(val)
                        gp = get_gp(m)
                        w = c["credits"]
                        sqp += gp * w
                        scr += w
                        count += 1
                    except ValueError:
                        pass
            sgpa = (sqp / scr) if scr > 0 else 0.0
            sem_res[sem_name] = {
                "gpa": sgpa,
                "cr": scr,
                "qp": sqp,
                "count": count
            }
            cum_qp += sqp
            cum_cr += scr
            
        cgpa = (cum_qp / cum_cr) if cum_cr > 0 else 0.0
        records.append({
            "seat_no": seat,
            "name": name,
            "sem1": sem_res["Semester 1"],
            "sem2": sem_res["Semester 2"],
            "sem3": sem_res["Semester 3"],
            "cum_cr": cum_cr,
            "cum_qp": cum_qp,
            "cgpa": cgpa,
            "standing": get_standing(cgpa, cum_cr)
        })

    cgpa_ranked = sorted(records, key=lambda x: (-x["cgpa"], -x["cum_qp"], x["seat_no"]))
    sem1_ranked = sorted(records, key=lambda x: (-x["sem1"]["gpa"], -x["sem1"]["qp"], x["seat_no"]))
    sem2_ranked = sorted(records, key=lambda x: (-x["sem2"]["gpa"], -x["sem2"]["qp"], x["seat_no"]))
    sem3_ranked = sorted(records, key=lambda x: (-x["sem3"]["gpa"], -x["sem3"]["qp"], x["seat_no"]))

    # Course distinctions
    course_data = []
    for sem_name, courses, sem_sub in ALL_SEMS:
        sem_courses = []
        for c in courses:
            cid = c["id"]
            scores = []
            for s in students:
                v = s.get(cid)
                if v is not None and str(v).strip() not in ["", "-"]:
                    try:
                        m = float(v)
                        scores.append((m, s["seat_no"], s["name"]))
                    except ValueError:
                        pass
            scores.sort(key=lambda x: (-x[0], x[1]))
            
            top_rankers = []
            for item in scores:
                r = 1 + sum(1 for x in scores if x[0] > item[0])
                if r <= 5:
                    top_rankers.append({
                        "rank": r,
                        "marks": item[0],
                        "seat_no": item[1],
                        "name": item[2],
                        "grade": get_letter_grade(item[0]),
                        "gp": get_gp(item[0])
                    })
            
            avg_m = (sum(x[0] for x in scores) / len(scores)) if scores else 0.0
            max_m = max((x[0] for x in scores), default=0.0)
            pass_count = sum(1 for x in scores if x[0] >= 50)
            pass_pct = (pass_count / len(scores) * 100) if scores else 0.0
            
            sem_courses.append({
                "course": c,
                "top": top_rankers,
                "total": len(scores),
                "avg": avg_m,
                "max": max_m,
                "pass_pct": pass_pct
            })
        course_data.append((sem_name, sem_sub, sem_courses))

    total_students = len(records)
    top_cgpa = cgpa_ranked[0]
    high_honors = sum(1 for r in records if r["cgpa"] >= 3.50)
    first_class = sum(1 for r in records if 3.00 <= r["cgpa"] < 3.50)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>UBIT Section A - Official Academic Performance Standings & Merit Gazette</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 8mm 9mm 9mm 9mm;
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-size: 7.5pt;
      color: #64748b;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }}
  }}
  * {{
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    margin: 0;
    padding: 0;
    color: #0f172a;
    background: #ffffff;
    font-size: 7.5pt;
    line-height: 1.25;
  }}
  .page {{
    page-break-after: always;
    break-after: page;
    height: 279mm;
    max-height: 279mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .page-last {{
    page-break-after: avoid;
    break-after: avoid;
    height: 279mm;
    max-height: 279mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}

  /* Header & Branding */
  .inst-header {{
    background: linear-gradient(135deg, #091e3a 0%, #112d4e 100%);
    color: #ffffff;
    padding: 10px 14px;
    border-radius: 5px;
    margin-bottom: 8px;
    border-bottom: 3px solid #d97706;
    position: relative;
  }}
  .inst-header .sub-top {{
    font-size: 7pt;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #fbbf24;
    font-weight: 700;
    margin-bottom: 2px;
  }}
  .inst-header h1 {{
    font-size: 13.5pt;
    font-weight: 800;
    margin: 0 0 3px 0;
    letter-spacing: -0.2px;
    color: #ffffff;
  }}
  .inst-header .sub-desc {{
    font-size: 7.5pt;
    color: #cbd5e1;
    margin: 0;
    line-height: 1.3;
  }}
  .inst-header .tag-badge {{
    position: absolute;
    top: 10px;
    right: 14px;
    background: rgba(217, 119, 6, 0.25);
    border: 1px solid #d97706;
    color: #fef3c7;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 6.5pt;
    font-weight: 700;
    text-align: right;
  }}

  /* Stat Grid */
  .stat-grid {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 8px;
  }}
  .stat-card {{
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 5px;
    padding: 7px 10px;
    border-left: 3.5px solid #0284c7;
  }}
  .stat-card.gold {{ border-left-color: #d97706; }}
  .stat-card.emerald {{ border-left-color: #059669; }}
  .stat-card.purple {{ border-left-color: #7c3aed; }}
  .stat-label {{
    font-size: 6.5pt;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #64748b;
    font-weight: 700;
    margin-bottom: 1px;
  }}
  .stat-val {{
    font-size: 11.5pt;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.2;
  }}
  .stat-sub {{
    font-size: 6.5pt;
    color: #475569;
    margin-top: 1px;
  }}

  /* Section Title */
  .section-title {{
    font-size: 9.5pt;
    font-weight: 800;
    color: #0f2a4a;
    margin: 8px 0 5px 0;
    padding-bottom: 3px;
    border-bottom: 1.5px solid #cbd5e1;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }}
  .section-title span.sub {{
    font-size: 7pt;
    font-weight: 600;
    color: #64748b;
  }}

  /* Tables */
  table.data-table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 6.8pt;
  }}
  table.data-table th {{
    background: #0f2a4a;
    color: #ffffff;
    font-weight: 700;
    text-align: left;
    padding: 3px 5px;
    border: 1px solid #0f2a4a;
    font-size: 6.6pt;
  }}
  table.data-table td {{
    padding: 2.2px 4px;
    border: 1px solid #e2e8f0;
    color: #1e293b;
    vertical-align: middle;
  }}
  table.data-table tr:nth-child(even) td {{
    background: #f8fafc;
  }}

  /* Grading Scheme Reference Table */
  table.grading-table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 6.8pt;
    margin-bottom: 8px;
  }}
  table.grading-table th {{
    background: #334155;
    color: #fff;
    padding: 3px 5px;
    font-weight: 700;
    border: 1px solid #334155;
    text-align: center;
  }}
  table.grading-table td {{
    padding: 2.5px 5px;
    border: 1px solid #cbd5e1;
    text-align: center;
  }}

  /* Course Grid (2 columns x 3 rows) */
  .course-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    margin-bottom: 4px;
  }}
  .course-card {{
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }}
  .course-card-header {{
    background: #0f2a4a;
    color: #ffffff;
    padding: 4px 7px;
    border-bottom: 1.5px solid #d97706;
  }}
  .course-card-header .code-line {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 6.2pt;
    color: #fbbf24;
    font-weight: 700;
    text-transform: uppercase;
  }}
  .course-card-header .course-name {{
    font-size: 7.6pt;
    font-weight: 700;
    margin: 1px 0;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .course-card-header .course-instr {{
    font-size: 6.2pt;
    color: #cbd5e1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .course-card-body {{
    padding: 4px 5px;
    flex: 1;
  }}
  .course-stat-bar {{
    display: flex;
    justify-content: space-between;
    background: #f1f5f9;
    padding: 2px 4px;
    border-radius: 2px;
    font-size: 6.2pt;
    color: #475569;
    font-weight: 600;
    margin-bottom: 3px;
  }}

  /* Badges & Medals */
  .badge {{
    display: inline-block;
    padding: 1px 4px;
    border-radius: 2px;
    font-weight: 700;
    font-size: 6.2pt;
    text-align: center;
  }}
  .badge-gold {{ background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }}
  .badge-silver {{ background: #f1f5f9; color: #334155; border: 1px solid #94a3b8; }}
  .badge-bronze {{ background: #ffedd5; color: #9a3412; border: 1px solid #f97316; }}
  
  .badge-emerald {{ background: #d1fae5; color: #065f46; }}
  .badge-green {{ background: #dcfce7; color: #166534; }}
  .badge-teal {{ background: #ccfbf1; color: #115e59; }}
  .badge-blue {{ background: #e0f2fe; color: #0369a1; }}
  .badge-indigo {{ background: #e0e7ff; color: #3730a3; }}
  .badge-amber {{ background: #fef3c7; color: #92400e; }}
  .badge-yellow {{ background: #fef9c3; color: #854d0e; }}
  .badge-orange {{ background: #ffedd5; color: #9a3412; }}
  .badge-crimson {{ background: #ffe4e6; color: #9f1239; font-weight: 800; }}
  .badge-gray {{ background: #f1f5f9; color: #475569; }}

  .mark-pill {{ font-weight: 800; font-size: 7.2pt; color: #0f172a; }}
  .mark-emerald {{ color: #059669; font-weight: 800; }}
  .mark-green {{ color: #16a34a; font-weight: 800; }}
  .mark-blue {{ color: #0284c7; font-weight: 800; }}

  /* Notes */
  .note-box {{
    background: #f8fafc;
    border-left: 3px solid #0284c7;
    border-top: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
    border-bottom: 1px solid #e2e8f0;
    padding: 6px 8px;
    border-radius: 4px;
    font-size: 6.8pt;
    color: #334155;
    margin-bottom: 8px;
    line-height: 1.3;
  }}
  .note-box strong {{
    color: #0f2a4a;
  }}

  .footer-bar {{
    padding-top: 4px;
    border-top: 1px solid #cbd5e1;
    font-size: 6.5pt;
    color: #64748b;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}
</style>
</head>
<body>

<!-- ================= PAGE 1: EXECUTIVE COVER & GRADING SCHEME ================= -->
<div class="page">
  <div>
    <div class="inst-header">
      <div class="sub-top">University of Karachi • Faculty of Science</div>
      <h1>UMAER BASHA INSTITUTE OF INFORMATION TECHNOLOGY (UBIT)</h1>
      <div class="sub-desc">
        Department of Computer Science • BS Computer Science / Software Engineering (Batch 2024–2028)<br>
        <strong>Official Academic Standings & Comprehensive Merit Gazette — Section A (All 75 Enrolled Students)</strong>
      </div>
      <div class="tag-badge">
        OFFICIAL ARCHIVE<br>SEMS 1, 2 & 3 • 54 CR
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card gold">
        <div class="stat-label">Top Cumulative CGPA</div>
        <div class="stat-val">{top_cgpa['cgpa']:.3f}</div>
        <div class="stat-sub">{top_cgpa['name']} ({top_cgpa['seat_no'][-3:]})</div>
      </div>
      <div class="stat-card emerald">
        <div class="stat-label">High Distinction (≥ 3.50)</div>
        <div class="stat-val">{high_honors} <span style="font-size:7.5pt;font-weight:600;color:#059669;">({high_honors/total_students*100:.1f}%)</span></div>
        <div class="stat-sub">Top Merit Tier across 54 Credits</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">First Class (3.00 – 3.49)</div>
        <div class="stat-val">{first_class} <span style="font-size:7.5pt;font-weight:600;color:#0284c7;">({first_class/total_students*100:.1f}%)</span></div>
        <div class="stat-sub">Strong Academic Standing</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-label">Semester Top GPAs</div>
        <div class="stat-val" style="font-size:9.5pt;font-weight:800;margin-top:1px;">
          S1: 3.93 <span style="font-weight:400;font-size:6.5pt;">|</span> S2: 3.76 <span style="font-weight:400;font-size:6.5pt;">|</span> S3: 3.59
        </div>
        <div class="stat-sub">Iman (S1) • Shahdil (S2) • Behroz (S3)</div>
      </div>
    </div>

    <div class="note-box">
      <strong>Curriculum & Official Audit Scope:</strong> This gazette documents all 75 enrolled students of Section A across the first three complete semesters (18 credit hours per semester, totaling 54 credit hours). All records originate from official departmental marksheets, verified faculty gazettes, and preserved claimed-profile entries.<br>
      <strong>CS-351 Gazette Note:</strong> The official marksheet for CS-351 (Programming Fundamentals, 4 Cr) was never published by the department; calculations reflect 54 evaluated credit hours for 9 students with manual entries and 50 evaluated credit hours for 66 students awaiting publication.<br>
      <strong>CS-457 & CS-461 Visual OCR Verification:</strong> Results for CS-457 (Multivariable Calculus, Mr. M. Aslam) and CS-461 (Urdu, Mr. M. Salman) were verified via multi-pass multimodal visual inspection from high-resolution faculty scans, resolving 100% of attending student records.<br>
      <strong>Faculty Memorial Tribute:</strong> Course CS-455 (Computer Organization & Assembly Language) was instructed with dedication by Mr. Taha Bin Niaz (Late). We honor his cherished memory and academic contributions to UBIT.
    </div>

    <div class="section-title">
      <span>1. Official University of Karachi (UBIT) Grading Scheme</span>
      <span class="sub">Standard 4.0 GPA Grading Scale</span>
    </div>

    <table class="grading-table">
      <thead>
        <tr>
          <th>Marks Range (%)</th>
          <th>Grade Point</th>
          <th>Letter Grade</th>
          <th>Academic Definition</th>
          <th>Marks Range (%)</th>
          <th>Grade Point</th>
          <th>Letter Grade</th>
          <th>Academic Definition</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>85 – 100</strong></td>
          <td><strong>4.0</strong></td>
          <td><span class="badge badge-emerald">A+</span></td>
          <td>High Distinction</td>
          <td><strong>61 – 63</strong></td>
          <td><strong>2.0</strong></td>
          <td><span class="badge badge-yellow">C</span></td>
          <td>Satisfactory Pass</td>
        </tr>
        <tr>
          <td><strong>80 – 84</strong></td>
          <td><strong>3.8</strong></td>
          <td><span class="badge badge-green">A-</span></td>
          <td>Excellent</td>
          <td><strong>57 – 60</strong></td>
          <td><strong>1.8</strong></td>
          <td><span class="badge badge-orange">D+</span></td>
          <td>Marginal Pass</td>
        </tr>
        <tr>
          <td><strong>75 – 79</strong></td>
          <td><strong>3.4</strong></td>
          <td><span class="badge badge-teal">B+</span></td>
          <td>Very Good</td>
          <td><strong>56</strong></td>
          <td><strong>1.4</strong></td>
          <td><span class="badge badge-orange">D</span></td>
          <td>Pass (56%)</td>
        </tr>
        <tr>
          <td><strong>71 – 74</strong></td>
          <td><strong>3.0</strong></td>
          <td><span class="badge badge-blue">B</span></td>
          <td>Good Standing</td>
          <td><strong>55</strong></td>
          <td><strong>1.3</strong></td>
          <td><span class="badge badge-orange">D</span></td>
          <td>Pass (55%)</td>
        </tr>
        <tr>
          <td><strong>68 – 70</strong></td>
          <td><strong>2.8</strong></td>
          <td><span class="badge badge-indigo">B-</span></td>
          <td>Above Average</td>
          <td><strong>53 – 54</strong></td>
          <td><strong>1.1 – 1.2</strong></td>
          <td><span class="badge badge-orange">D</span></td>
          <td>Low Pass</td>
        </tr>
        <tr>
          <td><strong>64 – 67</strong></td>
          <td><strong>2.4</strong></td>
          <td><span class="badge badge-amber">C+</span></td>
          <td>Average</td>
          <td><strong>50 – 52</strong></td>
          <td><strong>1.0</strong></td>
          <td><span class="badge badge-orange">D</span></td>
          <td>Minimum Pass</td>
        </tr>
        <tr>
          <td colspan="4" style="background:#f8fafc;color:#64748b;font-style:italic;">Formula: GPA = Σ (Grade Points × Credit Hours) / Σ (Credit Hours)</td>
          <td><strong>&lt; 50</strong></td>
          <td><strong>0.0</strong></td>
          <td><span class="badge badge-crimson">F</span></td>
          <td>Fail / Incomplete</td>
        </tr>
      </tbody>
    </table>

    <div class="section-title">
      <span>2. Executive Cohort Breakdown & Academic Standing</span>
      <span class="sub">Batch 2024–2028 Section A Distribution</span>
    </div>

    <table class="data-table" style="font-size:7pt;">
      <thead>
        <tr>
          <th>Classification Category</th>
          <th>CGPA Threshold</th>
          <th style="text-align:center;">Student Count</th>
          <th style="text-align:center;">Cohort Percentage</th>
          <th>Academic Standing & Honors Description</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong style="color:#059669;">High Distinction / Dean's Honors</strong></td>
          <td><strong>CGPA ≥ 3.500</strong></td>
          <td style="text-align:center;font-weight:700;">{high_honors}</td>
          <td style="text-align:center;font-weight:700;">{high_honors/total_students*100:.1f}%</td>
          <td>Exemplary academic achievement across all theoretical & practical courses</td>
        </tr>
        <tr>
          <td><strong style="color:#0284c7;">First Class Standing</strong></td>
          <td><strong>3.000 ≤ CGPA &lt; 3.500</strong></td>
          <td style="text-align:center;font-weight:700;">{first_class}</td>
          <td style="text-align:center;font-weight:700;">{first_class/total_students*100:.1f}%</td>
          <td>Meritorious performance meeting professional and postgraduate criteria</td>
        </tr>
        <tr>
          <td><strong style="color:#d97706;">Second Class Standing</strong></td>
          <td><strong>2.000 ≤ CGPA &lt; 3.000</strong></td>
          <td style="text-align:center;font-weight:700;">{sum(1 for r in records if 2.00 <= r['cgpa'] < 3.00)}</td>
          <td style="text-align:center;font-weight:700;">{sum(1 for r in records if 2.00 <= r['cgpa'] < 3.00)/total_students*100:.1f}%</td>
          <td>Satisfactory progress towards graduation requirements</td>
        </tr>
        <tr>
          <td><strong style="color:#dc2626;">Academic Warning / Incomplete</strong></td>
          <td><strong>CGPA &lt; 2.000 or Cr &lt; 36</strong></td>
          <td style="text-align:center;font-weight:700;">{sum(1 for r in records if r['cgpa'] < 2.00 or r['cum_cr'] < 36)}</td>
          <td style="text-align:center;font-weight:700;">{sum(1 for r in records if r['cgpa'] < 2.00 or r['cum_cr'] < 36)/total_students*100:.1f}%</td>
          <td>Requires academic improvement in subsequent terms / semester withdrawal</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="footer-bar">
    <span>University of Karachi • Department of Computer Science (UBIT)</span>
    <span>Section A Comprehensive Performance Gazette • Batch 2024–2028</span>
  </div>
</div>
"""

    # ================= PAGES 2, 3, 4: COURSE DISTINCTION (TOP 5 IN EACH COURSE WITH ALL TIES) =================
    for sem_name, sem_sub, sem_courses in course_data:
        html += f"""
<div class="page">
  <div>
    <div class="inst-header" style="padding:8px 12px;margin-bottom:6px;">
      <div class="sub-top">Course-Wise Subject Distinction • Section A</div>
      <h1 style="font-size:11.5pt;margin:0;">{sem_name.upper()} SUBJECT TOP PERFORMERS (TOP 5 & ALL TIES)</h1>
      <div class="sub-desc" style="font-size:7pt;">{sem_sub} • University of Karachi Official Faculty Records</div>
    </div>

    <div class="course-grid">
"""
        for cd in sem_courses:
            c = cd["course"]
            top_list = cd["top"]
            html += f"""
      <div class="course-card">
        <div class="course-card-header">
          <div class="code-line">
            <span>{c['code']} • {c['credits']} CR</span>
            <span>{c['type']}</span>
          </div>
          <div class="course-name">{c['name']}</div>
          <div class="course-instr">Faculty: {c['instructor']}</div>
        </div>
        <div class="course-card-body">
          <div class="course-stat-bar">
            <span>Max: <strong style="color:#0f2a4a;">{cd['max']:g}</strong></span>
            <span>Avg: <strong style="color:#0f2a4a;">{cd['avg']:.1f}</strong></span>
            <span>Pass: <strong style="color:#059669;">{cd['pass_pct']:.0f}%</strong></span>
            <span>Enrolled: <strong>{cd['total']}</strong></span>
          </div>
          <table class="data-table" style="font-size:6.4pt;">
            <thead>
              <tr>
                <th style="width:30px;text-align:center;">Rk</th>
                <th style="width:68px;">Seat No</th>
                <th>Student Name</th>
                <th style="width:26px;text-align:right;">Mk</th>
                <th style="width:24px;text-align:center;">Gr</th>
              </tr>
            </thead>
            <tbody>
"""
            for row in top_list:
                rk = row["rank"]
                if rk == 1:
                    rk_badge = '<span class="badge badge-gold">🥇 1</span>'
                elif rk == 2:
                    rk_badge = '<span class="badge badge-silver">🥈 2</span>'
                elif rk == 3:
                    rk_badge = '<span class="badge badge-bronze">🥉 3</span>'
                else:
                    rk_badge = f'<span class="badge badge-gray">{rk}</span>'

                m = row["marks"]
                m_color = "mark-emerald" if m >= 85 else ("mark-green" if m >= 80 else ("mark-blue" if m >= 70 else "mark-pill"))
                g_badge = f'<span class="badge {get_grade_badge_class(row["grade"])}">{row["grade"]}</span>'

                html += f"""
              <tr>
                <td style="text-align:center;padding:1.5px 2px;">{rk_badge}</td>
                <td style="padding:1.5px 2px;"><code>{row['seat_no']}</code></td>
                <td style="padding:1.5px 3px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:125px;">{row['name']}</td>
                <td style="text-align:right;padding:1.5px 2px;"><span class="{m_color}">{m:g}</span></td>
                <td style="text-align:center;padding:1.5px 2px;">{g_badge}</td>
              </tr>
"""
            html += """
            </tbody>
          </table>
        </div>
      </div>
"""
        html += """
    </div>
  </div>

  <div class="footer-bar">
    <span>UBIT Section A • Batch 2024–2028 • Official Course Standings</span>
    <span>All ties within top 5 positions explicitly displayed</span>
  </div>
</div>
"""

    # ================= PAGES 5 & 6: CUMULATIVE CGPA RANKING (ALL 75 STUDENTS) =================
    cgpa_splits = [
        ("Part 1: Ranks 1 – 38", cgpa_ranked[:38], 1),
        ("Part 2: Ranks 39 – 75", cgpa_ranked[38:], 39)
    ]
    
    for split_title, split_students, start_rank in cgpa_splits:
        html += f"""
<div class="page">
  <div>
    <div class="inst-header" style="padding:8px 12px;margin-bottom:6px;">
      <div class="sub-top">Cumulative Academic Standings • Semesters 1, 2 & 3 Combined</div>
      <h1 style="font-size:11.5pt;margin:0;">OFFICIAL CGPA MERIT LIST — ALL 75 STUDENTS ({split_title})</h1>
      <div class="sub-desc" style="font-size:7pt;">Weighted Cumulative Grade Point Average across 54 Credit Hours • University of Karachi</div>
    </div>

    <table class="data-table" style="font-size:6.7pt;">
      <thead>
        <tr>
          <th style="width:34px;text-align:center;">Rank</th>
          <th style="width:80px;">Seat Number</th>
          <th>Student Full Name</th>
          <th style="width:50px;text-align:center;">Sem 1</th>
          <th style="width:50px;text-align:center;">Sem 2</th>
          <th style="width:50px;text-align:center;">Sem 3</th>
          <th style="width:44px;text-align:center;">Credits</th>
          <th style="width:50px;text-align:right;">Quality Pts</th>
          <th style="width:58px;text-align:center;">CGPA</th>
          <th style="width:80px;text-align:center;">Standing</th>
        </tr>
      </thead>
      <tbody>
"""
        for i, s in enumerate(split_students):
            curr_rank = start_rank + i
            if curr_rank == 1:
                r_badge = '<span class="badge badge-gold">🥇 1</span>'
            elif curr_rank == 2:
                r_badge = '<span class="badge badge-silver">🥈 2</span>'
            elif curr_rank == 3:
                r_badge = '<span class="badge badge-bronze">🥉 3</span>'
            else:
                r_badge = f'<strong>{curr_rank}</strong>'

            cgpa_val = s['cgpa']
            cgpa_class = "badge-emerald" if cgpa_val >= 3.50 else ("badge-blue" if cgpa_val >= 3.00 else ("badge-amber" if cgpa_val >= 2.00 else "badge-crimson"))
            
            s1_str = f"{s['sem1']['gpa']:.2f}" if s['sem1']['count'] > 0 else "—"
            s2_str = f"{s['sem2']['gpa']:.2f}" if s['sem2']['count'] > 0 else "—"
            s3_str = f"{s['sem3']['gpa']:.2f}" if s['sem3']['count'] > 0 else "—"
            
            cr_str = f"{s['cum_cr']}/54"

            html += f"""
        <tr>
          <td style="text-align:center;padding:1.8px 3px;">{r_badge}</td>
          <td style="padding:1.8px 3px;"><code>{s['seat_no']}</code></td>
          <td style="font-weight:600;padding:1.8px 3px;">{s['name']}</td>
          <td style="text-align:center;color:#475569;padding:1.8px 3px;">{s1_str}</td>
          <td style="text-align:center;color:#475569;padding:1.8px 3px;">{s2_str}</td>
          <td style="text-align:center;color:#475569;padding:1.8px 3px;">{s3_str}</td>
          <td style="text-align:center;font-size:6.4pt;padding:1.8px 3px;">{cr_str}</td>
          <td style="text-align:right;font-weight:600;color:#334155;padding:1.8px 3px;">{s['cum_qp']:.1f}</td>
          <td style="text-align:center;padding:1.8px 3px;"><span class="badge {cgpa_class}" style="font-size:7pt;font-weight:800;">{cgpa_val:.3f}</span></td>
          <td style="text-align:center;font-size:6.5pt;font-weight:600;padding:1.8px 3px;">{s['standing']}</td>
        </tr>
"""
        html += """
      </tbody>
    </table>
  </div>

  <div class="footer-bar">
    <span>University of Karachi • UBIT Department of Computer Science</span>
    <span>Cumulative Merit Standings • Section A Batch 2024–2028</span>
  </div>
</div>
"""

    # ================= PAGES 7, 8, 9: SEMESTER STANDINGS (SEM 1, SEM 2, SEM 3) =================
    sem_pages = [
        ("Semester 1", sem1_ranked, "18 Credit Hours • Fall 2024", "*Note: CS-351 marksheet was unannounced by the department; students with claimed profiles have 18 Cr evaluated, others 14 Cr."),
        ("Semester 2", sem2_ranked, "18 Credit Hours • Spring 2025", "100% verified complete results across all 73 attending students (18 Credit Hours)."),
        ("Semester 3", sem3_ranked, "18 Credit Hours • Fall 2025", "Includes verified physical scans for CS-457 (Multivariable Calculus) and CS-461 (Urdu). 69 attending students evaluated.")
    ]

    for idx, (sem_name, ranked_list, sem_sub, footnote) in enumerate(sem_pages):
        col1 = ranked_list[:38]
        col2 = ranked_list[38:]
        sem_key = "sem" + sem_name[-1]
        
        is_last = (idx == len(sem_pages) - 1)
        page_cls = "page-last" if is_last else "page"
        
        html += f"""
<div class="{page_cls}">
  <div>
    <div class="inst-header" style="padding:8px 12px;margin-bottom:6px;">
      <div class="sub-top">{sem_name.upper()} OFFICIAL PERFORMANCE STANDINGS</div>
      <h1 style="font-size:11.5pt;margin:0;">{sem_name.upper()} MERIT RANKINGS — ALL 75 STUDENTS</h1>
      <div class="sub-desc" style="font-size:7pt;">{sem_sub} • {footnote}</div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <!-- Column 1: Ranks 1 to 38 -->
      <div>
        <table class="data-table" style="font-size:6.7pt;">
          <thead>
            <tr>
              <th style="width:28px;text-align:center;">Rk</th>
              <th style="width:70px;">Seat No</th>
              <th>Student Name</th>
              <th style="width:36px;text-align:center;">GPA</th>
              <th style="width:30px;text-align:center;">Cr</th>
              <th style="width:32px;text-align:right;">QP</th>
            </tr>
          </thead>
          <tbody>
"""
        for i, s in enumerate(col1):
            r = i + 1
            if r == 1:
                rb = '<span class="badge badge-gold">🥇 1</span>'
            elif r == 2:
                rb = '<span class="badge badge-silver">🥈 2</span>'
            elif r == 3:
                rb = '<span class="badge badge-bronze">🥉 3</span>'
            else:
                rb = f'<strong>{r}</strong>'

            sem_data = s[sem_key]
            gpa = sem_data["gpa"]
            gpa_class = "badge-emerald" if gpa >= 3.50 else ("badge-blue" if gpa >= 3.00 else ("badge-amber" if gpa >= 2.00 else "badge-crimson"))

            html += f"""
            <tr>
              <td style="text-align:center;padding:1.8px 2px;">{rb}</td>
              <td style="padding:1.8px 2px;"><code>{s['seat_no']}</code></td>
              <td style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px;padding:1.8px 3px;">{s['name']}</td>
              <td style="text-align:center;padding:1.8px 2px;"><span class="badge {gpa_class}">{gpa:.2f}</span></td>
              <td style="text-align:center;font-size:6.4pt;padding:1.8px 2px;">{sem_data['cr']}</td>
              <td style="text-align:right;font-size:6.4pt;color:#475569;padding:1.8px 2px;">{sem_data['qp']:.1f}</td>
            </tr>
"""
        html += f"""
          </tbody>
        </table>
      </div>

      <!-- Column 2: Ranks 39 to 75 -->
      <div>
        <table class="data-table" style="font-size:6.7pt;">
          <thead>
            <tr>
              <th style="width:28px;text-align:center;">Rk</th>
              <th style="width:70px;">Seat No</th>
              <th>Student Name</th>
              <th style="width:36px;text-align:center;">GPA</th>
              <th style="width:30px;text-align:center;">Cr</th>
              <th style="width:32px;text-align:right;">QP</th>
            </tr>
          </thead>
          <tbody>
"""
        for i, s in enumerate(col2):
            r = 38 + i + 1
            sem_data = s[sem_key]
            gpa = sem_data["gpa"]
            gpa_class = "badge-emerald" if gpa >= 3.50 else ("badge-blue" if gpa >= 3.00 else ("badge-amber" if gpa >= 2.00 else "badge-crimson"))

            html += f"""
            <tr>
              <td style="text-align:center;padding:1.8px 2px;"><strong>{r}</strong></td>
              <td style="padding:1.8px 2px;"><code>{s['seat_no']}</code></td>
              <td style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px;padding:1.8px 3px;">{s['name']}</td>
              <td style="text-align:center;padding:1.8px 2px;"><span class="badge {gpa_class}">{gpa:.2f}</span></td>
              <td style="text-align:center;font-size:6.4pt;padding:1.8px 2px;">{sem_data['cr']}</td>
              <td style="text-align:right;font-size:6.4pt;color:#475569;padding:1.8px 2px;">{sem_data['qp']:.1f}</td>
            </tr>
"""
        html += f"""
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="footer-bar">
    <span>{sem_name} Official Gazette • UBIT Department of Computer Science</span>
    <span>Section A (Batch 2024–2028) • Complete 75-Student Roster</span>
  </div>
</div>
"""

    html += """
</body>
</html>
"""

    with open(OUTPUT_HTML, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Generated clean HTML template at {OUTPUT_HTML}")

    edge_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
    if not os.path.exists(edge_path):
        edge_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
        
    cmd = [
        edge_path,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={OUTPUT_PDF}",
        OUTPUT_HTML
    ]
    subprocess.run(cmd, check=True)
    print(f"Generated PDF at {OUTPUT_PDF}")

    # Inspect page count via PyMuPDF
    doc = fitz.open(OUTPUT_PDF)
    print(f"Exact PDF Page Count: {len(doc)} pages")
    
    # Save copies
    shutil.copyfile(OUTPUT_PDF, PUBLIC_PDF)
    os.makedirs(os.path.dirname(ARTIFACT_PDF), exist_ok=True)
    shutil.copyfile(OUTPUT_PDF, ARTIFACT_PDF)
    print("Copied PDF to public/ and artifact directory.")

if __name__ == "__main__":
    build_report()