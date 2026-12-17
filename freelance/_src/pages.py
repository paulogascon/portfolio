"""Render every page of each studio sample to WebP for the in-page viewer.

Output: ../previews/pages/<slug>/01.webp, 02.webp, ... (1200px wide).
PPTX files are converted to PDF with LibreOffice first (not published).

    python freelance/_src/pages.py            # all samples
    python freelance/_src/pages.py rizal      # slugs containing "rizal"

Needs poppler (pdftoppm), LibreOffice (soffice) and Pillow.
"""
import os, subprocess, sys, tempfile, glob, shutil
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.dirname(HERE)
OUT = os.path.join(STUDIO, 'previews', 'pages')
SAMPLES = {
    'studio-services-guide': 'samples/pdf/Paulo_Creative_Studio_Services_Guide.pdf',
    'apa7-formatting-guide': 'samples/pdf/APA_7_Formatting_Quick_Reference.pdf',
    'va-onboarding-kit': 'samples/pdf/Virtual_Assistant_Client_Onboarding_Kit.pdf',
    'remote-security-checklist': 'samples/pdf/Remote_Work_Security_Checklist.pdf',
    'va-inbox-sop': 'samples/docx/Inbox_and_Calendar_Management_SOP.pdf',
    'resume-template-pack': 'samples/pdf/Resume_and_Cover_Letter_Template_Pack.pdf',
    'pptx-ai-education': 'samples/pptx/AI_in_Education_Opportunities_Risks.pptx',
    'pptx-rizal': 'samples/pptx/Life_and_Works_of_Jose_Rizal.pptx',
    'pptx-csi': 'samples/pptx/Crime_Scene_Investigation_Basics.pptx',
    'pptx-wellness': 'samples/pptx/Stress_Management_Student_Wellness.pptx',
}
WIDTH = 1200

def render(slug, rel, tmp):
    src = os.path.join(STUDIO, rel)
    if src.endswith('.pptx'):
        subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', tmp, src],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        src = os.path.join(tmp, os.path.splitext(os.path.basename(src))[0] + '.pdf')
    prefix = os.path.join(tmp, slug)
    subprocess.run(['pdftoppm', '-png', '-scale-to-x', str(WIDTH), '-scale-to-y', '-1', src, prefix], check=True, stderr=subprocess.DEVNULL)
    dest = os.path.join(OUT, slug)
    shutil.rmtree(dest, ignore_errors=True)
    os.makedirs(dest)
    pages = sorted(glob.glob(prefix + '-*.png'))
    for i, p in enumerate(pages, 1):
        Image.open(p).convert('RGB').save(os.path.join(dest, '%02d.webp' % i), 'WEBP', quality=80, method=6)
    print('%-28s %2d pages' % (slug, len(pages)))

if __name__ == '__main__':
    pick = sys.argv[1:]
    with tempfile.TemporaryDirectory() as tmp:
        for slug, rel in SAMPLES.items():
            if not pick or any(k in slug for k in pick):
                render(slug, rel, tmp)
