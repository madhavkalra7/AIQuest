from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from pathlib import Path

ROOT = Path(__file__).parent
OUT = ROOT / "AIQuest_Platform_Overview.docx"

NAVY = "111936"
PURPLE = "6941C6"
CYAN = "09A9C8"
PALE = "F3F5FA"
WHITE = "FFFFFF"
INK = RGBColor(24, 31, 55)
MUTED = RGBColor(83, 91, 115)


def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margin(cell, top=120, start=140, bottom=120, end=140):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_cell_text(cell, text, bold=False, color=None, size=9.5):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    r.bold = bold
    r.font.name = "Aptos"
    r.font.size = Pt(size)
    if color:
        r.font.color.rgb = RGBColor.from_string(color)


def add_field(paragraph, field):
    run = paragraph.add_run()
    fld_char1 = OxmlElement("w:fldChar")
    fld_char1.set(qn("w:fldCharType"), "begin")
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = field
    fld_char2 = OxmlElement("w:fldChar")
    fld_char2.set(qn("w:fldCharType"), "end")
    run._r.extend([fld_char1, instr_text, fld_char2])


def add_page_number(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run("AIQuest  |  Platform Overview  •  ")
    add_field(p, "PAGE")
    for r in p.runs:
        r.font.name = "Aptos"
        r.font.size = Pt(8)
        r.font.color.rgb = MUTED


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.add_run(text)
    return p


def add_body(doc, text, bold_lead=None):
    p = doc.add_paragraph(style="Body Text")
    if bold_lead and text.startswith(bold_lead):
        p.add_run(bold_lead).bold = True
        p.add_run(text[len(bold_lead):])
    else:
        p.add_run(text)
    return p


def add_bullets(doc, items):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.add_run(item)


def add_callout(doc, title, text, fill=PALE):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    c = t.cell(0, 0)
    shade(c, fill)
    set_cell_margin(c, 170, 220, 170, 220)
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run(title.upper())
    r.bold = True
    r.font.name = "Aptos Display"
    r.font.size = Pt(10)
    r.font.color.rgb = RGBColor.from_string(PURPLE)
    p2 = c.add_paragraph(text)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.08
    for r in p2.runs:
        r.font.name = "Aptos"
        r.font.size = Pt(10)
        r.font.color.rgb = INK
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(0.72)
sec.bottom_margin = Inches(0.65)
sec.left_margin = Inches(0.78)
sec.right_margin = Inches(0.78)
add_page_number(sec)

styles = doc.styles
styles["Normal"].font.name = "Aptos"
styles["Normal"].font.size = Pt(10.5)
styles["Normal"].font.color.rgb = INK
styles["Body Text"].font.name = "Aptos"
styles["Body Text"].font.size = Pt(10.5)
styles["Body Text"].font.color.rgb = INK
styles["Body Text"].paragraph_format.space_after = Pt(7)
styles["Body Text"].paragraph_format.line_spacing = 1.12
for level, size, color in ((1, 22, NAVY), (2, 14, PURPLE), (3, 11, CYAN)):
    s = styles[f"Heading {level}"]
    s.font.name = "Aptos Display"
    s.font.size = Pt(size)
    s.font.bold = True
    s.font.color.rgb = RGBColor.from_string(color)
    s.paragraph_format.space_before = Pt(12 if level == 1 else 8)
    s.paragraph_format.space_after = Pt(6)
styles["List Bullet"].font.name = "Aptos"
styles["List Bullet"].font.size = Pt(10.2)
styles["List Bullet"].font.color.rgb = INK
styles["List Bullet"].paragraph_format.space_after = Pt(4)

# Cover
cover = doc.add_table(rows=1, cols=1)
cover.alignment = WD_TABLE_ALIGNMENT.CENTER
cell = cover.cell(0, 0)
shade(cell, NAVY)
set_cell_margin(cell, 520, 420, 500, 420)
logo = ROOT / "frontend/public/2dassets/logo.png"
if logo.exists():
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(logo), width=Inches(1.55))
p = cell.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("AIQUEST")
r.bold = True; r.font.name = "Aptos Display"; r.font.size = Pt(34); r.font.color.rgb = RGBColor.from_string(WHITE)
p2 = cell.add_paragraph()
p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p2.add_run("GAMIFIED AI LEARNING PLATFORM")
r.bold = True; r.font.name = "Aptos Display"; r.font.size = Pt(17); r.font.color.rgb = RGBColor.from_string("59D8ED")
p3 = cell.add_paragraph()
p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
p3.paragraph_format.space_before = Pt(14)
r = p3.add_run("Platform Overview")
r.font.name = "Aptos"; r.font.size = Pt(13); r.font.color.rgb = RGBColor.from_string(WHITE)
p4 = cell.add_paragraph()
p4.alignment = WD_ALIGN_PARAGRAPH.CENTER
p4.paragraph_format.space_before = Pt(28)
r = p4.add_run("A practical, mission-based environment where students learn how modern AI systems work by building, testing, and improving them.")
r.font.name = "Aptos"; r.font.size = Pt(11); r.font.color.rgb = RGBColor.from_string("DCE7FF")

doc.add_page_break()

add_heading(doc, "Executive Summary", 1)
add_body(doc, "AIQuest is a gamified AI learning platform designed to help students understand artificial intelligence through guided practice—not passive theory alone. Students enter a visual adventure map, progress through themed learning worlds, complete structured missions, interact with AI concepts, and earn rewards as their skills grow.")
add_body(doc, "The platform makes modern topics such as prompt design, context, AI reasoning, embeddings, retrieval-augmented generation (RAG), tool use, agents, planning, hallucination awareness, and evidence-based AI behavior approachable for younger learners. Instead of beginning with complex code, students manipulate visual blocks, make decisions, solve challenges, and observe how an AI system responds.")
add_callout(doc, "Core proposition", "Learn AI by building AI. Each mission turns an abstract concept into an action the student can see, test, correct, and remember.")

add_heading(doc, "What Is an AI Learning Platform?", 1)
add_body(doc, "An AI learning platform is a digital environment that teaches learners both how to use AI effectively and how AI-powered systems are assembled. AIQuest focuses on applied understanding: students learn what instructions, data, tools, memory, retrieval, and safety decisions do inside an AI workflow.")
add_body(doc, "AIQuest combines three layers in one student experience:")
add_bullets(doc, [
    "Learning content: short concept cards, definitions, examples, mentor guidance, and concept-check quizzes.",
    "Hands-on practice: visual AI pipelines and purpose-built mini-games in which students configure, retrieve, rank, plan, and validate.",
    "Motivation and progression: missions, unlockable worlds, XP, coins, levels, achievements, a leaderboard, avatars, and workspace themes."
])

add_heading(doc, "The Student Experience", 1)
flow = doc.add_table(rows=1, cols=5)
flow.alignment = WD_TABLE_ALIGNMENT.CENTER
flow.autofit = False
labels = [("1", "Enter a world"), ("2", "Learn the idea"), ("3", "Complete a mission"), ("4", "Receive feedback"), ("5", "Earn and progress")]
for i, (n, label) in enumerate(labels):
    c = flow.cell(0,i); shade(c, NAVY if i % 2 == 0 else PURPLE); set_cell_margin(c,160,90,160,90)
    p = c.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(n); r.bold=True; r.font.size=Pt(15); r.font.color.rgb=RGBColor.from_string("59D8ED")
    p2 = c.add_paragraph(label); p2.alignment=WD_ALIGN_PARAGRAPH.CENTER
    for r in p2.runs: r.font.size=Pt(8.5); r.font.bold=True; r.font.color.rgb=RGBColor.from_string(WHITE)

doc.add_page_break()

add_heading(doc, "What Students Learn", 1)
add_body(doc, "The implemented curriculum progresses from foundational interaction with language models to more advanced AI-system thinking. The learning coverage includes:")
learning = [
    ("Prompting foundations", "Prompts, roles/personas, clear instructions, variables, and factual context."),
    ("Logic and responsible behavior", "Classification-style logic, constraints, simple guardrails, and recognizing why instructions matter."),
    ("AI memory and retrieval", "Chunking, embeddings, semantic similarity, top-k retrieval, RAG, and hallucination awareness."),
    ("Tools and agents", "Tool selection, function calling, planning, Think–Act–Observe loops, reflection, and recovery from failure."),
    ("Integrated AI judgment", "Evidence checking, uncertainty, source quality, grounded answers, human control, and combining multiple AI capabilities in capstone-style adventures.")
]
t = doc.add_table(rows=1, cols=2); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.style="Table Grid"
set_cell_text(t.cell(0,0), "LEARNING AREA", True, WHITE); set_cell_text(t.cell(0,1), "STUDENT OUTCOME", True, WHITE)
shade(t.cell(0,0), NAVY); shade(t.cell(0,1), NAVY); set_repeat_table_header(t.rows[0])
for area, outcome in learning:
    cells=t.add_row().cells
    set_cell_text(cells[0], area, True, PURPLE); set_cell_text(cells[1], outcome)
    for c in cells: set_cell_margin(c)

add_heading(doc, "A World-Based Learning Journey", 1)
add_body(doc, "The platform offers many themed learning worlds and interactive games. These worlds unlock progressively, allowing students to move from focused fundamentals to connected AI-system challenges. Across the journey, learners explore prompt building, logic, memory and retrieval, AI agents, complete RAG pipelines, and integrated AI decision-making.")
add_body(doc, "Each world uses a different interaction style suited to the concept. Students may build a node-based pipeline, drag and rank knowledge cards, guide an agent through tool stations, walk through a 3D RAG environment, or make evidence-based decisions in a narrative mission. This variety helps maintain attention while repeatedly reinforcing the relationship between input, process, evidence, and output.")
add_callout(doc, "Designed progression", "Content is gated by mission completion: a learner begins with the first world, completes missions in sequence, and unlocks later worlds as prior skills are demonstrated.", "EAF8FB")

add_heading(doc, "Two Representative Game Experiences", 1)
add_heading(doc, "1. Visual AI Builder — Story Bot", 2)
add_body(doc, "In an early mission, the student works on a visual canvas containing Input, Prompt, and LLM blocks. The task is to connect the blocks, improve the prompt by assigning the AI a storyteller role, enter a topic, and run the pipeline. The platform validates the required structure and displays the generated result.")
add_body(doc, "What the student learns: an AI response is shaped by the instruction it receives; roles focus tone and expertise; connected components form a working AI workflow; and testing is part of the build process.")

add_heading(doc, "2. The Reading Room — Retrieval Game", 2)
add_body(doc, "In this five-round mini-game, the student retrieves the correct knowledge cards for a question and places them into the AI's answer zone. Distractor cards make the learner distinguish genuinely useful evidence from irrelevant information. A concept check and a plain-language recap reinforce why an AI may bluff or hallucinate when it lacks reliable notes.")
add_body(doc, "What the student learns: retrieval brings relevant facts into an AI response; semantic relevance matters more than superficial word overlap; and grounded answers are more trustworthy than unsupported guesses.")

doc.add_page_break()

add_heading(doc, "How Gamification Works", 1)
gamification = [
    ("Quest map", "Many themed worlds and games provide a clear sense of journey and discovery."),
    ("Mission unlocking", "Missions and worlds open progressively after prerequisite completion."),
    ("XP and levels", "Completed missions award XP; accumulated XP advances the learner through platform levels."),
    ("Coins", "Missions and first-time correct concept quizzes award coins."),
    ("Achievements", "Badges recognize milestones such as first mission, world completion, quiz progress, XP, and coin accumulation."),
    ("Customization", "Coins can unlock robot companion skins and visual workspace themes."),
    ("Leaderboard", "The platform displays learner rankings by XP, with a guest-mode experience and account-based leaderboard support."),
    ("Guided companion", "An on-screen character introduces the dashboard and guides students through mission steps."),
    ("Immediate feedback", "Games show success, correction, explanations, objectives, and recap messages during learning.")
]
t = doc.add_table(rows=1, cols=2); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.style="Table Grid"
set_cell_text(t.cell(0,0), "MECHANIC", True, WHITE); set_cell_text(t.cell(0,1), "ROLE IN LEARNING", True, WHITE)
shade(t.cell(0,0), PURPLE); shade(t.cell(0,1), PURPLE); set_repeat_table_header(t.rows[0])
for a,b in gamification:
    cells=t.add_row().cells; set_cell_text(cells[0],a,True,CYAN); set_cell_text(cells[1],b)
    for c in cells: set_cell_margin(c)

add_heading(doc, "Benefits for Students", 1)
add_bullets(doc, [
    "Turns difficult AI vocabulary into visible, interactive experiences.",
    "Builds practical understanding through creation, experimentation, and correction.",
    "Develops structured thinking: defining a goal, ordering steps, selecting evidence, and evaluating output.",
    "Introduces responsible AI habits, including checking sources, spotting hallucinations, explaining uncertainty, and keeping people in control.",
    "Supports motivation through short goals, rewards, progress visibility, collectibles, and varied game formats.",
    "Allows concepts to be revisited through learning cards and quizzes outside the main missions.",
    "Provides a gradual path from beginner-friendly prompting to integrated RAG and agent workflows."
])

add_heading(doc, "Illustrative Learning Session", 1)
session = doc.add_table(rows=1, cols=3); session.alignment=WD_TABLE_ALIGNMENT.CENTER; session.style="Table Grid"
for i,h in enumerate(("PHASE", "STUDENT ACTION", "LEARNING PURPOSE")):
    set_cell_text(session.cell(0,i),h,True,WHITE); shade(session.cell(0,i),PURPLE)
set_repeat_table_header(session.rows[0])
rows = [
    ("Discover", "Select an available world and review the mission goal.", "Creates context and a clear objective."),
    ("Understand", "Read mentor guidance and inspect the starting system or game state.", "Introduces the concept in approachable language."),
    ("Build / Decide", "Connect blocks, choose evidence, equip tools, or plan an ordered route.", "Turns knowledge into an applied decision."),
    ("Test", "Run the workflow or submit the game action.", "Makes cause and effect visible."),
    ("Improve", "Use feedback to correct the configuration or answer.", "Encourages iteration and error recovery."),
    ("Consolidate", "Complete a concept check and review the recap.", "Reinforces the transferable idea."),
    ("Progress", "Receive XP and coins and unlock the next challenge.", "Recognizes effort and sustains momentum.")
]
for row in rows:
    cells=session.add_row().cells
    for i,val in enumerate(row): set_cell_text(cells[i],val,bold=(i==0),color=(CYAN if i==0 else None))
    for c in cells: set_cell_margin(c)

add_heading(doc, "Implementation Scope Note", 1)
add_callout(doc, "Accuracy statement", "This overview describes capabilities verified in the current AIQuest codebase. AI model execution depends on valid provider credentials and deployment configuration. References to parent/teacher dashboards, comprehensive safety moderation, or other future-facing features have not been represented here as delivered capabilities unless supported by the functional implementation.", "FFF5E8")

add_heading(doc, "Conclusion", 1)
add_body(doc, "AIQuest makes AI education active, understandable, and motivating. Students do not simply ask an AI questions; they learn how instructions shape results, how evidence grounds answers, how tools extend capability, how agents plan and recover, and why human judgment remains important. Through its guided worlds, varied games, visual building environment, and reward system, the platform provides a strong foundation for practical AI literacy in a student-friendly format.")

# Document properties and polish
doc.core_properties.title = "AIQuest Gamified AI Learning Platform — Overview"
doc.core_properties.subject = "Verified platform overview, student benefits, learning outcomes, and gamification"
doc.core_properties.author = "AIQuest"

for section in doc.sections:
    section.header_distance = Inches(0.3)
    section.footer_distance = Inches(0.3)

doc.save(OUT)
print(OUT)
