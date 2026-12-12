"""
AI Scoring Service
Computes weighted scores for candidates based on job criteria.
"""
import logging
import re
from typing import Optional
from dataclasses import dataclass

logger = logging.getLogger(__name__)

# Default scoring weights
DEFAULT_WEIGHTS = {
    "skills": 30.0,
    "experience": 25.0,
    "education": 10.0,
    "projects": 10.0,
    "ats_score": 10.0,
    "certifications": 5.0,
    "location": 5.0,
    "communication": 3.0,
    "github_activity": 2.0,
}

EDUCATION_RANKING = {
    "phd": 100,
    "m.tech": 90, "mtech": 90,
    "mba": 85,
    "m.sc": 82, "msc": 82,
    "mca": 82,
    "m.a.": 78,
    "b.tech": 75, "btech": 75, "be": 75,
    "bca": 70,
    "b.sc": 68, "bsc": 68,
    "bba": 65,
    "b.a.": 60, "ba": 60,
    "diploma": 50,
    "12th/hse": 40,
    "10th/sslc": 30,
}

PREMIER_INSTITUTIONS = [
    "iit", "iim", "nit", "bits pilani", "bits", "iiit", "isc", "vit",
    "manipal", "srm", "anna university", "jadavpur", "du delhi",
    "stanford", "mit", "harvard", "cambridge", "oxford",
]


@dataclass
class ScoringResult:
    ai_score: float = 0.0
    skills_score: float = 0.0
    experience_score: float = 0.0
    education_score: float = 0.0
    projects_score: float = 0.0
    ats_score: float = 0.0
    certifications_score: float = 0.0
    location_score: float = 0.0
    communication_score: float = 0.0
    skill_gaps: list[str] = None
    strengths: list[str] = None

    def __post_init__(self):
        if self.skill_gaps is None:
            self.skill_gaps = []
        if self.strengths is None:
            self.strengths = []


class ScoringService:
    """
    Multi-dimensional scoring engine for resumes against job requirements.
    """

    def score(
        self,
        parsed_resume: dict,
        job: dict,
        weights: Optional[dict[str, float]] = None,
    ) -> ScoringResult:
        """
        Score a parsed resume against job requirements.

        Args:
            parsed_resume: Dict from ParsedResume dataclass
            job: Job dict with required_skills, preferred_skills, experience_min, location, etc.
            weights: Custom weight dict (must sum to 100)

        Returns:
            ScoringResult with all dimension scores and final ai_score
        """
        w = weights or DEFAULT_WEIGHTS
        result = ScoringResult()

        # ── 1. Skills Score ───────────────────────────────────────────────────
        result.skills_score, result.skill_gaps, result.strengths = self._score_skills(
            parsed_resume.get("skills", []),
            job.get("required_skills", []),
            job.get("preferred_skills", []),
        )

        # ── 2. Experience Score ───────────────────────────────────────────────
        result.experience_score = self._score_experience(
            parsed_resume.get("total_experience_years", 0),
            job.get("experience_min", 0),
            job.get("experience_max", 99),
        )

        # ── 3. Education Score ────────────────────────────────────────────────
        result.education_score = self._score_education(
            parsed_resume.get("highest_degree"),
            parsed_resume.get("college"),
            parsed_resume.get("cgpa"),
            job.get("education_required"),
        )

        # ── 4. Projects Score ─────────────────────────────────────────────────
        result.projects_score = self._score_projects(
            parsed_resume.get("projects", []),
            parsed_resume.get("skills", []),
        )

        # ── 5. ATS Score ──────────────────────────────────────────────────────
        result.ats_score = self._score_ats(
            parsed_resume.get("raw_text", ""),
            parsed_resume.get("word_count", 0),
            parsed_resume.get("page_count", 1),
            parsed_resume.get("email"),
            parsed_resume.get("phone"),
            parsed_resume.get("linkedin_url"),
        )

        # ── 6. Certifications Score ───────────────────────────────────────────
        result.certifications_score = self._score_certifications(
            parsed_resume.get("certifications", []),
            parsed_resume.get("skills", []),
        )

        # ── 7. Location Score ─────────────────────────────────────────────────
        result.location_score = self._score_location(
            parsed_resume.get("location"),
            job.get("location"),
        )

        # ── 8. Communication Score ────────────────────────────────────────────
        result.communication_score = self._score_communication(
            parsed_resume.get("raw_text", ""),
            parsed_resume.get("word_count", 0),
        )

        # ── Final Weighted Score ──────────────────────────────────────────────
        total_weight = sum(w.values())
        if total_weight == 0:
            result.ai_score = 0
        else:
            raw_score = (
                result.skills_score * w.get("skills", 30) / 100
                + result.experience_score * w.get("experience", 25) / 100
                + result.education_score * w.get("education", 10) / 100
                + result.projects_score * w.get("projects", 10) / 100
                + result.ats_score * w.get("ats_score", 10) / 100
                + result.certifications_score * w.get("certifications", 5) / 100
                + result.location_score * w.get("location", 5) / 100
                + result.communication_score * w.get("communication", 3) / 100
            )
            # Normalize to 100
            result.ai_score = min(100, round(raw_score * (100 / max(total_weight, 1)) * 1.05, 1))

        logger.debug(f"Scores: total={result.ai_score}, skills={result.skills_score}, exp={result.experience_score}")
        return result

    # ── Dimension Scorers ─────────────────────────────────────────────────────
    def _score_skills(
        self,
        candidate_skills: list[str],
        required_skills: list[str],
        preferred_skills: list[str],
    ) -> tuple[float, list[str], list[str]]:
        if not required_skills and not preferred_skills:
            # No requirements — score by skill count
            score = min(100, len(candidate_skills) * 5)
            return score, [], candidate_skills[:5]

        candidate_lower = {s.lower() for s in candidate_skills}
        required_lower = [s.lower() for s in required_skills]
        preferred_lower = [s.lower() for s in preferred_skills]

        # Required matches
        required_matched = [s for s in required_lower if any(s in c or c in s for c in candidate_lower)]
        required_pct = len(required_matched) / max(len(required_lower), 1)

        # Preferred matches
        preferred_matched = [s for s in preferred_lower if any(s in c or c in s for c in candidate_lower)]
        preferred_pct = len(preferred_matched) / max(len(preferred_lower), 1) if preferred_lower else 0

        score = (required_pct * 70) + (preferred_pct * 30)

        # Skill gaps (required not matched)
        gaps = [s.title() for s in required_lower if s not in required_matched]

        # Strengths (bonus skills)
        strengths = [s.title() for s in candidate_skills if s.lower() not in required_lower + preferred_lower][:5]

        return min(100, round(score, 1)), gaps, strengths

    def _score_experience(
        self,
        actual_years: float,
        min_years: int,
        max_years: int,
    ) -> float:
        if actual_years <= 0:
            return 20.0  # Give some benefit of doubt

        if min_years == 0 and max_years == 99:
            # No requirement — score by experience bracket
            if actual_years < 1:
                return 50
            elif actual_years < 3:
                return 70
            elif actual_years < 7:
                return 90
            else:
                return 80  # Senior but may be overqualified

        if actual_years < min_years:
            # Under-experienced: scale down
            pct = actual_years / max(min_years, 1)
            return round(max(20, pct * 80), 1)
        elif actual_years > max_years:
            # Over-experienced: slight deduction
            excess = actual_years - max_years
            deduction = min(20, excess * 5)
            return round(max(70, 100 - deduction), 1)
        else:
            # In range — score high
            pct = (actual_years - min_years) / max(max_years - min_years, 1)
            return round(80 + pct * 20, 1)

    def _score_education(
        self,
        degree: Optional[str],
        college: Optional[str],
        cgpa: Optional[float],
        required: Optional[str],
    ) -> float:
        if not degree:
            return 40.0

        degree_key = degree.lower().replace(" ", "")
        base_score = 0.0

        # Base score from degree
        for key, score in EDUCATION_RANKING.items():
            if key in degree_key or degree_key in key:
                base_score = float(score)
                break

        if base_score == 0:
            base_score = 50.0

        # Premier institution bonus
        institution_bonus = 0.0
        if college:
            college_lower = college.lower()
            if any(inst in college_lower for inst in PREMIER_INSTITUTIONS):
                institution_bonus = 10.0

        # CGPA bonus
        cgpa_bonus = 0.0
        if cgpa:
            if cgpa > 4:  # 4-point scale
                cgpa_pct = (cgpa / 4.0) * 100
            else:  # 10-point scale
                cgpa_pct = cgpa * 10
            if cgpa_pct >= 90:
                cgpa_bonus = 8.0
            elif cgpa_pct >= 75:
                cgpa_bonus = 4.0
            elif cgpa_pct >= 60:
                cgpa_bonus = 1.0

        # Requirement match bonus
        req_bonus = 0.0
        if required and degree:
            req_lower = required.lower()
            if any(d in req_lower for d in [degree.lower(), 'b.tech', 'engineering', 'science']):
                req_bonus = 5.0

        return min(100, round(base_score + institution_bonus + cgpa_bonus + req_bonus, 1))

    def _score_projects(self, projects: list[dict], skills: list[str]) -> float:
        if not projects:
            return 30.0

        score = 30.0
        score += min(40, len(projects) * 10)  # Up to 40 pts for project count

        # Tech diversity in projects
        all_tech = set()
        for p in projects:
            tech = p.get("tech", [])
            all_tech.update(t.lower() for t in tech)

        tech_bonus = min(20, len(all_tech) * 3)
        score += tech_bonus

        # Description quality
        for p in projects:
            desc = p.get("description", "")
            if len(desc) > 100:
                score += 2  # min writeup bonus

        return min(100, round(score, 1))

    def _score_ats(
        self,
        raw_text: str,
        word_count: int,
        page_count: int,
        email: Optional[str],
        phone: Optional[str],
        linkedin: Optional[str],
    ) -> float:
        score = 0.0

        # Contact info completeness
        if email:
            score += 15
        if phone:
            score += 10
        if linkedin:
            score += 10

        # Word count (ideal: 400-800 words per page)
        ideal_min = page_count * 300
        ideal_max = page_count * 900
        if ideal_min <= word_count <= ideal_max:
            score += 25
        elif word_count > 0:
            score += 15

        # Section detection
        section_keywords = [
            'experience', 'education', 'skills', 'project', 'certification',
            'summary', 'objective', 'achievement'
        ]
        text_lower = raw_text.lower()
        found_sections = sum(1 for kw in section_keywords if kw in text_lower)
        score += min(25, found_sections * 4)

        # No tables/graphics issue detection (proxied by low word count per page)
        if word_count / max(page_count, 1) < 50:
            score -= 10  # likely graphic-heavy

        # Bullet points (heuristic)
        bullet_matches = len(re.findall(r'(?:^|\n)\s*[•·‣▸▪\-\*]', raw_text))
        if bullet_matches > 5:
            score += 10
        elif bullet_matches > 0:
            score += 5

        return min(100, max(0, round(score, 1)))

    def _score_certifications(self, certs: list[str], skills: list[str]) -> float:
        if not certs:
            return 30.0

        score = 30.0
        score += min(50, len(certs) * 15)

        # AWS, Google, Microsoft certs are worth more
        premium_certs = ['aws', 'azure', 'gcp', 'google', 'cka', 'pmp', 'cissp']
        for cert in certs:
            if any(pc in cert.lower() for pc in premium_certs):
                score += 10
                break

        return min(100, round(score, 1))

    def _score_location(self, candidate_loc: Optional[str], job_loc: Optional[str]) -> float:
        if not job_loc or not candidate_loc:
            return 70.0  # Assume remote-friendly if not specified

        # Exact city match
        c_lower = candidate_loc.lower()
        j_lower = job_loc.lower()

        if c_lower == j_lower:
            return 100.0
        # Partial match (bangalore == bengaluru)
        if (
            "bangalore" in c_lower and "bangalore" in j_lower
            or "bengaluru" in c_lower and "bangalore" in j_lower
            or c_lower in j_lower
            or j_lower in c_lower
        ):
            return 100.0
        # Remote
        if "remote" in j_lower or "anywhere" in j_lower:
            return 90.0

        return 50.0

    def _score_communication(self, raw_text: str, word_count: int) -> float:
        score = 50.0

        if word_count < 100:
            return 30.0

        # Check for professional summary/objective
        if any(kw in raw_text.lower() for kw in ['summary', 'objective', 'profile', 'about me']):
            score += 20

        # Sentence quality (avg sentence length)
        sentences = raw_text.split('.')
        avg_len = sum(len(s.split()) for s in sentences if s.strip()) / max(len(sentences), 1)
        if 8 <= avg_len <= 25:
            score += 15
        elif avg_len > 0:
            score += 8

        # Action verbs
        action_verbs = [
            'led', 'built', 'developed', 'designed', 'implemented', 'managed',
            'created', 'achieved', 'improved', 'reduced', 'increased', 'delivered',
            'architected', 'deployed', 'automated', 'optimized', 'launched', 'scaled',
        ]
        found_verbs = sum(1 for v in action_verbs if re.search(r'\b' + v + r'\b', raw_text, re.IGNORECASE))
        score += min(15, found_verbs * 2)

        return min(100, round(score, 1))

    def compute_percentile(self, rank: int, total: int) -> float:
        """Compute percentile from rank (rank 1 = top = 100th percentile)."""
        if total == 0:
            return 0.0
        return round((1 - (rank - 1) / total) * 100, 1)

    def assign_top_band(self, percentile: float) -> str:
        if percentile >= 95:
            return "Top 5%"
        elif percentile >= 90:
            return "Top 10%"
        elif percentile >= 75:
            return "Top 25%"
        elif percentile >= 50:
            return "Top 50%"
        else:
            return "Bottom 50%"

    def generate_ai_summary(self, candidate: dict, job_title: str) -> str:
        """Generate a concise AI evaluation summary."""
        name = candidate.get("full_name") or "The candidate"
        exp = candidate.get("total_experience_years", 0)
        degree = candidate.get("highest_degree") or "degree"
        college = candidate.get("college") or "their institution"
        skills = candidate.get("skills", [])
        score = candidate.get("ai_score", 0)

        top_skills = ", ".join(skills[:5]) if skills else "various technologies"
        exp_str = f"{exp} years" if exp else "limited experience"

        return (
            f"{name} has {exp_str} of experience with expertise in {top_skills}. "
            f"Holds a {degree} from {college}. "
            f"{'Strong match' if score >= 80 else 'Moderate match' if score >= 60 else 'Partial match'} "
            f"for the {job_title} role with an AI score of {score}."
        )


# ── Singleton ─────────────────────────────────────────────────────────────────
_scorer_instance: Optional[ScoringService] = None


def get_scorer() -> ScoringService:
    global _scorer_instance
    if _scorer_instance is None:
        _scorer_instance = ScoringService()
    return _scorer_instance
