"""
Script to generate the Official Academic Standings & Comprehensive Merit Report for Section A (Batch 2024-2028).
Produces an executive-grade, beautifully formatted PDF report via Headless Chromium / Edge.
"""

import json
import os
import subprocess
import sys
from datetime import datetime

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RESULTS_JSON = os.path.join(BASE_DIR, "public", "fallback-results.json")
OUTPUT_HTML = os.path.join(BASE_DIR, "scratch", "academic_report.html")
OUTPUT_PDF = os.path.join(BASE_DIR, "UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf")
PUBLIC_PDF = os.path.join(BASE_DIR, "public", "UBIT_SectionA_Academic_Standings_and_Merit_Report.pdf")

# 1. Course definitions
SEM1_COURSES = [
    {"code": "CS-351", "id": "cs351", "name": "Programming Fundamentals", "credits": 4, "type": "Theory + Lab", "instructor": "Mr. Badr Sami"},
    {"code": "CS-353", "id": "cs353", "name": "Intro to Information & Comm. Tech", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Zaeem Tariq"},
    {"code": "CS-355", "id": "cs355", "name": "Calculus & Analytical Geometry", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Aslam"},
    {"code": "CS-357", "id": "cs357", "name": "Applied Physics", "credits": 3, "type": "Theory + Lab", "instructor": "Ms. Farheen Shafiq"},
    {"code": "CS-359", "id": "cs359", "name": "Functional English", "credits": 3, "type": "Theory", "instructor": "Ms. Ayesha Khwaja & Mr. M. Qasim"},
    {"code": "CS-361", "id": "cs361", "name": "Islamic Studies / Ethics", "credits": 2, "type": "Theory", "instructor": "Dr. Waqar Hussain"}
]

SEM2_COURSES = [
    {"code": "CS-352", "id": "cs352", "name": "Object Oriented Concepts & Prog.", "credits": 4, "type": "Theory + Lab", "instructor": "Dr. Humera Tariq"},
    {"code": "CS-354", "id": "cs354", "name": "Digital Logic Design", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Bari Ahmed"},
    {"code": "CS-356", "id": "cs356", "name": "Linear Algebra", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Huzaifa"},
    {"code": "CS-358", "id": "cs358", "name": "Discrete Structures", "credits": 3, "type": "Theory", "instructor": "Ms. Maryam Feroze"},
    {"code": "CS-360", "id": "cs360", "name": "Communication & Presentation Skills", "credits": 3, "type": "Theory", "instructor": "Mr. Sami-ul-Huda"},
    {"code": "CS-362", "id": "cs362", "name": "Ideology & Constitution of Pakistan", "credits": 2, "type": "Theory", "instructor": "Dr. Mehrunnissa"}
]

SEM3_COURSES = [
    {"code": "CS-451", "id": "cs451", "name": "Data Structures & Applications", "credits": 4, "type": "Theory + Lab", "instructor": "Ms. Maryam Feroze"},
    {"code": "CS-453", "id": "cs453", "name": "Software Engineering Fundamentals", "credits": 3, "type": "Theory", "instructor": "Dr. Shaista Raees"},
    {"code": "CS-455", "id": "cs455", "name": "Computer Org. & Assembly Language", "credits": 3, "type": "Theory + Lab", "instructor": "Mr. Taha Bin Niaz (Late) / Mr. Mukesh Kumar"},
    {"code": "CS-457", "id": "cs457", "name": "Multivariable Calculus", "credits": 3, "type": "Theory", "instructor": "Mr. Muhammad Aslam"},
    {"code": "CS-459", "id": "cs459", "name": "Probability & Statistics", "credits": 3, "type": "Theory", "instructor": "Dr. Humera Bashir"},
    {"code": "CS-461", "id": "cs461", "name": "Urdu Language & Literature", "credits": 2, "type": "Theory", "instructor": "Mr. Muhammad Salman"}
]

ALL_SEMS = [
    ("Semester 1", SEM1_COURSES),
    ("Semester 2", SEM2_COURSES),
    ("Semester 3", SEM3_COURSES)
]

# 2. Grading functions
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

def main():
    with open(RESULTS_JSON, "r", encoding="utf-8") as f:
        students = json.load(f)

    # Compute stats for each student
    student_records = []
    for s in students:
        seat_no = s.get("seat_no")
        name = s.get("name")
        
        sem_stats = {}
        cum_qp = 0.0
        cum_cr = 0
        
        for sem_name, courses in ALL_SEMS:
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
            sem_stats[sem_name] = {
                "gpa": sgpa,
                "credits": scr,
                "qp": sqp,
                "count": count
            }
            cum_qp += sqp
            cum_cr += scr
            
        cgpa = (cum_qp / cum_cr) if cum_cr > 0 else 0.0
        student_records.append({
            "seat_no": seat_no,
            "name": name,
            "sem1": sem_stats["Semester 1"],
            "sem2": sem_stats["Semester 2"],
            "sem3": sem_stats["Semester 3"],
            "cum_cr": cum_cr,
            "cum_qp": cum_qp,
            "cgpa": cgpa
        })

    # Sortings
    cgpa_ranked = sorted(student_records, key=lambda x: (-x["cgpa"], -x["cum_qp"], x["seat_no"]))
    sem1_ranked = sorted(student_records, key=lambda x: (-x["sem1"]["gpa"], -x["sem1"]["qp"], x["seat_no"]))
    sem2_ranked = sorted(student_records, key=lambda x: (-x["sem2"]["gpa"], -x["sem2"]["qp"], x["seat_no"]))
    sem3_ranked = sorted(student_records, key=lambda x: (-x["sem3"]["gpa"], -x["sem3"]["qp"], x["seat_no"]))

    # Course Distinctions (Top 5 in each course with all ties)
    course_distinctions = {}
    for sem_name, courses in ALL_SEMS:
        course_distinctions[sem_name] = []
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
            scores.sort(key=lambda x: -x[0])
            
            # Competition rank <= 5
            top_list = []
            for item in scores:
                rank = 1 + sum(1 for x in scores if x[0] > item[0])
                if rank <= 5:
                    top_list.append({
                        "rank": rank,
                        "marks": item[0],
                        "seat_no": item[1],
                        "name": item[2],
                        "letter": get_letter_grade(item[0]),
                        "gp": get_gp(item[0])
                    })
                    
            # Compute course stats
            avg_m = (sum(x[0] for x in scores) / len(scores)) if scores else 0.0
            max_m = max((x[0] for x in scores), default=0.0)
            passed = sum(1 for x in scores if x[0] >= 50)
            pass_rate = (passed / len(scores) * 100) if scores else 0.0
            
            course_distinctions[sem_name].append({
                "course": c,
                "top": top_list,
                "total_students": len(scores),
                "avg_marks": avg_m,
                "max_marks": max_m,
                "pass_rate": pass_rate
            })

    # Summary Statistics
    total_students = len(students)
    top_cgpa = cgpa_ranked[0]
    first_class_honors = sum(1 for s in student_records if s["cgpa"] >= 3.50)
    first_class = sum(1 for s in student_records if 3.00 <= s["cgpa"] < 3.50)
    second_class = sum(1 for s in student_records if 2.00 <= s["cgpa"] < 3.00)
    avg_cgpa = sum(s["cgpa"] for s in student_records) / total_students

    print(f"Stats: Total {total_students}, Top CGPA: {top_cgpa['cgpa']:.3f} ({top_cgpa['name']})")
    print(f"Honors (>=3.5): {first_class_honors}, First Class (3.0-3.49): {first_class}")

if __name__ == "__main__":
    main()

