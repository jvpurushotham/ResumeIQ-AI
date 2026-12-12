"""
GPT-4o AI Evaluation Service
Provides LLM-powered candidate evaluation, summaries, interview kits, and comparisons.
"""
import logging
import json
import asyncio
from typing import Optional, Any
from dataclasses import dataclass

from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class EvaluationResult:
    ai_score: float
    grade: str  # A+, A, B+, B, C, D
    strengths: list[str]
    weaknesses: list[str]
    skill_gaps: list[str]
    summary: str
    recommendation: str  # STRONG_HIRE, HIRE, MAYBE, NO_HIRE
    detailed_breakdown: dict[str, Any]


@dataclass
class InterviewKit:
    technical_questions: list[str]
    behavioral_questions: list[str]
    situational_questions: list[str]
    skill_assessment_tasks: list[str]
    red_flags: list[str]
    evaluation_criteria: list[str]


@dataclass
class ComparisonResult:
    winner_id: str
    winner_reason: str
    rankings: list[dict]
    comparison_table: list[dict]
    ai_recommendation: str


class AIEvaluationService:
    """
    GPT-4o powered candidate evaluation and ranking service.
    Falls back to rule-based if OpenAI not configured.
    """

    def __init__(self):
        self._client = None
        self._available = bool(settings.OPENAI_API_KEY)
        if self._available:
            self._init_client()

    def _init_client(self):
        try:
            import openai
            self._client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            logger.info("OpenAI client initialized")
        except ImportError:
            logger.warning("openai package not installed")
            self._available = False

    # ── Candidate Evaluation ──────────────────────────────────────────────────
    async def evaluate_candidate(
        self,
        candidate: dict,
        job: dict,
        weights: Optional[dict] = None,
    ) -> EvaluationResult:
        """
        Generate a comprehensive AI evaluation of a candidate against a job.
        Uses GPT-4o if available, otherwise rule-based fallback.
        """
        if self._available and self._client:
            try:
                return await self._gpt4_evaluate(candidate, job, weights)
            except Exception as e:
                logger.warning(f"GPT-4o evaluation failed, using fallback: {e}")
        return self._rule_based_evaluate(candidate, job)

    async def _gpt4_evaluate(self, candidate: dict, job: dict, weights: dict) -> EvaluationResult:
        prompt = self._build_evaluation_prompt(candidate, job, weights)

        response = await self._client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert AI recruiter and talent evaluator. "
                        "Analyze candidates objectively against job requirements. "
                        "Always return valid JSON matching the requested schema exactly."
                    )
                },
                {"role": "user", "content": prompt}
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
            max_tokens=1500,
        )

        data = json.loads(response.choices[0].message.content)
        return EvaluationResult(
            ai_score=float(data.get("ai_score", 0)),
            grade=data.get("grade", "C"),
            strengths=data.get("strengths", []),
            weaknesses=data.get("weaknesses", []),
            skill_gaps=data.get("skill_gaps", []),
            summary=data.get("summary", ""),
            recommendation=data.get("recommendation", "MAYBE"),
            detailed_breakdown=data.get("breakdown", {}),
        )

    def _build_evaluation_prompt(self, candidate: dict, job: dict, weights: dict) -> str:
        return f"""Evaluate this candidate for the {job.get('title', 'role')} position.

CANDIDATE PROFILE:
- Name: {candidate.get('full_name', 'Unknown')}
- Current Role: {candidate.get('current_title', 'N/A')} at {candidate.get('current_company', 'N/A')}
- Experience: {candidate.get('total_experience_years', 0)} years
- Education: {candidate.get('highest_degree', 'N/A')} from {candidate.get('college', 'N/A')}
- Skills: {', '.join(candidate.get('skills', [])[:20])}
- Certifications: {', '.join(candidate.get('certifications', [])[:5])}
- Location: {candidate.get('location', 'N/A')}
- CGPA: {candidate.get('cgpa', 'N/A')}

JOB REQUIREMENTS:
- Title: {job.get('title')}
- Required Skills: {', '.join(job.get('required_skills', []))}
- Preferred Skills: {', '.join(job.get('preferred_skills', []))}
- Min Experience: {job.get('experience_min', 0)} years
- Location: {job.get('location', 'Any')}
- Education Required: {job.get('education_required', 'Any')}

Scoring weights: {json.dumps(weights or {})}

Return JSON with EXACTLY this schema:
{{
  "ai_score": <0-100 float>,
  "grade": "<A+|A|B+|B|C|D>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "skill_gaps": ["<missing skill 1>", "<missing skill 2>"],
  "summary": "<2-3 sentence professional summary>",
  "recommendation": "<STRONG_HIRE|HIRE|MAYBE|NO_HIRE>",
  "breakdown": {{
    "skills_match": <0-100>,
    "experience_fit": <0-100>,
    "education_match": <0-100>,
    "culture_fit": <0-100>,
    "growth_potential": <0-100>
  }}
}}"""

    def _rule_based_evaluate(self, candidate: dict, job: dict) -> EvaluationResult:
        """Fallback evaluation using simple heuristics."""
        from app.services.scoring.scorer import get_scorer
        scorer = get_scorer()
        result = scorer.score(candidate, job)

        score = result.ai_score
        if score >= 90:
            grade, rec = "A+", "STRONG_HIRE"
        elif score >= 80:
            grade, rec = "A", "HIRE"
        elif score >= 70:
            grade, rec = "B+", "HIRE"
        elif score >= 60:
            grade, rec = "B", "MAYBE"
        elif score >= 50:
            grade, rec = "C", "MAYBE"
        else:
            grade, rec = "D", "NO_HIRE"

        summary = scorer.generate_ai_summary(candidate, job.get("title", "the role"))
        return EvaluationResult(
            ai_score=score,
            grade=grade,
            strengths=result.strengths or ["Relevant technical skills", "Professional experience"],
            weaknesses=["Could not perform detailed GPT analysis — OpenAI not configured"],
            skill_gaps=result.skill_gaps or [],
            summary=summary,
            recommendation=rec,
            detailed_breakdown={
                "skills_match": result.skills_score,
                "experience_fit": result.experience_score,
                "education_match": result.education_score,
                "ats_score": result.ats_score,
                "projects_score": result.projects_score,
            },
        )

    # ── Interview Kit Generator ───────────────────────────────────────────────
    async def generate_interview_kit(self, candidate: dict, job: dict) -> InterviewKit:
        """Generate tailored interview questions for a specific candidate + role."""
        if self._available and self._client:
            try:
                return await self._gpt4_interview_kit(candidate, job)
            except Exception as e:
                logger.warning(f"GPT-4o interview kit failed: {e}")
        return self._default_interview_kit(candidate, job)

    async def _gpt4_interview_kit(self, candidate: dict, job: dict) -> InterviewKit:
        skills = ", ".join(candidate.get("skills", [])[:10])
        gaps = ", ".join(candidate.get("skill_gaps", [])[:5])

        response = await self._client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{
                "role": "system",
                "content": "You are an expert technical interviewer. Generate targeted interview questions."
            }, {
                "role": "user",
                "content": f"""Generate an interview kit for {candidate.get('full_name', 'the candidate')} 
applying for {job.get('title', 'Software Engineer')}.

Candidate skills: {skills}
Skill gaps: {gaps}
Experience: {candidate.get('total_experience_years', 0)} years
Current role: {candidate.get('current_title', 'N/A')}

Return JSON:
{{
  "technical_questions": ["<q1>", "<q2>", "<q3>", "<q4>", "<q5>"],
  "behavioral_questions": ["<q1>", "<q2>", "<q3>"],
  "situational_questions": ["<q1>", "<q2>", "<q3>"],
  "skill_assessment_tasks": ["<task1>", "<task2>"],
  "red_flags": ["<red flag to probe 1>", "<red flag 2>"],
  "evaluation_criteria": ["<criteria 1>", "<criteria 2>", "<criteria 3>"]
}}"""
            }],
            temperature=0.4,
            response_format={"type": "json_object"},
        )
        data = json.loads(response.choices[0].message.content)
        return InterviewKit(**data)

    def _default_interview_kit(self, candidate: dict, job: dict) -> InterviewKit:
        skills = candidate.get("skills", [])
        skill1 = skills[0] if skills else "Python"
        skill2 = skills[1] if len(skills) > 1 else "SQL"

        return InterviewKit(
            technical_questions=[
                f"Can you walk us through a complex {skill1} project you've built?",
                f"How do you approach debugging in {skill1}?",
                f"Explain the difference between {skill2} joins and when to use each.",
                "Describe your experience with system design and scalability.",
                f"How have you used {skill1} to solve a real business problem?",
            ],
            behavioral_questions=[
                "Tell me about a time you had to learn a new technology quickly.",
                "Describe a conflict with a team member and how you resolved it.",
                "Give an example of a project you led from start to finish.",
            ],
            situational_questions=[
                "If you joined and found the codebase had no tests, what would you do?",
                "How would you handle a critical production bug at 2 AM?",
                "If your manager asked you to cut corners on quality, how would you respond?",
            ],
            skill_assessment_tasks=[
                f"Live coding: Implement a {skill1} REST API with authentication",
                "System design: Design a URL shortener with 1M requests/day",
            ],
            red_flags=[
                f"Probe for depth beyond basic {skill1} usage",
                "Verify claimed experience years with specific project examples",
            ],
            evaluation_criteria=[
                "Technical depth and problem-solving clarity",
                "Communication skills and ability to explain complex ideas simply",
                "Culture fit and growth mindset",
            ],
        )

    # ── Candidate Comparison ──────────────────────────────────────────────────
    async def compare_candidates(
        self,
        candidates: list[dict],
        job: dict,
    ) -> ComparisonResult:
        """Side-by-side AI comparison of 2-5 candidates."""
        if len(candidates) < 2:
            raise ValueError("Need at least 2 candidates to compare")

        # Sort by existing ai_score
        ranked = sorted(candidates, key=lambda c: c.get("ai_score", 0), reverse=True)

        if self._available and self._client:
            try:
                return await self._gpt4_compare(ranked, job)
            except Exception as e:
                logger.warning(f"GPT-4o comparison failed: {e}")
        return self._rule_based_compare(ranked, job)

    async def _gpt4_compare(self, candidates: list[dict], job: dict) -> ComparisonResult:
        candidates_text = "\n".join([
            f"Candidate {i+1}: {c.get('full_name', 'Unknown')} | "
            f"Score: {c.get('ai_score', 0)} | "
            f"Exp: {c.get('total_experience_years', 0)}y | "
            f"Skills: {', '.join((c.get('skills') or [])[:8])} | "
            f"Degree: {c.get('highest_degree', 'N/A')}"
            for i, c in enumerate(candidates)
        ])

        response = await self._client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{
                "role": "system",
                "content": "You are an expert HR consultant comparing job candidates."
            }, {
                "role": "user",
                "content": f"""Compare these candidates for {job.get('title', 'the role')}:

{candidates_text}

Return JSON:
{{
  "winner_reason": "<why the top candidate wins>",
  "ai_recommendation": "<overall recommendation paragraph>",
  "comparison_table": [
    {{"dimension": "Technical Skills", "scores": [{{"candidate": "Name", "score": 0-10, "note": "..."}}]}},
    {{"dimension": "Experience", "scores": [...]}},
    {{"dimension": "Education", "scores": [...]}},
    {{"dimension": "Culture Fit", "scores": [...]}},
    {{"dimension": "Growth Potential", "scores": [...]}}
  ]
}}"""
            }],
            temperature=0.2,
            response_format={"type": "json_object"},
        )

        data = json.loads(response.choices[0].message.content)
        return ComparisonResult(
            winner_id=candidates[0].get("id", ""),
            winner_reason=data.get("winner_reason", ""),
            rankings=[{"id": c.get("id"), "name": c.get("full_name"), "score": c.get("ai_score")} for c in candidates],
            comparison_table=data.get("comparison_table", []),
            ai_recommendation=data.get("ai_recommendation", ""),
        )

    def _rule_based_compare(self, candidates: list[dict], job: dict) -> ComparisonResult:
        winner = candidates[0]
        return ComparisonResult(
            winner_id=winner.get("id", ""),
            winner_reason=(
                f"{winner.get('full_name', 'Candidate 1')} leads with an AI score of "
                f"{winner.get('ai_score', 0):.0f}/100, strongest skills match, and "
                f"{winner.get('total_experience_years', 0)} years of relevant experience."
            ),
            rankings=[
                {"id": c.get("id"), "name": c.get("full_name"), "score": c.get("ai_score"), "rank": i+1}
                for i, c in enumerate(candidates)
            ],
            comparison_table=[
                {
                    "dimension": "AI Score",
                    "scores": [{"candidate": c.get("full_name"), "score": c.get("ai_score", 0)} for c in candidates]
                },
                {
                    "dimension": "Experience (years)",
                    "scores": [{"candidate": c.get("full_name"), "score": c.get("total_experience_years", 0)} for c in candidates]
                },
                {
                    "dimension": "Skills Count",
                    "scores": [{"candidate": c.get("full_name"), "score": len(c.get("skills") or [])} for c in candidates]
                },
            ],
            ai_recommendation=(
                f"Based on objective scoring, {winner.get('full_name')} is the recommended hire "
                f"for the {job.get('title', 'role')}. Add OpenAI API key for deeper AI analysis."
            ),
        )

    # ── Semantic Search ───────────────────────────────────────────────────────
    async def generate_embedding(self, text: str) -> list[float]:
        """Generate text embedding for semantic search."""
        if not self._available or not self._client:
            return []
        try:
            response = await self._client.embeddings.create(
                model="text-embedding-3-small",
                input=text[:8192],  # token limit
            )
            return response.data[0].embedding
        except Exception as e:
            logger.error(f"Embedding generation failed: {e}")
            return []

    async def batch_embeddings(self, texts: list[str]) -> list[list[float]]:
        """Batch generate embeddings efficiently."""
        if not self._available or not self._client:
            return [[] for _ in texts]
        try:
            response = await self._client.embeddings.create(
                model="text-embedding-3-small",
                input=[t[:8192] for t in texts],
            )
            return [item.embedding for item in response.data]
        except Exception as e:
            logger.error(f"Batch embedding failed: {e}")
            return [[] for _ in texts]


# ── Singleton ─────────────────────────────────────────────────────────────────
_ai_service: Optional[AIEvaluationService] = None


def get_ai_service() -> AIEvaluationService:
    global _ai_service
    if _ai_service is None:
        _ai_service = AIEvaluationService()
    return _ai_service
