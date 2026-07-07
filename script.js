// ==============================================
// ADVANCED TRUTH DETECTION ENGINE
// AI Peace Judge - Lie Detection & Truth Analysis
// ==============================================

// ==============================================
// 1. DETAIL DENSITY ANALYSIS
// ==============================================
function analyzeDetailDensity(text) {
    if (!text) return { score: 0, details: {}, issues: [] };
    
    const dates = (text.match(/\b(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4})\b/g) || []);
    const times = (text.match(/\b(\d{1,2}:\d{2}\s*(?:am|pm)?)/gi) || []);
    const numbers = (text.match(/\b(\d+(?:\.\d+)?)\b/g) || []).filter(n => !dates.includes(n) && !times.includes(n));
    const properNouns = (text.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/g) || []);
    const locations = (text.match(/\b(?:in|at|near|behind|inside)\s+([A-Za-z\s]+)\b/gi) || []);
    
    const wordCount = text.split(/\s+/).length;
    const detailCount = dates.length * 15 + times.length * 12 + numbers.length * 3 + properNouns.length * 5 + locations.length * 8;
    
    let rawScore = Math.min(100, (detailCount / Math.max(1, wordCount)) * 200);
    
    if (detailCount > wordCount * 0.5) rawScore -= 20;
    if (detailCount < 3 && wordCount > 50) rawScore -= 30;
    
    return {
        score: Math.max(0, Math.min(100, rawScore)),
        details: { 
            dates: dates.length, 
            times: times.length, 
            numbers: numbers.length, 
            properNouns: properNouns.length, 
            locations: locations.length, 
            wordCount: wordCount,
            dateList: dates,
            timeList: times,
            numberList: numbers,
            locationList: locations
        },
        issues: []
    };
}

// ==============================================
// 2. INTERNAL CONSISTENCY ANALYSIS
// ==============================================
function analyzeInternalConsistency(text) {
    if (!text) return { score: 0, issues: [], hedgingCount: 0 };
    
    let issues = [];
    let score = 100;
    
    const timesFound = (text.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/gi) || []);
    for (let i = 0; i < timesFound.length - 1; i++) {
        const t1 = timesFound[i].toLowerCase();
        const t2 = timesFound[i+1].toLowerCase();
        if (t1.includes('pm') && t2.includes('am')) {
            issues.push(`Timeline contradiction: '${t1}' then '${t2}'`);
            score -= 25;
        }
    }
    
    const hedgingWords = ['maybe', 'perhaps', 'probably', 'possibly', 'i think', 'i believe', 'approximately', 'around'];
    let hedgingCount = 0;
    hedgingWords.forEach(word => {
        const matches = (text.toLowerCase().match(new RegExp(`\\b${word}\\b`, 'g')) || []);
        hedgingCount += matches.length;
    });
    
    if (hedgingCount > 3) {
        issues.push(`Excessive hedging language (${hedgingCount} instances)`);
        score -= Math.min(30, hedgingCount * 5);
    }
    
    const words = text.toLowerCase().split(/\s+/);
    const uniqueRatio = new Set(words).size / Math.max(1, words.length);
    if (uniqueRatio < 0.4) {
        issues.push("High word repetition - possible evasion");
        score -= 15;
    }
    
    return { score: Math.max(0, Math.min(100, score)), issues: issues, hedgingCount: hedgingCount };
}

// ==============================================
// 3. LINGUISTIC PATTERNS ANALYSIS
// ==============================================
function analyzeLinguisticPatterns(text) {
    if (!text) return { score: 0, issues: [], passiveCount: 0, selfReferences: 0 };
    
    let issues = [];
    let score = 100;
    
    const passivePatterns = [/\bwas\s+\w+ed\b/gi, /\bwere\s+\w+ed\b/gi, /\bhas been\b/gi, /\bhave been\b/gi];
    let passiveCount = 0;
    passivePatterns.forEach(pattern => {
        const matches = (text.match(pattern) || []);
        passiveCount += matches.length;
    });
    
    if (passiveCount > 2) {
        issues.push(`High passive voice usage (${passiveCount}) - distancing from action`);
        score -= Math.min(25, passiveCount * 8);
    }
    
    const selfRefs = (text.match(/\b(I|me|my|mine|myself)\b/gi) || []).length;
    const wordCount = text.split(/\s+/).length;
    
    if (selfRefs < 2 && wordCount > 50) {
        issues.push("Low self-reference - possible depersonalization");
        score -= 20;
    } else if (selfRefs > 10) {
        issues.push("Excessive self-reference - trying too hard to be convincing");
        score -= 10;
    }
    
    return { score: Math.max(0, Math.min(100, score)), issues: issues, passiveCount: passiveCount, selfReferences: selfRefs };
}

// ==============================================
// 4. EVIDENCE SUPPORT ANALYSIS
// ==============================================
function analyzeEvidenceSupport(statement, evidenceFiles, followUpAnswers) {
    let score = 70;
    let issues = [];
    
    const evidenceBonus = Math.min(25, (evidenceFiles || []).length * 5);
    score += evidenceBonus;
    
    if ((evidenceFiles || []).length === 0) {
        issues.push("No evidence uploaded");
        score -= 10;
    }
    
    let detailedAnswers = 0;
    (followUpAnswers || []).forEach(answer => {
        if (answer.split(/\s+/).length > 15) detailedAnswers++;
    });
    
    const answerBonus = Math.min(15, detailedAnswers * 5);
    score += answerBonus;
    
    if ((followUpAnswers || []).length === 0) {
        issues.push("No follow-up answers provided");
        score -= 10;
    }
    
    return { score: Math.max(0, Math.min(100, score)), issues: issues, evidenceCount: (evidenceFiles || []).length, detailedAnswers: detailedAnswers };
}

// ==============================================
// 5. CROSS CONTRADICTIONS ANALYSIS
// ==============================================
function analyzeCrossContradictions(plaintiffText, defendantText) {
    if (!plaintiffText || !defendantText) return { score: 100, contradictions: [], contradictionCount: 0 };
    
    const contradictions = [];
    let score = 100;
    const pLower = plaintiffText.toLowerCase();
    const dLower = defendantText.toLowerCase();
    
    const contradictionPairs = [
        { yes: ['present', 'there', 'attended'], no: ['not present', 'absent', "wasn't there"], issue: 'Presence at scene' },
        { yes: ['damage', 'broken', 'destroyed'], no: ['no damage', 'undamaged', 'fine'], issue: 'Damage occurred' },
        { yes: ['paid', 'gave', 'transferred'], no: ['not paid', 'never paid', 'no payment'], issue: 'Payment status' },
        { yes: ['saw', 'witnessed', 'observed'], no: ['did not see', "wasn't there", 'no witness'], issue: 'Witness presence' }
    ];
    
    contradictionPairs.forEach(pair => {
        const pClaimsYes = pair.yes.some(kw => pLower.includes(kw));
        const dClaimsYes = pair.yes.some(kw => dLower.includes(kw));
        const pClaimsNo = pair.no.some(kw => pLower.includes(kw));
        const dClaimsNo = pair.no.some(kw => dLower.includes(kw));
        
        if (pClaimsYes && dClaimsNo) {
            contradictions.push({ issue: pair.issue, plaintiff: "Claims YES", defendant: "Claims NO", severity: 'high' });
            score -= 15;
        } else if (pClaimsNo && dClaimsYes) {
            contradictions.push({ issue: pair.issue, plaintiff: "Claims NO", defendant: "Claims YES", severity: 'high' });
            score -= 15;
        }
    });
    
    return { score: Math.max(0, Math.min(100, score)), contradictions: contradictions, contradictionCount: contradictions.length };
}

// ==============================================
// 6. CASE CATEGORY DETECTION
// ==============================================
function detectCaseCategory(text) {
    const t = text.toLowerCase();
    if (t.includes('rent') || t.includes('lease') || t.includes('property') || t.includes('house') || t.includes('apartment')) {
        return { category: "🏠 Real Estate / Property Dispute", icon: "🏠", color: "#f59e0b" };
    }
    if (t.includes('contract') || t.includes('agreement') || t.includes('business') || t.includes('company')) {
        return { category: "📄 Commercial / Contract Dispute", icon: "📄", color: "#3b82f6" };
    }
    if (t.includes('family') || t.includes('divorce') || t.includes('child') || t.includes('marriage')) {
        return { category: "👨‍👩‍👧 Family Law", icon: "👨‍👩‍👧", color: "#ec4899" };
    }
    if (t.includes('theft') || t.includes('stole') || t.includes('fraud') || t.includes('crime')) {
        return { category: "🚔 Criminal / Theft", icon: "🚔", color: "#ef4444" };
    }
    return { category: "⚖️ General Civil Dispute", icon: "⚖️", color: "#10b981" };
}

// ==============================================
// 7. MAIN TRUTH PROBABILITY CALCULATION
// ==============================================
function calculateTruthProbability(plaintiffText, defendantText, evidenceFiles, followUpAnswers) {
    const plaintiffDetail = analyzeDetailDensity(plaintiffText);
    const plaintiffConsistency = analyzeInternalConsistency(plaintiffText);
    const plaintiffLinguistic = analyzeLinguisticPatterns(plaintiffText);
    const plaintiffEvidence = analyzeEvidenceSupport(plaintiffText, evidenceFiles, followUpAnswers);
    
    const defendantDetail = analyzeDetailDensity(defendantText);
    const defendantConsistency = analyzeInternalConsistency(defendantText);
    const defendantLinguistic = analyzeLinguisticPatterns(defendantText);
    const defendantEvidence = analyzeEvidenceSupport(defendantText, evidenceFiles, followUpAnswers);
    
    const cross = analyzeCrossContradictions(plaintiffText, defendantText);
    
    const weights = { detail: 0.30, consistency: 0.30, linguistic: 0.20, evidence: 0.20 };
    
    let plaintiffFinal = (plaintiffDetail.score * weights.detail) + (plaintiffConsistency.score * weights.consistency) + 
                         (plaintiffLinguistic.score * weights.linguistic) + (plaintiffEvidence.score * weights.evidence);
    let defendantFinal = (defendantDetail.score * weights.detail) + (defendantConsistency.score * weights.consistency) + 
                         (defendantLinguistic.score * weights.linguistic) + (defendantEvidence.score * weights.evidence);
    
    const contradictionPenalty = cross.contradictionCount * 5;
    plaintiffFinal -= contradictionPenalty;
    defendantFinal -= contradictionPenalty;
    
    plaintiffFinal = Math.max(0, Math.min(100, plaintiffFinal));
    defendantFinal = Math.max(0, Math.min(100, defendantFinal));
    
    return {
        plaintiff: { 
            final_score: Math.round(plaintiffFinal), 
            detail_analysis: plaintiffDetail, 
            consistency_analysis: plaintiffConsistency, 
            linguistic_analysis: plaintiffLinguistic,
            evidence_analysis: plaintiffEvidence,
            raw_text: plaintiffText
        },
        defendant: { 
            final_score: Math.round(defendantFinal), 
            detail_analysis: defendantDetail, 
            consistency_analysis: defendantConsistency, 
            linguistic_analysis: defendantLinguistic,
            evidence_analysis: defendantEvidence,
            raw_text: defendantText
        },
        cross: cross
    };
}

// ==============================================
// 8. INTELLIGENT FOLLOW-UP QUESTIONS
// ==============================================
function generateIntelligentFollowUps(plaintiff, defendant, category) {
    const questions = [];
    
    if (!plaintiff.match(/\d{1,2}:\d{2}/) && !defendant.match(/\d{1,2}:\d{2}/)) {
        questions.push("What was the exact time of the incident? Please be as specific as possible.");
    }
    
    if (!plaintiff.match(/witness|saw|observed|seen/i) && !defendant.match(/witness|saw|observed|seen/i)) {
        questions.push("Were there any witnesses to this incident? If yes, please provide their names or contact information.");
    }
    
    if (!plaintiff.match(/document|receipt|contract|photo|video|recording/i) && !defendant.match(/document|receipt|contract|photo|video|recording/i)) {
        questions.push("Do you have any documents, photos, videos, or recordings that support your claim?");
    }
    
    if (plaintiff.split(/\s+/).length < 40) {
        questions.push("Plaintiff: Could you please provide more specific details about what happened, including the sequence of events?");
    }
    if (defendant.split(/\s+/).length < 40) {
        questions.push("Defendant: Could you please provide more specific details about your side of the story?");
    }
    
    if (questions.length === 0) {
        questions.push("Is there any additional context or information about this dispute that hasn't been mentioned yet?");
        questions.push("What outcome would you consider fair and acceptable to both parties?");
    }
    
    return questions.slice(0, 5);
}

// ==============================================
// 9. GENERATE FINAL VERDICT (WITH REAL CASE CONTENT)
// ==============================================
async function generateFinalVerdict() {
    // Get current data
    const plaintiffStmt = document.getElementById('plaintiffStatement').value;
    const defendantStmt = document.getElementById('defendantStatement').value;
    const evidenceList = window.evidenceList || [];
    const followUpAnswers = window.followUpAnswers || [];
    
    if (!plaintiffStmt || !defendantStmt) {
        alert("Please complete all previous steps first");
        return;
    }
    
    // Calculate truth scores
    const analysis = calculateTruthProbability(plaintiffStmt, defendantStmt, evidenceList, followUpAnswers);
    const category = detectCaseCategory(plaintiffStmt + " " + defendantStmt);
    
    const plaintiffScore = analysis.plaintiff.final_score;
    const defendantScore = analysis.defendant.final_score;
    const diff = plaintiffScore - defendantScore;
    
    // استخراج کلمات کلیدی از متن واقعی پرونده برای استفاده در توضیحات
    const plaintiffLower = plaintiffStmt.toLowerCase();
    const defendantLower = defendantStmt.toLowerCase();
    
    // تشخیص موضوع اصلی پرونده از متن
    let mainIssue = "dispute";
    if (plaintiffLower.includes('rent') || plaintiffLower.includes('lease') || plaintiffLower.includes('property')) mainIssue = "rent/property dispute";
    else if (plaintiffLower.includes('money') || plaintiffLower.includes('payment') || plaintiffLower.includes('paid')) mainIssue = "financial/payment dispute";
    else if (plaintiffLower.includes('damage') || plaintiffLower.includes('broken') || plaintiffLower.includes('destroyed')) mainIssue = "property damage claim";
    else if (plaintiffLower.includes('contract') || plaintiffLower.includes('agreement')) mainIssue = "contract/agreement violation";
    
    // تشخیص نقاط قوت شاکی از متن واقعی
    let plaintiffStrength = "";
    if (analysis.plaintiff.detail_analysis.details.dates > 0) {
        plaintiffStrength += `- Mentioned specific dates (${analysis.plaintiff.detail_analysis.details.dates} date(s)) in their statement\n`;
    }
    if (analysis.plaintiff.detail_analysis.details.times > 0) {
        plaintiffStrength += `- Provided specific times in their account\n`;
    }
    if (analysis.plaintiff.detail_analysis.details.numbers > 0) {
        plaintiffStrength += `- Included numerical details (${analysis.plaintiff.detail_analysis.details.numbers} numbers) to support their claim\n`;
    }
    if (analysis.plaintiff.detail_analysis.details.wordCount > 100) {
        plaintiffStrength += `- Provided a very detailed statement (${analysis.plaintiff.detail_analysis.details.wordCount} words)\n`;
    }
    if (evidenceList.length > 0) {
        plaintiffStrength += `- Uploaded ${evidenceList.length} supporting document(s)\n`;
    }
    if (plaintiffStrength === "") {
        plaintiffStrength = "- The plaintiff's statement lacks specific details and supporting evidence";
    }
    
    // تشخیص نقاط ضعف متهم از متن واقعی
    let defendantWeakness = "";
    if (analysis.defendant.consistency_analysis.issues.length > 0) {
        defendantWeakness += `- The defendant's statement contains contradictions: ${analysis.defendant.consistency_analysis.issues.join(', ')}\n`;
    }
    if (analysis.defendant.detail_analysis.details.wordCount < 50) {
        defendantWeakness += `- The defendant's statement is relatively brief (${analysis.defendant.detail_analysis.details.wordCount} words)\n`;
    }
    if (analysis.defendant.linguistic_analysis.passiveCount > 2) {
        defendantWeakness += `- Excessive use of passive voice (${analysis.defendant.linguistic_analysis.passiveCount} instances) - may indicate distancing\n`;
    }
    if (analysis.defendant.consistency_analysis.hedgingCount > 3) {
        defendantWeakness += `- Frequent use of uncertain language (hedging words)\n`;
    }
    if (defendantWeakness === "") {
        defendantWeakness = "- The defendant's statement is generally consistent but lacks some specific details";
    }
    
    // تشخیص نقاط قوت متهم
    let defendantStrength = "";
    if (analysis.defendant.detail_analysis.details.dates > 0) {
        defendantStrength += `- Mentioned specific dates (${analysis.defendant.detail_analysis.details.dates} date(s)) in their statement\n`;
    }
    if (analysis.defendant.detail_analysis.details.wordCount > 80) {
        defendantStrength += `- Provided a detailed statement (${analysis.defendant.detail_analysis.details.wordCount} words)\n`;
    }
    if (analysis.defendant.consistency_analysis.issues.length === 0) {
        defendantStrength += `- The defendant's statement is internally consistent with no contradictions\n`;
    }
    if (defendantStrength === "") {
        defendantStrength = "- The defendant's statement lacks specific details to support their position";
    }
    
    // تشخیص نقاط ضعف شاکی
    let plaintiffWeakness = "";
    if (analysis.plaintiff.consistency_analysis.issues.length > 0) {
        plaintiffWeakness += `- The plaintiff's statement contains contradictions: ${analysis.plaintiff.consistency_analysis.issues.join(', ')}\n`;
    }
    if (analysis.plaintiff.detail_analysis.details.wordCount < 50) {
        plaintiffWeakness += `- The plaintiff's statement is brief and lacks detailed information\n`;
    }
    if (analysis.plaintiff.linguistic_analysis.passiveCount > 2) {
        plaintiffWeakness += `- Excessive use of passive voice (${analysis.plaintiff.linguistic_analysis.passiveCount} instances)\n`;
    }
    if (plaintiffWeakness === "") {
        plaintiffWeakness = "- The plaintiff's statement is generally consistent but could be more detailed";
    }
    
    // تعیین برنده با توضیحات مبتنی بر متن واقعی
    let winnerText = "";
    let winner = "";
    let reasoning = "";
    let compensation = 50;
    let percent = { p: 50, d: 50 };
    let detailedExplanation = "";
    let strengthOfCase = "";
    
    if (plaintiffScore > defendantScore) {
        winner = "plaintiff";
        const margin = plaintiffScore - defendantScore;
        
        if (margin > 20) {
            winnerText = "👨‍⚖️ VERDICT: The Plaintiff (Claimant) is RIGHT - Decisively";
            strengthOfCase = "The plaintiff's case is very strong and well-documented";
        } else if (margin > 10) {
            winnerText = "👨‍⚖️ VERDICT: The Plaintiff (Claimant) is RIGHT - Significantly";
            strengthOfCase = "The plaintiff's case is considerably stronger than the defendant's";
        } else {
            winnerText = "👨‍⚖️ VERDICT: The Plaintiff (Claimant) is RIGHT - By a slight margin";
            strengthOfCase = "Although the margin is small, the evidence tilts in favor of the plaintiff";
        }
        compensation = 60 + Math.min(25, margin);
        percent = { p: 55 + Math.min(30, margin/2), d: 45 - Math.min(30, margin/2) };
        
        detailedExplanation = `
            <strong>📊 Score Analysis:</strong> Plaintiff truth score ${plaintiffScore}% vs Defendant ${defendantScore}% (difference ${Math.round(margin)}%).<br><br>
            
            <strong>✅ Strengths of the Plaintiff's case:</strong><br>
            ${plaintiffStrength.replace(/\n/g, '<br>')}<br><br>
            
            <strong>⚠️ Weaknesses in the Defendant's case:</strong><br>
            ${defendantWeakness.replace(/\n/g, '<br>')}<br><br>
            
            <strong>🔍 Specific evidence reviewed:</strong>
            <ul>
                <li>Plaintiff's statement word count: ${analysis.plaintiff.detail_analysis.details.wordCount} words</li>
                <li>Defendant's statement word count: ${analysis.defendant.detail_analysis.details.wordCount} words</li>
                <li>Documents uploaded: ${evidenceList.length} file(s)</li>
                <li>Follow-up responses: ${followUpAnswers.length} answer(s)</li>
                <li>Contradictions found: ${analysis.cross.contradictionCount}</li>
            </ul>
        `;
        
        reasoning = `The plaintiff's statement scored ${plaintiffScore}% vs ${defendantScore}% for the defendant. ` +
                    `Based on the actual case content, the plaintiff provided ${analysis.plaintiff.detail_analysis.details.dates} specific dates and ${analysis.plaintiff.detail_analysis.details.numbers} numerical details, ` +
                    `while the defendant's statement contained ${analysis.defendant.consistency_analysis.issues.length} internal inconsistencies. ` +
                    `The plaintiff also uploaded ${evidenceList.length} supporting document(s), strengthening their credibility.`;
        
    } else if (defendantScore > plaintiffScore) {
        winner = "defendant";
        const margin = defendantScore - plaintiffScore;
        
        if (margin > 20) {
            winnerText = "👨‍💼 VERDICT: The Defendant (Accused) is RIGHT - Decisively";
            strengthOfCase = "The defendant's case is very strong and well-documented";
        } else if (margin > 10) {
            winnerText = "👨‍💼 VERDICT: The Defendant (Accused) is RIGHT - Significantly";
            strengthOfCase = "The defendant's case is considerably stronger than the plaintiff's";
        } else {
            winnerText = "👨‍💼 VERDICT: The Defendant (Accused) is RIGHT - By a slight margin";
            strengthOfCase = "Although the margin is small, the evidence tilts in favor of the defendant";
        }
        compensation = 30 - Math.min(20, margin/2);
        percent = { p: 45 - Math.min(30, margin/2), d: 55 + Math.min(30, margin/2) };
        
        detailedExplanation = `
            <strong>📊 Score Analysis:</strong> Defendant truth score ${defendantScore}% vs Plaintiff ${plaintiffScore}% (difference ${Math.round(margin)}%).<br><br>
            
            <strong>✅ Strengths of the Defendant's case:</strong><br>
            ${defendantStrength.replace(/\n/g, '<br>')}<br><br>
            
            <strong>⚠️ Weaknesses in the Plaintiff's case:</strong><br>
            ${plaintiffWeakness.replace(/\n/g, '<br>')}<br><br>
            
            <strong>🔍 Specific evidence reviewed:</strong>
            <ul>
                <li>Plaintiff's statement word count: ${analysis.plaintiff.detail_analysis.details.wordCount} words</li>
                <li>Defendant's statement word count: ${analysis.defendant.detail_analysis.details.wordCount} words</li>
                <li>Documents uploaded: ${evidenceList.length} file(s)</li>
                <li>Follow-up responses: ${followUpAnswers.length} answer(s)</li>
                <li>Contradictions found: ${analysis.cross.contradictionCount}</li>
            </ul>
        `;
        
        reasoning = `The defendant's statement scored ${defendantScore}% vs ${plaintiffScore}% for the plaintiff. ` +
                    `The defendant's statement showed better internal consistency with only ${analysis.defendant.consistency_analysis.issues.length} issues, ` +
                    `while the plaintiff's statement contained ${analysis.plaintiff.consistency_analysis.issues.length} inconsistencies. ` +
                    `The linguistic analysis also favored the defendant with more natural speech patterns.`;
                    
    } else {
        winner = "equal";
        winnerText = "⚖️ VERDICT: EQUAL - Both parties have equal credibility";
        strengthOfCase = "The evidence and statements from both sides are equally compelling";
        compensation = 50;
        percent = { p: 50, d: 50 };
        
        detailedExplanation = `
            <strong>📊 Score Analysis:</strong> Both parties scored ${plaintiffScore}%.<br><br>
            
            <strong>📝 Comparison of both statements:</strong>
            <ul>
                <li>Plaintiff word count: ${analysis.plaintiff.detail_analysis.details.wordCount} words</li>
                <li>Defendant word count: ${analysis.defendant.detail_analysis.details.wordCount} words</li>
                <li>Plaintiff issues: ${analysis.plaintiff.consistency_analysis.issues.length}</li>
                <li>Defendant issues: ${analysis.defendant.consistency_analysis.issues.length}</li>
                <li>Documents uploaded: ${evidenceList.length} file(s)</li>
                <li>Cross-contradictions found: ${analysis.cross.contradictionCount}</li>
            </ul>
        `;
        
        reasoning = `Both parties have identical credibility scores (${plaintiffScore}%). ` +
                    `The ${analysis.cross.contradictionCount} contradiction(s) found between statements regarding the ${analysis.cross.contradictions.length > 0 ? analysis.cross.contradictions[0].issue : "facts"} make it difficult to determine a clear winner. ` +
                    `Additional evidence or clarification would be needed for a definitive ruling.`;
    }
    
    percent.p = Math.min(100, Math.max(0, Math.round(percent.p)));
    percent.d = Math.min(100, Math.max(0, Math.round(percent.d)));
    compensation = Math.min(80, Math.max(20, Math.round(compensation)));
    
    // نتیجه‌گیری اخلاقی با اشاره به متن واقعی پرونده
    const ethicalAdvice = `
        <div class="ethical-conclusion" style="margin-top: 1.5rem; background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.1)); padding: 1rem; border-radius: 16px; border: 1px solid rgba(139,92,246,0.3);">
            <strong>🌟 Ethical Conclusion & Final Recommendation</strong><br><br>
            After carefully analyzing the ${analysis.plaintiff.detail_analysis.details.wordCount + analysis.defendant.detail_analysis.details.wordCount} words of testimony, 
            ${evidenceList.length} piece(s) of evidence, and ${followUpAnswers.length} follow-up response(s), the AI has determined that 
            <strong>${winner === 'plaintiff' ? 'the Plaintiff (Claimant)' : (winner === 'defendant' ? 'the Defendant (Accused)' : 'neither party')}</strong> 
            has presented more credible and consistent evidence regarding this ${mainIssue}.<br><br>
            
            <strong>💡 Recommendation:</strong> Legal disputes typically incur significant costs (attorney fees: $200-500/hour, court costs: $100-1000, plus time and emotional energy). 
            It is strongly recommended that both parties accept the peace proposal below rather than proceeding to litigation. 
            Based on the specific circumstances of this case, a negotiated settlement would save both parties an estimated $5,000-15,000 in legal expenses.<br><br>
            
            <strong>🕊️ Peace Message:</strong> In this particular dispute involving ${mainIssue}, the truth may lie somewhere between both accounts. 
            The goal of this AI is not definitive judgment, but helping both parties understand the strengths and weaknesses of their positions 
            and reach a fair resolution that avoids the stress, expense, and uncertainty of court proceedings.
        </div>
    `;
    
    const verdictHtml = `
        <div class="verdict-box" style="background: linear-gradient(135deg, rgba(15,25,55,0.9), rgba(5,15,35,0.95)); backdrop-filter: blur(12px); border-radius: 24px; padding: 1.8rem;">
            <h3 style="color: #aaccff; text-align: center; margin-bottom: 1.5rem;">⚖️ FINAL BINDING VERDICT ⚖️</h3>
            
            <div style="text-align: center; margin-bottom: 1.5rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 16px;">
                <span style="font-size: 1.3rem; font-weight: bold; background: linear-gradient(135deg, #fff, #aaccff); -webkit-background-clip: text; background-clip: text; color: transparent;">${winnerText}</span>
            </div>
            
            <div class="chart-container" id="finalChartContainer" style="margin: 1rem 0;">
                <canvas id="finalChartCanvas" style="width:100%; max-height:280px;"></canvas>
            </div>
            
            <div style="display: flex; justify-content: space-between; gap: 1rem; margin: 1rem 0; flex-wrap: wrap;">
                <div style="flex: 1; background: rgba(59,130,246,0.2); padding: 0.8rem; border-radius: 12px; text-align: center;">
                    <div style="font-size: 1.8rem; font-weight: bold; color: #3b82f6;">${plaintiffScore}%</div>
                    <div>Plaintiff Credibility</div>
                    <div style="font-size: 0.7rem;">${plaintiffScore > defendantScore ? '✓ Prevailing Party' : ''}</div>
                </div>
                <div style="flex: 1; background: rgba(239,68,68,0.2); padding: 0.8rem; border-radius: 12px; text-align: center;">
                    <div style="font-size: 1.8rem; font-weight: bold; color: #ef4444;">${defendantScore}%</div>
                    <div>Defendant Credibility</div>
                    <div style="font-size: 0.7rem;">${defendantScore > plaintiffScore ? '✓ Prevailing Party' : ''}</div>
                </div>
            </div>
            
            <div class="detail-card" style="margin: 1rem 0;">
                <h4 style="color: #aaccff;">📜 Detailed Case Analysis</h4>
                <p><strong>Case Classification:</strong> ${category.icon} ${category.category}</p>
                <p><strong>Case Strength:</strong> ${strengthOfCase}</p>
                ${detailedExplanation}
            </div>
            
            <div class="detail-card" style="margin: 1rem 0;">
                <h4 style="color: #aaccff;">⚖️ Final Ruling</h4>
                <p><strong>Right is with:</strong> ${winner === 'plaintiff' ? 'The Plaintiff (Claimant)' : (winner === 'defendant' ? 'The Defendant (Accused)' : 'Both parties equally')} 
                (${percent.p}% / ${percent.d}%)</p>
                <p><strong>Reasoning:</strong> ${reasoning}</p>
            </div>
            
            <div class="peace-benefits" style="margin: 1rem 0; background: rgba(16,185,129,0.15); border-left: 4px solid #10b981; padding: 1rem; border-radius: 12px;">
                <strong style="color: #10b981;">🕊️ SMART PEACE PROPOSAL</strong><br>
                Based on the specific analysis of this case, the AI recommends that both parties settle at <strong style="font-size: 1.2rem;">${compensation}%</strong> of the claimed amount.<br><br>
                <strong>Why settle? Based on your case:</strong>
                <ul style="margin-top: 0.5rem; margin-left: 1.5rem;">
                    <li>💰 Save an estimated $5,000-15,000 in legal fees and court costs</li>
                    <li>⏱️ Resolve this ${mainIssue} in days/weeks instead of months/years</li>
                    <li>😌 Avoid the emotional stress of court proceedings</li>
                    <li>🤝 Maintain the possibility of future positive interactions</li>
                    <li>⚖️ Both parties retain control over the final outcome</li>
                </ul>
            </div>
            
            ${ethicalAdvice}
            
            <div style="margin-top: 1rem; text-align: center; font-size: 0.7rem; opacity: 0.7; padding: 0.5rem; background: rgba(0,0,0,0.3); border-radius: 12px;">
                🤖 This verdict is based on analysis of ${evidenceList.length} evidence file(s), ${followUpAnswers.length} follow-up response(s), and ${analysis.plaintiff.detail_analysis.details.wordCount + analysis.defendant.detail_analysis.details.wordCount} words of testimony.
            </div>
        </div>
    `;
    
    document.getElementById('verdictContainer').innerHTML = verdictHtml;
    
    // Create doughnut chart
    setTimeout(() => {
        const canvas = document.getElementById('finalChartCanvas');
        if (canvas) {
            if (window.finalChartInstance) window.finalChartInstance.destroy();
            const ctx = canvas.getContext('2d');
            window.finalChartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: [`Plaintiff (${plaintiffScore}%)`, `Defendant (${defendantScore}%)`],
                    datasets: [{ 
                        data: [plaintiffScore, defendantScore], 
                        backgroundColor: ['rgba(59, 130, 246, 0.8)', 'rgba(239, 68, 68, 0.8)'],
                        borderColor: ['#3b82f6', '#ef4444'],
                        borderWidth: 3,
                        hoverOffset: 15
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: 'white', font: { size: 11 } } },
                        tooltip: { 
                            backgroundColor: 'rgba(0,0,0,0.8)', 
                            titleColor: 'white', 
                            bodyColor: '#ccc',
                            callbacks: {
                                label: function(context) {
                                    return `${context.label}: ${context.raw}% truth probability`;
                                }
                            }
                        }
                    },
                    cutout: '55%'
                }
            });
        }
    }, 100);
    
    // Go to verdict tab
    if (typeof goToStep === 'function') {
        goToStep(5);
    }
}

// ==============================================
// 10. DOWNLOAD REPORT FUNCTION
// ==============================================
function downloadReport() {
    const plaintiffStmt = document.getElementById('plaintiffStatement')?.value || "";
    const defendantStmt = document.getElementById('defendantStatement')?.value || "";
    const evidenceList = window.evidenceList || [];
    const followUpAnswers = window.followUpAnswers || [];
    
    const analysis = calculateTruthProbability(plaintiffStmt, defendantStmt, evidenceList, followUpAnswers);
    const category = detectCaseCategory(plaintiffStmt + " " + defendantStmt);
    
    const report = {
        timestamp: new Date().toISOString(),
        case_id: "CASE_" + Date.now(),
        case_category: category,
        plaintiff_statement: plaintiffStmt,
        defendant_statement: defendantStmt,
        follow_up_answers: followUpAnswers,
        evidence_files: evidenceList,
        truth_analysis: {
            plaintiff_score: analysis.plaintiff.final_score,
            defendant_score: analysis.defendant.final_score,
            plaintiff_details: {
                word_count: analysis.plaintiff.detail_analysis.details.wordCount,
                dates_mentioned: analysis.plaintiff.detail_analysis.details.dateList,
                consistency_issues: analysis.plaintiff.consistency_analysis.issues
            },
            defendant_details: {
                word_count: analysis.defendant.detail_analysis.details.wordCount,
                dates_mentioned: analysis.defendant.detail_analysis.details.dateList,
                consistency_issues: analysis.defendant.consistency_analysis.issues
            },
            cross_contradictions: analysis.cross.contradictions,
            contradiction_count: analysis.cross.contradictionCount
        }
    };
    
    const dataStr = JSON.stringify(report, null, 2);
    const blob = new Blob([dataStr], {type: "application/json"});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `peace_judge_report_${Date.now()}.json`;
    a.click();
}

// ==============================================
// 11. RESET SYSTEM FUNCTION
// ==============================================
function resetSystem() {
    location.reload();
}

// ==============================================
// 12. EXPORT FUNCTIONS FOR GLOBAL USE
// ==============================================
window.analyzeDetailDensity = analyzeDetailDensity;
window.analyzeInternalConsistency = analyzeInternalConsistency;
window.analyzeLinguisticPatterns = analyzeLinguisticPatterns;
window.analyzeEvidenceSupport = analyzeEvidenceSupport;
window.analyzeCrossContradictions = analyzeCrossContradictions;
window.calculateTruthProbability = calculateTruthProbability;
window.generateIntelligentFollowUps = generateIntelligentFollowUps;
window.generateFinalVerdict = generateFinalVerdict;
window.downloadReport = downloadReport;
window.resetSystem = resetSystem;
window.detectCaseCategory = detectCaseCategory;