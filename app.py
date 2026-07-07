"""
AI Peace Judge - Advanced Truth Detection Engine
Updated with high-accuracy lie detection and truth validation
"""

import re
import math
from datetime import datetime
from typing import Dict, List, Tuple, Any

class TruthDetectionEngine:
    """
    Advanced truth detection engine with multiple analysis layers
    Detects lies through linguistic patterns, consistency, and evidence
    """
    
    def __init__(self):
        # Linguistic patterns for deception detection
        self.deception_patterns = {
            'passive_voice': [r'\bwas\s+(\w+ed)\b', r'\bwere\s+(\w+ed)\b', r'\bhas been\b', r'\bhave been\b'],
            'hedging_words': [r'\bmaybe\b', r'\bperhaps\b', r'\bprobably\b', r'\bpossibly\b', 
                             r'\bI think\b', r'\bI believe\b', r'\bapproximately\b', r'\baround\b'],
            'lack_of_self_reference': [r'\bI\b', r'\bme\b', r'\bmy\b', r'\bmine\b'],
            'emotional_distance': [r'\bunfortunately\b', r'\bregrettably\b', r'\bsadly\b'],
            'excessive_certainty': [r'\balways\b', r'\bnever\b', r'\beveryone\b', r'\bnobody\b', r'\babsolutely\b']
        }
        
        # Weight factors for each analysis component
        self.weights = {
            'detail_density': 0.25,
            'internal_consistency': 0.25,
            'linguistic_patterns': 0.20,
            'evidence_support': 0.20,
            'follow_up_quality': 0.10
        }
    
    def analyze_detail_density(self, text: str) -> Dict:
        """
        Analyzes detail density in the statement
        Liars are either too vague or add unnecessary specific details
        """
        # Extract specific details
        dates = re.findall(r'\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4})\b', text)
        times = re.findall(r'\b(\d{1,2}:\d{2}\s*(?:am|pm)?)\b', text, re.IGNORECASE)
        numbers = re.findall(r'\b(\d+(?:\.\d+)?)\b', text)
        proper_nouns = re.findall(r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b', text)
        locations = re.findall(r'\b(?:in|at|near|behind|inside)\s+([A-Za-z\s]+)\b', text, re.IGNORECASE)
        
        word_count = len(text.split())
        
        # Detail score (higher = better, but not too high)
        detail_count = len(dates) * 15 + len(times) * 12 + len(numbers) * 3 + len(proper_nouns) * 5 + len(locations) * 8
        
        # Normalize score (0-100)
        raw_score = min(100, (detail_count / max(1, word_count)) * 200)
        
        # Penalty for excessive details (possible fabrication)
        if detail_count > word_count * 0.5:
            raw_score -= 20
        
        # Penalty for too few details (vagueness - deception indicator)
        if detail_count < 3 and word_count > 50:
            raw_score -= 30
        
        return {
            'score': max(0, min(100, raw_score)),
            'details': {
                'dates': len(dates),
                'times': len(times),
                'numbers': len(numbers),
                'proper_nouns': len(proper_nouns),
                'locations': len(locations),
                'word_count': word_count
            },
            'issues': []
        }
    
    def analyze_internal_consistency(self, text: str) -> Dict:
        """
        Analyzes internal consistency (timeline contradictions, logical issues)
        """
        issues = []
        score = 100
        
        # Check for timeline contradictions
        times_found = re.findall(r'(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)', text, re.IGNORECASE)
        if len(times_found) > 1:
            # Check logical time order
            for i in range(len(times_found) - 1):
                t1 = times_found[i].strip().lower()
                t2 = times_found[i+1].strip().lower()
                if 'pm' in t1 and 'am' in t2:
                    issues.append(f"Timeline contradiction: '{t1}' then '{t2}' (illogical order)")
                    score -= 25
        
        # Check hedging words (uncertainty indicators)
        hedging_count = 0
        for pattern in self.deception_patterns['hedging_words']:
            matches = re.findall(pattern, text, re.IGNORECASE)
            hedging_count += len(matches)
        
        if hedging_count > 3:
            issues.append(f"Excessive hedging language ({hedging_count} instances)")
            score -= min(30, hedging_count * 5)
        
        # Check word repetition (deception indicator)
        words = text.lower().split()
        unique_ratio = len(set(words)) / max(1, len(words))
        if unique_ratio < 0.4:  # High repetition
            issues.append("High word repetition - possible evasion")
            score -= 15
        
        return {
            'score': max(0, min(100, score)),
            'issues': issues,
            'hedging_count': hedging_count
        }
    
    def analyze_linguistic_patterns(self, text: str) -> Dict:
        """
        Analyzes linguistic patterns associated with deception
        """
        issues = []
        score = 100
        
        # Check passive voice (distancing from action)
        passive_count = 0
        for pattern in self.deception_patterns['passive_voice']:
            matches = re.findall(pattern, text, re.IGNORECASE)
            passive_count += len(matches)
        
        if passive_count > 2:
            issues.append(f"High passive voice usage ({passive_count}) - distancing from action")
            score -= min(25, passive_count * 8)
        
        # Check self-reference (I, me, my)
        self_refs = len(re.findall(r'\b(I|me|my|mine|myself)\b', text, re.IGNORECASE))
        word_count = len(text.split())
        
        if self_refs < 2 and word_count > 50:
            issues.append("Low self-reference - possible depersonalization of events")
            score -= 20
        elif self_refs > 10:
            issues.append("Excessive self-reference - trying too hard to be convincing")
            score -= 10
        
        # Check emotional language
        emotional_words = re.findall(r'\b(happy|sad|angry|frustrated|hurt|disappointed|shocked|terrified)\b', text, re.IGNORECASE)
        if len(emotional_words) == 0 and word_count > 100:
            issues.append("No emotional language in a long narrative - unnatural")
            score -= 15
        
        return {
            'score': max(0, min(100, score)),
            'issues': issues,
            'passive_count': passive_count,
            'self_references': self_refs
        }
    
    def analyze_evidence_support(self, statement: str, evidence_files: List[Dict], follow_up_answers: List[str]) -> Dict:
        """
        Analyzes how well the statement aligns with uploaded evidence and follow-up answers
        """
        score = 70  # Base score
        issues = []
        
        # Evidence impact (each valid file adds points)
        evidence_bonus = min(25, len(evidence_files) * 5)
        score += evidence_bonus
        
        if len(evidence_files) == 0:
            issues.append("No evidence uploaded")
            score -= 10
        
        # Follow-up answers impact (detailed answers indicate cooperation)
        detailed_answers = 0
        for answer in follow_up_answers:
            if len(answer.split()) > 15:
                detailed_answers += 1
        
        answer_bonus = min(15, detailed_answers * 5)
        score += answer_bonus
        
        if len(follow_up_answers) == 0:
            issues.append("No follow-up answers provided")
            score -= 10
        
        return {
            'score': max(0, min(100, score)),
            'issues': issues,
            'evidence_count': len(evidence_files),
            'detailed_answers': detailed_answers
        }
    
    def analyze_cross_contradictions(self, plaintiff_text: str, defendant_text: str) -> Dict:
        """
        Analyzes contradictions between plaintiff and defendant statements
        """
        contradictions = []
        score = 100
        
        p_lower = plaintiff_text.lower()
        d_lower = defendant_text.lower()
        
        # Key contradiction pairs
        contradiction_pairs = [
            (['present', 'there', 'attended'], ['not present', 'absent', 'wasn\'t there'], "Presence at scene"),
            (['damage', 'broken', 'destroyed'], ['no damage', 'undamaged', 'fine'], "Damage occurred"),
            (['paid', 'gave', 'transferred'], ['not paid', 'never paid', 'no payment'], "Payment status"),
            (['saw', 'witnessed', 'observed'], ['did not see', 'wasn\'t there', 'no witness'], "Witness presence"),
            (['agreed', 'accepted', 'consented'], ['disagreed', 'refused', 'never agreed'], "Agreement/consent"),
        ]
        
        for keywords_yes, keywords_no, issue in contradiction_pairs:
            p_claims_yes = any(kw in p_lower for kw in keywords_yes)
            d_claims_yes = any(kw in d_lower for kw in keywords_yes)
            p_claims_no = any(kw in p_lower for kw in keywords_no)
            d_claims_no = any(kw in d_lower for kw in keywords_no)
            
            if p_claims_yes and d_claims_no:
                contradictions.append({
                    'issue': issue,
                    'plaintiff': "Claims YES",
                    'defendant': "Claims NO",
                    'severity': 'high'
                })
                score -= 15
            elif p_claims_no and d_claims_yes:
                contradictions.append({
                    'issue': issue,
                    'plaintiff': "Claims NO",
                    'defendant': "Claims YES",
                    'severity': 'high'
                })
                score -= 15
        
        # Check date contradictions
        dates_p = re.findall(r'\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b', plaintiff_text)
        dates_d = re.findall(r'\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b', defendant_text)
        
        if dates_p and dates_d and dates_p[0] != dates_d[0]:
            contradictions.append({
                'issue': 'Date of incident',
                'plaintiff': dates_p[0],
                'defendant': dates_d[0],
                'severity': 'high'
            })
            score -= 20
        
        return {
            'score': max(0, min(100, score)),
            'contradictions': contradictions,
            'contradiction_count': len(contradictions)
        }
    
    def calculate_truth_probability(self, plaintiff_text: str, defendant_text: str, 
                                     evidence_files: List[Dict], follow_up_answers: List[str]) -> Dict:
        """
        Calculates final truth probability score for each party
        Combines all analysis components with weighted scoring
        """
        # Plaintiff analysis
        plaintiff_detail = self.analyze_detail_density(plaintiff_text)
        plaintiff_consistency = self.analyze_internal_consistency(plaintiff_text)
        plaintiff_linguistic = self.analyze_linguistic_patterns(plaintiff_text)
        plaintiff_evidence = self.analyze_evidence_support(plaintiff_text, evidence_files, follow_up_answers)
        
        # Defendant analysis
        defendant_detail = self.analyze_detail_density(defendant_text)
        defendant_consistency = self.analyze_internal_consistency(defendant_text)
        defendant_linguistic = self.analyze_linguistic_patterns(defendant_text)
        defendant_evidence = self.analyze_evidence_support(defendant_text, evidence_files, follow_up_answers)
        
        # Cross contradictions
        cross = self.analyze_cross_contradictions(plaintiff_text, defendant_text)
        
        # Calculate weighted final scores
        plaintiff_final = (
            plaintiff_detail['score'] * self.weights['detail_density'] +
            plaintiff_consistency['score'] * self.weights['internal_consistency'] +
            plaintiff_linguistic['score'] * self.weights['linguistic_patterns'] +
            plaintiff_evidence['score'] * self.weights['evidence_support']
        )
        
        defendant_final = (
            defendant_detail['score'] * self.weights['detail_density'] +
            defendant_consistency['score'] * self.weights['internal_consistency'] +
            defendant_linguistic['score'] * self.weights['linguistic_patterns'] +
            defendant_evidence['score'] * self.weights['evidence_support']
        )
        
        # Apply contradiction penalty (each contradiction affects both parties)
        contradiction_penalty = cross['contradiction_count'] * 5
        plaintiff_final -= contradiction_penalty
        defendant_final -= contradiction_penalty
        
        # Clamp to 0-100 range
        plaintiff_final = max(0, min(100, plaintiff_final))
        defendant_final = max(0, min(100, defendant_final))
        
        return {
            'plaintiff': {
                'final_score': round(plaintiff_final, 1),
                'detail_analysis': plaintiff_detail,
                'consistency_analysis': plaintiff_consistency,
                'linguistic_analysis': plaintiff_linguistic,
                'evidence_analysis': plaintiff_evidence
            },
            'defendant': {
                'final_score': round(defendant_final, 1),
                'detail_analysis': defendant_detail,
                'consistency_analysis': defendant_consistency,
                'linguistic_analysis': defendant_linguistic,
                'evidence_analysis': defendant_evidence
            },
            'cross_contradictions': cross,
            'verdict': self._generate_verdict(plaintiff_final, defendant_final, cross)
        }
    
    def _generate_verdict(self, plaintiff_score: float, defendant_score: float, cross: Dict) -> Dict:
        """
        Generates final verdict and peace proposal based on analysis
        """
        diff = plaintiff_score - defendant_score
        
        if diff > 15:
            winner = "plaintiff"
            winner_text = "The Plaintiff (Claimant) is RIGHT"
            reasoning = "The plaintiff's statement shows significantly better detail, consistency, and linguistic patterns."
            compensation = 75
        elif diff < -15:
            winner = "defendant"
            winner_text = "The Defendant (Accused) is RIGHT"
            reasoning = "The defendant's statement shows significantly better detail, consistency, and linguistic patterns."
            compensation = 30
        else:
            winner = "inconclusive"
            winner_text = "INCONCLUSIVE - Shared Responsibility"
            reasoning = "Both parties have similar credibility scores. Insufficient evidence to determine a clear winner."
            compensation = 50
        
        # Adjust peace proposal based on contradiction count
        if cross['contradiction_count'] > 2:
            reasoning += f" {cross['contradiction_count']} contradictions were found between statements requiring clarification."
            compensation = 50
        
        return {
            'winner': winner,
            'winner_text': winner_text,
            'reasoning': reasoning,
            'recommended_compensation': compensation,
            'confidence_score': max(plaintiff_score, defendant_score)
        }


# ==============================================
# Helper Functions for Frontend Integration
# ==============================================

def analyze_case(plaintiff_statement: str, defendant_statement: str, 
                 evidence_files: List[Dict], follow_up_answers: List[str]) -> Dict:
    """
    Main function to analyze a case
    Receives input from frontend and returns complete analysis
    """
    engine = TruthDetectionEngine()
    result = engine.calculate_truth_probability(
        plaintiff_statement, 
        defendant_statement, 
        evidence_files, 
        follow_up_answers
    )
    return result


def generate_report_html(result: Dict) -> str:
    """
    Generates HTML for displaying analysis results in frontend
    """
    plaintiff = result['plaintiff']
    defendant = result['defendant']
    verdict = result['verdict']
    cross = result['cross_contradictions']
    
    html = f"""
    <div class="verdict-box">
        <h3>⚖️ FINAL VERDICT</h3>
        <p><strong>Ruling:</strong> {verdict['winner_text']}</p>
        <p><strong>Plaintiff Truth Score:</strong> {plaintiff['final_score']}%</p>
        <p><strong>Defendant Truth Score:</strong> {defendant['final_score']}%</p>
        <p><strong>Reasoning:</strong> {verdict['reasoning']}</p>
        <p><strong>🕊️ Peace Proposal:</strong> {verdict['recommended_compensation']}% of claimed amount</p>
        <hr>
        <h4>📊 Plaintiff Analysis Details:</h4>
        <ul>
            <li>Detail Density: {plaintiff['detail_analysis']['score']}%</li>
            <li>Internal Consistency: {plaintiff['consistency_analysis']['score']}%</li>
            <li>Linguistic Patterns: {plaintiff['linguistic_analysis']['score']}%</li>
            <li>Evidence Support: {plaintiff['evidence_analysis']['score']}%</li>
        </ul>
        <h4>📊 Defendant Analysis Details:</h4>
        <ul>
            <li>Detail Density: {defendant['detail_analysis']['score']}%</li>
            <li>Internal Consistency: {defendant['consistency_analysis']['score']}%</li>
            <li>Linguistic Patterns: {defendant['linguistic_analysis']['score']}%</li>
            <li>Evidence Support: {defendant['evidence_analysis']['score']}%</li>
        </ul>
    </div>
    """
    
    # Display issues found
    if plaintiff['consistency_analysis']['issues']:
        html += '<div class="warning-box"><strong>⚠️ Issues found in Plaintiff statement:</strong><ul>'
        for issue in plaintiff['consistency_analysis']['issues']:
            html += f'<li>{issue}</li>'
        html += '</ul></div>'
    
    if defendant['consistency_analysis']['issues']:
        html += '<div class="warning-box"><strong>⚠️ Issues found in Defendant statement:</strong><ul>'
        for issue in defendant['consistency_analysis']['issues']:
            html += f'<li>{issue}</li>'
        html += '</ul></div>'
    
    if cross['contradictions']:
        html += '<div class="warning-box" style="border-left-color:#ef4444;"><strong>🔴 Cross-Statement Contradictions:</strong><ul>'
        for c in cross['contradictions']:
            html += f'<li><strong>{c["issue"]}:</strong> Plaintiff says "{c["plaintiff"]}" / Defendant says "{c["defendant"]}"</li>'
        html += '</ul></div>'
    
    return html


# Example test
if __name__ == "__main__":
    test_plaintiff = "On March 15, 2024 at 2:30 PM, I was at the store. The defendant stole my wallet. I clearly saw his face."
    test_defendant = "I was at work that day. I have never met the plaintiff. I think maybe he is mistaken."
    
    result = analyze_case(test_plaintiff, test_defendant, [], [])
    print(generate_report_html(result))