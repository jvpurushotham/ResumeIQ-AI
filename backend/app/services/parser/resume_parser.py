"""
Resume Parser Service
Handles PDF, DOCX, and OCR extraction with NLP-based field extraction.
"""
import io
import re
import os
import logging
import hashlib
import asyncio
from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime
import dateparser

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────────────────────────
TECH_SKILLS = {
    # Languages
    "python", "java", "javascript", "typescript", "go", "golang", "rust", "c++", "c#",
    "c", "ruby", "php", "swift", "kotlin", "scala", "r", "matlab", "perl", "bash",
    "shell", "powershell", "haskell", "elixir", "clojure", "groovy", "lua", "dart",

    # Frameworks
    "django", "flask", "fastapi", "spring", "springboot", "spring boot", "laravel",
    "rails", "express", "nestjs", "nextjs", "nuxtjs", "angular", "react", "vue",
    "svelte", "gatsby", "strapi", "graphql", "grpc", "rest", "soap",

    # Frontend
    "html", "css", "sass", "less", "tailwind", "bootstrap", "material ui", "chakra ui",
    "webpack", "vite", "babel", "jest", "cypress", "selenium", "playwright",
    "redux", "zustand", "mobx", "recoil",

    # Databases
    "mysql", "postgresql", "postgres", "mongodb", "redis", "elasticsearch", "cassandra",
    "dynamodb", "firestore", "sqlite", "oracle", "mssql", "neo4j", "cockroachdb",
    "supabase", "planetscale", "firebase",

    # Cloud & DevOps
    "aws", "gcp", "azure", "docker", "kubernetes", "k8s", "terraform", "ansible",
    "jenkins", "gitlab ci", "github actions", "circle ci", "travis ci", "argocd",
    "helm", "istio", "prometheus", "grafana", "datadog", "newrelic", "splunk",
    "nginx", "apache", "traefik", "vault", "consul",

    # AI/ML
    "tensorflow", "pytorch", "keras", "scikit-learn", "sklearn", "xgboost",
    "lightgbm", "pandas", "numpy", "scipy", "matplotlib", "seaborn", "plotly",
    "hugging face", "transformers", "langchain", "openai", "llm", "nlp",
    "computer vision", "opencv", "yolo", "bert", "gpt", "stable diffusion",
    "faiss", "pinecone", "weaviate", "qdrant",

    # Other tools
    "git", "github", "gitlab", "bitbucket", "jira", "confluence", "figma",
    "postman", "swagger", "linux", "unix", "windows", "macos",
    "agile", "scrum", "kanban", "microservices", "serverless",
    "rabbitmq", "kafka", "celery", "airflow",
    "hadoop", "spark", "hive", "presto",
    "blockchain", "solidity", "web3",
}

DEGREE_PATTERNS = [
    (r'\bphd\b|\bdoctor\b|\bph\.d\.?\b', 'PhD'),
    (r'\bm\.?tech\b|\bmaster of technology\b|\bm\.?e\.?\b|\bmaster of engineering\b', 'M.Tech'),
    (r'\bmba\b|\bmaster of business\b|\bpgdm\b', 'MBA'),
    (r'\bm\.?sc?\.?\b|\bmaster of science\b|\bm\.s\.\b', 'M.Sc'),
    (r'\bmca\b|\bmaster of computer\b', 'MCA'),
    (r'\bm\.?a\.\b|\bmaster of arts\b', 'M.A.'),
    (r'\bb\.?tech\b|\bbachelor of technology\b|\bb\.?e\.?\b', 'B.Tech'),
    (r'\bbca\b|\bbachelor of computer\b', 'BCA'),
    (r'\bb\.?sc?\.?\b|\bbachelor of science\b', 'B.Sc'),
    (r'\bb\.?a\.\b|\bbachelor of arts\b', 'B.A.'),
    (r'\bbba\b|\bbachelor of business\b', 'BBA'),
    (r'\bdiploma\b', 'Diploma'),
    (r'\b12th\b|\bhse\b|\bintermediate\b', '12th/HSE'),
    (r'\b10th\b|\bsslc\b|\bmatric\b', '10th/SSLC'),
]


@dataclass
class ParsedResume:
    """Structured output of resume parsing."""
    # Personal
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None

    # Professional
    current_title: Optional[str] = None
    current_company: Optional[str] = None
    total_experience_years: float = 0.0

    # Education
    highest_degree: Optional[str] = None
    college: Optional[str] = None
    graduation_year: Optional[int] = None
    cgpa: Optional[float] = None

    # Structured arrays
    skills: list[str] = field(default_factory=list)
    languages: list[str] = field(default_factory=list)
    certifications: list[str] = field(default_factory=list)
    experience_entries: list[dict] = field(default_factory=list)
    education_entries: list[dict] = field(default_factory=list)
    projects: list[dict] = field(default_factory=list)

    # Raw
    raw_text: str = ""
    word_count: int = 0
    page_count: int = 0
    has_photo: bool = False
    file_hash: str = ""


class ResumeParserService:
    """
    Multi-format resume parser with NLP extraction.
    Supports: PDF (text/scanned), DOCX
    """

    def __init__(self):
        self._spacy_nlp = None
        self._tesseract_available = False
        self._check_tesseract()

    def _check_tesseract(self):
        try:
            import pytesseract
            pytesseract.get_tesseract_version()
            self._tesseract_available = True
            logger.info("Tesseract OCR available")
        except Exception:
            logger.warning("Tesseract not available — scanned PDFs won't be OCR'd")

    def _get_nlp(self):
        if self._spacy_nlp is None:
            try:
                import spacy
                self._spacy_nlp = spacy.load("en_core_web_sm")
                logger.info("spaCy model loaded")
            except Exception as e:
                logger.error(f"spaCy not available: {e}")
        return self._spacy_nlp

    # ── Entry point ───────────────────────────────────────────────────────────
    async def parse(self, file_bytes: bytes, filename: str) -> ParsedResume:
        """Parse a resume file and return structured data."""
        result = ParsedResume()

        # Compute hash for dedup
        result.file_hash = hashlib.sha256(file_bytes).hexdigest()

        # Extract raw text
        ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
        try:
            if ext == "pdf":
                result.raw_text, result.page_count = await self._extract_pdf(file_bytes)
            elif ext in ("docx", "doc"):
                result.raw_text = await self._extract_docx(file_bytes)
                result.page_count = 1
            else:
                # Try PDF as fallback
                result.raw_text, result.page_count = await self._extract_pdf(file_bytes)
        except Exception as e:
            logger.error(f"Text extraction failed for {filename}: {e}")
            result.raw_text = ""

        if not result.raw_text.strip():
            logger.warning(f"No text extracted from {filename}")
            return result

        result.word_count = len(result.raw_text.split())

        # Run all extraction in parallel
        await asyncio.gather(
            self._extract_personal(result),
            self._extract_skills(result),
            self._extract_experience(result),
            self._extract_education(result),
            self._extract_projects(result),
            self._extract_certifications(result),
        )

        # Post-process
        self._compute_experience_years(result)
        self._dedup_skills(result)

        return result

    # ── Text extraction ───────────────────────────────────────────────────────
    async def _extract_pdf(self, file_bytes: bytes) -> tuple[str, int]:
        """Extract text from PDF using PyMuPDF, fall back to OCR."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._extract_pdf_sync, file_bytes)

    def _extract_pdf_sync(self, file_bytes: bytes) -> tuple[str, int]:
        try:
            import fitz  # PyMuPDF
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            pages = []
            for page in doc:
                text = page.get_text("text")
                if text.strip():
                    pages.append(text)
                elif self._tesseract_available:
                    # OCR scanned page
                    from PIL import Image
                    import pytesseract
                    pix = page.get_pixmap(dpi=200)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    ocr_text = pytesseract.image_to_string(img)
                    pages.append(ocr_text)

            full_text = "\n".join(pages)
            return full_text, len(doc)
        except Exception as e:
            logger.error(f"PDF extraction error: {e}")
            # Try pdfplumber as fallback
            try:
                import pdfplumber
                with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                    text = "\n".join(p.extract_text() or "" for p in pdf.pages)
                    return text, len(pdf.pages)
            except Exception as e2:
                logger.error(f"pdfplumber fallback also failed: {e2}")
                return "", 0

    async def _extract_docx(self, file_bytes: bytes) -> str:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._extract_docx_sync, file_bytes)

    def _extract_docx_sync(self, file_bytes: bytes) -> str:
        try:
            from docx import Document
            doc = Document(io.BytesIO(file_bytes))
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            # Also extract tables
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            paragraphs.append(cell.text)
            return "\n".join(paragraphs)
        except Exception as e:
            logger.error(f"DOCX extraction error: {e}")
            return ""

    # ── Personal Info ─────────────────────────────────────────────────────────
    async def _extract_personal(self, result: ParsedResume) -> None:
        text = result.raw_text

        # Email
        email_match = re.search(
            r'\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b', text
        )
        if email_match:
            result.email = email_match.group().lower()

        # Phone (supports Indian and international formats)
        phone_match = re.search(
            r'(?:\+91[-\s]?)?(?:\(?[0-9]{3,5}\)?[-\s]?)?[0-9]{4,5}[-\s]?[0-9]{4,5}', text
        )
        if phone_match:
            result.phone = re.sub(r'[^\d+]', '', phone_match.group())[:15]

        # LinkedIn
        linkedin_match = re.search(
            r'(?:linkedin\.com/in/|linkedin\.com/pub/)([A-Za-z0-9\-]+)', text, re.IGNORECASE
        )
        if linkedin_match:
            result.linkedin_url = f"https://linkedin.com/in/{linkedin_match.group(1)}"

        # GitHub
        github_match = re.search(
            r'(?:github\.com/)([A-Za-z0-9\-]+)', text, re.IGNORECASE
        )
        if github_match:
            result.github_url = f"https://github.com/{github_match.group(1)}"

        # Portfolio/Website
        portfolio_match = re.search(
            r'https?://(?!(?:linkedin|github|drive|docs))[A-Za-z0-9\-\.]+\.[A-Za-z]{2,}(?:/[^\s]*)?', text
        )
        if portfolio_match:
            result.portfolio_url = portfolio_match.group()

        # Name — first non-empty line before email/phone (heuristic)
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        for line in lines[:6]:
            if (
                2 <= len(line.split()) <= 5
                and not re.search(r'[@|]|\d{4,}|\.com', line)
                and not any(w.lower() in ('resume', 'curriculum', 'vitae', 'cv', 'profile') for w in line.split())
                and re.match(r'^[A-Z][a-zA-Z\s\.]+$', line)
            ):
                result.full_name = line.title()
                break

        # Location (city/state pattern)
        location_match = re.search(
            r'(?:bangalore|bengaluru|hyderabad|mumbai|pune|chennai|delhi|noida|'
            r'gurgaon|gurugram|kolkata|ahmedabad|jaipur|coimbatore|kochi|'
            r'new york|san francisco|london|singapore|dubai)\b',
            text, re.IGNORECASE
        )
        if location_match:
            result.location = location_match.group().title()

    # ── Skills Extraction ─────────────────────────────────────────────────────
    async def _extract_skills(self, result: ParsedResume) -> None:
        text_lower = result.raw_text.lower()

        found_skills = []
        for skill in TECH_SKILLS:
            # Match whole word (handle multi-word skills)
            if len(skill.split()) > 1:
                if skill in text_lower:
                    found_skills.append(skill.title() if len(skill) > 3 else skill.upper())
            else:
                pattern = r'\b' + re.escape(skill) + r'\b'
                if re.search(pattern, text_lower):
                    # Preserve casing for acronyms
                    if skill.upper() in ['AWS', 'GCP', 'SQL', 'API', 'REST', 'HTML', 'CSS',
                                         'PHP', 'JVM', 'NLP', 'ML', 'AI', 'OCR', 'CI', 'CD',
                                         'K8S', 'LLM', 'GPT', 'RPC', 'OOP', 'IPC']:
                        found_skills.append(skill.upper())
                    else:
                        found_skills.append(skill.title())

        result.skills = list(dict.fromkeys(found_skills))[:50]  # dedup, limit 50

        # Languages (programming context detection)
        lang_pattern = re.compile(
            r'\b(english|hindi|tamil|telugu|malayalam|kannada|marathi|bengali|gujarati|'
            r'french|german|japanese|mandarin|arabic|spanish)\b', re.IGNORECASE
        )
        langs = lang_pattern.findall(result.raw_text)
        result.languages = list({l.title() for l in langs})

    # ── Experience Extraction ─────────────────────────────────────────────────
    async def _extract_experience(self, result: ParsedResume) -> None:
        text = result.raw_text
        entries = []

        # Section boundary detection
        exp_section = self._extract_section(text, [
            'experience', 'work experience', 'employment', 'professional experience',
            'work history', 'career history'
        ])

        if not exp_section:
            exp_section = text

        # Date range patterns
        date_pattern = re.compile(
            r'(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}'
            r'|(?:january|february|march|april|june|july|august|september|october|november|december)\s+\d{4}'
            r'|\d{1,2}/\d{4}'
            r'|\d{4}',
            re.IGNORECASE
        )
        dates = date_pattern.findall(exp_section)

        # Job title patterns
        title_pattern = re.compile(
            r'(?:senior|junior|lead|principal|staff|associate|chief|head|vp|director|'
            r'manager|engineer|developer|architect|analyst|consultant|intern|'
            r'scientist|researcher|specialist|coordinator|executive|officer|'
            r'full.?stack|back.?end|front.?end|devops|cloud|data|machine learning|'
            r'software|platform|product|technical)\b[^,\n]{0,80}',
            re.IGNORECASE
        )
        titles = title_pattern.findall(exp_section)

        # Build entries from lines
        lines = [l.strip() for l in exp_section.split("\n") if l.strip()]
        current_entry: dict = {}

        for i, line in enumerate(lines[:100]):  # limit to 100 lines
            if re.search(r'\d{4}', line) and ('-' in line or '–' in line or 'present' in line.lower()):
                if current_entry:
                    entries.append(current_entry)
                # Parse dates
                date_parts = re.findall(r'(\w+ \d{4}|\d{4}|present)', line, re.IGNORECASE)
                start = date_parts[0] if len(date_parts) > 0 else None
                end = date_parts[1] if len(date_parts) > 1 else "Present"
                duration = self._calc_duration_months(start, end)
                current_entry = {
                    "start_date": start,
                    "end_date": end,
                    "duration_months": duration,
                    "is_current": end.lower() in ('present', 'current', 'till date'),
                    "description": "",
                }
            elif current_entry:
                if not current_entry.get("title") and len(line.split()) <= 10:
                    current_entry["title"] = line
                elif not current_entry.get("company") and len(line.split()) <= 6:
                    current_entry["company"] = line
                else:
                    current_entry["description"] = (current_entry.get("description", "") + " " + line).strip()

        if current_entry:
            entries.append(current_entry)

        result.experience_entries = entries[:10]  # max 10 entries

        # Current role
        if entries:
            current = next((e for e in entries if e.get("is_current")), entries[0])
            result.current_title = current.get("title")
            result.current_company = current.get("company")

    # ── Education Extraction ──────────────────────────────────────────────────
    async def _extract_education(self, result: ParsedResume) -> None:
        text = result.raw_text
        edu_section = self._extract_section(text, ['education', 'academic', 'qualification', 'degree'])
        if not edu_section:
            edu_section = text

        entries = []

        for degree_pattern, degree_label in DEGREE_PATTERNS:
            matches = re.finditer(degree_pattern, edu_section, re.IGNORECASE)
            for match in matches:
                # Look around match for institution and year
                start_pos = max(0, match.start() - 100)
                end_pos = min(len(edu_section), match.end() + 200)
                context = edu_section[start_pos:end_pos]

                year_match = re.search(r'\b(20\d{2}|19\d{2})\b', context)
                cgpa_match = re.search(r'(?:cgpa|gpa|score)[:\s]*([0-9]\.[0-9]+)', context, re.IGNORECASE)

                entry = {
                    "degree": degree_label,
                    "institution": None,
                    "end_year": int(year_match.group()) if year_match else None,
                    "cgpa": float(cgpa_match.group(1)) if cgpa_match else None,
                    "is_current": False,
                }
                entries.append(entry)

        # CGPA from text
        cgpa_match = re.search(r'(?:cgpa|gpa)[:\s]*([0-9]\.[0-9]+)', text, re.IGNORECASE)
        if cgpa_match:
            result.cgpa = float(cgpa_match.group(1))

        # Graduation year
        year_match = re.search(r'\b(20\d{2}|19\d{2})\b', edu_section)
        if year_match:
            result.graduation_year = int(year_match.group())

        # Highest degree
        if entries:
            degree_order = ['PhD', 'M.Tech', 'MBA', 'M.Sc', 'MCA', 'M.A.', 'B.Tech', 'BCA', 'B.Sc', 'B.A.', 'BBA', 'Diploma']
            for d in degree_order:
                if any(e['degree'] == d for e in entries):
                    result.highest_degree = d
                    break

        result.education_entries = entries[:5]

    # ── Projects ──────────────────────────────────────────────────────────────
    async def _extract_projects(self, result: ParsedResume) -> None:
        project_section = self._extract_section(result.raw_text, ['project', 'projects', 'personal projects'])
        if not project_section:
            return

        lines = [l.strip() for l in project_section.split("\n") if l.strip()]
        projects = []
        current: dict = {}

        for line in lines[:50]:
            if len(line) < 80 and not any(c in line for c in ['.', ',']) and len(line.split()) <= 8:
                if current:
                    projects.append(current)
                current = {"title": line, "description": "", "tech": []}
            elif current:
                current["description"] = (current.get("description", "") + " " + line).strip()
                # Tech in project
                for skill in TECH_SKILLS:
                    if re.search(r'\b' + re.escape(skill) + r'\b', line, re.IGNORECASE):
                        if skill.title() not in current["tech"]:
                            current["tech"].append(skill.title())

        if current:
            projects.append(current)

        result.projects = projects[:8]

    # ── Certifications ────────────────────────────────────────────────────────
    async def _extract_certifications(self, result: ParsedResume) -> None:
        cert_section = self._extract_section(result.raw_text, [
            'certification', 'certifications', 'certificate', 'licenses', 'achievements'
        ])
        if not cert_section:
            return

        # Known certs
        cert_patterns = [
            'aws certified', 'azure certified', 'google certified', 'gcp certified',
            'cka', 'ckad', 'cks', 'pmp', 'cissp', 'ceh', 'comptia',
            'oracle certified', 'salesforce certified', 'redhat', 'rhce', 'rhcsa',
            'cisco', 'ccna', 'ccnp', 'mongodb certified', 'coursera', 'udemy',
            'tensorflow developer', 'professional data engineer', 'professional cloud',
        ]
        found = []
        text_lower = cert_section.lower()
        for cert in cert_patterns:
            if cert in text_lower:
                found.append(cert.title())

        # Also extract bullet items from section
        lines = [l.strip() for l in cert_section.split("\n") if l.strip()]
        for line in lines[:20]:
            if any(kw in line.lower() for kw in ['certif', 'certifi', 'course', 'award', 'achieve']):
                if len(line) > 5 and line not in found:
                    found.append(line[:200])

        result.certifications = found[:10]

    # ── Helpers ───────────────────────────────────────────────────────────────
    def _extract_section(self, text: str, keywords: list[str]) -> Optional[str]:
        """Extract a section of text based on keywords."""
        lines = text.split("\n")
        start_idx = None

        for i, line in enumerate(lines):
            line_lower = line.strip().lower()
            if any(line_lower.startswith(kw) or line_lower == kw for kw in keywords):
                start_idx = i + 1
                break

        if start_idx is None:
            return None

        # Find next section header
        section_headers = [
            'experience', 'education', 'skills', 'projects', 'certification',
            'summary', 'objective', 'personal', 'contact', 'reference', 'publication',
            'achievement', 'award', 'volunteer', 'language', 'interest', 'hobbies',
        ]
        end_idx = len(lines)
        for i in range(start_idx, min(start_idx + 80, len(lines))):
            line_lower = lines[i].strip().lower()
            if any(line_lower.startswith(h) or line_lower == h for h in section_headers):
                if i > start_idx + 2:
                    end_idx = i
                    break

        return "\n".join(lines[start_idx:end_idx])

    def _calc_duration_months(self, start: Optional[str], end: Optional[str]) -> int:
        try:
            if not start:
                return 0
            s = dateparser.parse(start)
            if not s:
                return 0
            if end and end.lower() not in ('present', 'current', 'till date', 'now'):
                e = dateparser.parse(end)
                if not e:
                    e = datetime.now()
            else:
                e = datetime.now()
            months = (e.year - s.year) * 12 + (e.month - s.month)
            return max(0, months)
        except Exception:
            return 0

    def _compute_experience_years(self, result: ParsedResume) -> None:
        if result.experience_entries:
            total_months = sum(e.get("duration_months", 0) for e in result.experience_entries)
            result.total_experience_years = round(total_months / 12, 1)
        else:
            # Fallback: look for "X years experience" pattern
            match = re.search(
                r'(\d+\.?\d*)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)',
                result.raw_text, re.IGNORECASE
            )
            if match:
                result.total_experience_years = float(match.group(1))

    def _dedup_skills(self, result: ParsedResume) -> None:
        seen = set()
        deduped = []
        for skill in result.skills:
            key = skill.lower()
            if key not in seen:
                seen.add(key)
                deduped.append(skill)
        result.skills = deduped


# ── Singleton ─────────────────────────────────────────────────────────────────
_parser_instance: Optional[ResumeParserService] = None


def get_parser() -> ResumeParserService:
    global _parser_instance
    if _parser_instance is None:
        _parser_instance = ResumeParserService()
    return _parser_instance
