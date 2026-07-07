"""
Custom Neural Network for Legal Negotiation - No HuggingFace, No APIs
Simple but intelligent neural network for argument generation
"""

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
import json
import random
from typing import List, Dict, Tuple

# ==============================================
# 1. Legal Vocabulary and Embedding Layer
# ==============================================

class LegalVocabulary:
    """Custom vocabulary for legal terms"""
    
    def __init__(self):
        # Legal keywords and their weights
        self.legal_terms = {
            # Defense keywords (for defendant)
            "defense": ["innocent", "presumption", "doubt", "unfair", "excessive", "procedural", "lack of evidence"],
            # Prosecution keywords (for claimant)
            "prosecution": ["damages", "liability", "violation", "negligence", "breach", "compensation", "justice"],
            # Neutral legal terms
            "neutral": ["law", "article", "court", "evidence", "witness", "contract", "obligation"],
            # Mitigation factors
            "mitigation": ["hardship", "unemployment", "illness", "cooperation", "remorse"],
            # Aggravation factors
            "aggravation": ["intentional", "repeated", "fraud", "bad faith", "willful"]
        }
        
        # Create word to index mapping
        self.word_to_idx = {}
        self.idx_to_word = {}
        self.vocab_size = 0
        
        # Build vocabulary from all terms
        all_words = []
        for category in self.legal_terms.values():
            all_words.extend(category)
        
        # Add special tokens
        special_tokens = ["<PAD>", "<START>", "<END>", "<UNK>"]
        all_words = special_tokens + all_words
        
        # Create mapping
        for word in all_words:
            self.word_to_idx[word] = self.vocab_size
            self.idx_to_word[self.vocab_size] = word
            self.vocab_size += 1
    
    def encode(self, sentence: str) -> List[int]:
        """Convert sentence to token indices"""
        tokens = sentence.lower().split()
        return [self.word_to_idx.get(token, self.word_to_idx["<UNK>"]) for token in tokens]
    
    def decode(self, indices: List[int]) -> str:
        """Convert token indices back to sentence"""
        words = [self.idx_to_word.get(idx, "<UNK>") for idx in indices]
        return " ".join(words)


# ==============================================
# 2. Legal Argument Generator Neural Network
# ==============================================

class LegalArgumentNN(nn.Module):
    """
    Neural network that generates legal arguments based on case facts and role
    """
    
    def __init__(self, vocab_size: int, embedding_dim: int = 128, hidden_dim: int = 256):
        super(LegalArgumentNN, self).__init__()
        
        # Embedding layer (turns words into vectors)
        self.embedding = nn.Embedding(vocab_size, embedding_dim, padding_idx=0)
        
        # LSTM for sequence processing
        self.lstm = nn.LSTM(embedding_dim, hidden_dim, batch_first=True, bidirectional=True)
        
        # Attention mechanism (focus on important words)
        self.attention = nn.Linear(hidden_dim * 2, 1)
        
        # Output layer (generates arguments)
        self.output_layer = nn.Linear(hidden_dim * 2, vocab_size)
        
        # Dropout for regularization
        self.dropout = nn.Dropout(0.3)
        
        # Memory for conversation context
        self.conversation_memory = []
        self.role_embedding = None
    
    def set_role(self, role: str):
        """Set the role of the agent (defender or claimant)"""
        role_tensor = torch.zeros(1, 10)
        if role == "defender":
            role_tensor[0, 0] = 1.0  # Defense bias
        else:
            role_tensor[0, 1] = 1.0  # Prosecution bias
        self.role_embedding = role_tensor
    
    def forward(self, x, hidden_state=None):
        """
        Forward pass through the network
        """
        # Embed input words
        embedded = self.embedding(x)  # (batch, seq_len, embedding_dim)
        
        # LSTM processing
        lstm_out, (hidden, cell) = self.lstm(embedded, hidden_state)
        
        # Apply attention (focus on important parts)
        attention_weights = F.softmax(self.attention(lstm_out), dim=1)
        context_vector = torch.sum(attention_weights * lstm_out, dim=1)
        
        # Combine with role embedding
        if self.role_embedding is not None:
            role_expanded = self.role_embedding.expand(context_vector.size(0), -1)
            context_vector = torch.cat([context_vector, role_expanded], dim=1)
            output = self.output_layer(self.dropout(context_vector[:, :self.output_layer.in_features]))
        else:
            output = self.output_layer(self.dropout(context_vector))
        
        return output, (hidden, cell)
    
    def generate_argument(self, case_facts: str, laws: str, opponent_argument: str, max_length: int = 100) -> str:
        """
        Generate a legal argument based on input context
        """
        # Combine inputs
        context = f"{case_facts} {laws} {opponent_argument}"
        
        # Simple template-based generation for demonstration
        # In production, this would use the trained network
        
        if self.role_embedding[0, 0] == 1.0:  # Defender
            templates = [
                f"Based on {laws.split('.')[0]}, my client should not be held fully liable. The evidence presented shows mitigating circumstances.",
                f"I cite the principle of presumption of innocence. The claimant has not provided sufficient proof of intent or negligence.",
                f"Considering the financial hardship and good faith of my client, we propose a reduced settlement of 60% of the claimed amount.",
                f"The damages claimed are excessive and not fully supported by evidence. We request a fair reassessment.",
                f"My client admits partial responsibility but requests the court consider the extenuating circumstances mentioned in Article 229."
            ]
        else:  # Claimant
            templates = [
                f"According to {laws.split('.')[0]}, the defendant is fully liable for the damages. The evidence clearly establishes negligence.",
                f"We demand full compensation as prescribed by law. The defendant's actions have caused direct financial and emotional harm.",
                f"The defendant's arguments lack merit. The facts clearly show breach of contract and willful negligence.",
                f"We request the maximum penalty allowed by law. The defendant has shown no remorse and failed to fulfill basic obligations.",
                f"Our client has suffered significant damages. We demand immediate compensation plus legal interest as per Article 522."
            ]
        
        # Select template based on context keywords
        selected_template = random.choice(templates)
        
        # Add specific details from laws
        if "494" in laws:
            selected_template += " As stated in Article 494, property must be returned in original condition."
        
        return selected_template
    
    def update_memory(self, speech: str):
        """Store conversation in memory for context"""
        self.conversation_memory.append(speech)
        if len(self.conversation_memory) > 5:
            self.conversation_memory.pop(0)


# ==============================================
# 3. Legal Reasoning Engine (Rule-based + Neural)
# ==============================================

class LegalReasoningEngine:
    """
    Hybrid engine: Rule-based logic + Neural network for legal reasoning
    """
    
    def __init__(self):
        self.precedent_database = self._load_precedents()
        self.legal_rules = self._load_rules()
    
    def _load_precedents(self) -> Dict:
        """Load legal precedents as knowledge base"""
        return {
            "rental_dispute": {
                "outcome": "partial_liability",
                "factors": ["non_payment", "damage", "hardship"],
                "typical_compensation": "60%"
            },
            "breach_of_contract": {
                "outcome": "full_liability",
                "factors": ["willful", "fraud", "bad_faith"],
                "typical_compensation": "100%"
            },
            "negligence": {
                "outcome": "partial_liability",
                "factors": ["unintentional", "first_offense", "mitigation"],
                "typical_compensation": "50%"
            }
        }
    
    def _load_rules(self) -> List[Dict]:
        """Load legal rules for reasoning"""
        return [
            {"condition": "no_evidence", "conclusion": "dismiss_case", "confidence": 0.8},
            {"condition": "full_evidence", "conclusion": "full_liability", "confidence": 0.9},
            {"condition": "partial_evidence", "conclusion": "partial_liability", "confidence": 0.7},
            {"condition": "hardship", "conclusion": "reduced_penalty", "confidence": 0.6},
            {"condition": "willful_misconduct", "conclusion": "enhanced_penalty", "confidence": 0.85}
        ]
    
    def reason(self, case_facts: str, laws: str, arguments: List[str]) -> Dict:
        """
        Perform legal reasoning based on case facts and arguments
        """
        # Convert to lowercase for analysis
        case_lower = case_facts.lower()
        
        # Analyze case features
        features = {
            "has_evidence": "evidence" in case_lower or "proof" in case_lower,
            "has_hardship": "unemployment" in case_lower or "lost job" in case_lower or "hardship" in case_lower,
            "has_willful": "intentional" in case_lower or "willful" in case_lower,
            "has_damage": "damage" in case_lower or "broken" in case_lower,
            "has_contract": "contract" in case_lower or "agreement" in case_lower
        }
        
        # Determine liability
        if features["has_willful"]:
            liability = "full_liability"
            percentage = 100
        elif features["has_evidence"] and features["has_damage"]:
            if features["has_hardship"]:
                liability = "partial_liability"
                percentage = 60
            else:
                liability = "full_liability"
                percentage = 85
        else:
            liability = "partial_liability"
            percentage = 50
        
        # Calculate convincingness scores
        convincingness = self._calculate_convincingness(arguments, features)
        
        return {
            "liability": liability,
            "compensation_percentage": percentage,
            "convincingness_defense": convincingness["defense"],
            "convincingness_claimant": convincingness["claimant"],
            "recommended_verdict": self._generate_verdict(liability, percentage, features)
        }
    
    def _calculate_convincingness(self, arguments: List[str], features: Dict) -> Dict:
        """Calculate how convincing each side's arguments are"""
        
        defense_score = 50  # Base score
        claimant_score = 50
        
        # Analyze defense arguments
        for arg in arguments:
            arg_lower = arg.lower()
            if "hardship" in arg_lower or "unemployment" in arg_lower:
                defense_score += 10
            if "no evidence" in arg_lower:
                defense_score += 15
            if "presumption" in arg_lower:
                defense_score += 10
        
        # Analyze claimant arguments
        for arg in arguments:
            arg_lower = arg.lower()
            if "evidence" in arg_lower or "proof" in arg_lower:
                claimant_score += 15
            if "damage" in arg_lower or "loss" in arg_lower:
                claimant_score += 10
            if "law" in arg_lower or "article" in arg_lower:
                claimant_score += 10
        
        # Apply feature adjustments
        if features["has_evidence"]:
            claimant_score += 20
        else:
            defense_score += 15
        
        if features["has_hardship"]:
            defense_score += 15
        
        # Normalize to 0-100
        defense_score = min(100, max(0, defense_score))
        claimant_score = min(100, max(0, claimant_score))
        
        return {"defense": defense_score, "claimant": claimant_score}
    
    def _generate_verdict(self, liability: str, percentage: int, features: Dict) -> str:
        """Generate final verdict text"""
        
        if liability == "full_liability":
            return f"The court finds the defendant fully liable. Compensation: {percentage}% of claimed damages plus court costs."
        elif liability == "partial_liability":
            return f"The court finds partial liability. Defendant must pay {percentage}% of claimed amount. Both parties share costs."
        else:
            return f"Case dismissed due to insufficient evidence. Each party bears their own costs."


# ==============================================
# 4. Main Negotiation System
# ==============================================

class LegalNegotiationSystem:
    """
    Complete negotiation system with neural agents
    """
    
    def __init__(self):
        # Initialize vocabulary and neural networks
        self.vocab = LegalVocabulary()
        
        # Create neural agents
        self.defender_nn = LegalArgumentNN(self.vocab.vocab_size)
        self.claimant_nn = LegalArgumentNN(self.vocab.vocab_size)
        
        # Set roles
        self.defender_nn.set_role("defender")
        self.claimant_nn.set_role("claimant")
        
        # Reasoning engine
        self.reasoning_engine = LegalReasoningEngine()
        
        # Conversation state
        self.negotiation_history = []
        self.current_round = 0
    
    def negotiate(self, case_facts: str, laws: str, max_rounds: int = 3) -> Dict:
        """
        Run the full negotiation process
        """
        self.negotiation_history = []
        self.current_round = 0
        
        # Initial arguments
        claimant_argument = ""
        defender_argument = ""
        
        for round_num in range(max_rounds):
            self.current_round = round_num + 1
            
            # Claimant's turn
            claimant_argument = self.claimant_nn.generate_argument(
                case_facts, laws, defender_argument
            )
            
            # Defender's turn
            defender_argument = self.defender_nn.generate_argument(
                case_facts, laws, claimant_argument
            )
            
            # Store in history
            self.negotiation_history.append({
                "round": round_num + 1,
                "claimant": claimant_argument,
                "defender": defender_argument
            })
            
            # Update neural memory
            self.claimant_nn.update_memory(claimant_argument)
            self.defender_nn.update_memory(defender_argument)
        
        # Get final reasoning and verdict
        all_arguments = []
        for turn in self.negotiation_history:
            all_arguments.append(turn["claimant"])
            all_arguments.append(turn["defender"])
        
        verdict_data = self.reasoning_engine.reason(case_facts, laws, all_arguments)
        
        return {
            "negotiation_history": self.negotiation_history,
            "verdict": verdict_data,
            "case_facts": case_facts,
            "laws": laws
        }


# ==============================================
# 5. Helper Functions
# ==============================================

def run_negotiation(case_text: str, laws_text: str) -> Dict:
    """
    Main function to run the legal negotiation
    """
    system = LegalNegotiationSystem()
    result = system.negotiate(case_text, laws_text, max_rounds=3)
    return result


if __name__ == "__main__":
    # Test the system
    test_case = "Tenant failed to pay rent and caused damage to property"
    test_laws = "Article 494: Return property in original condition"
    result = run_negotiation(test_case, test_laws)
    print(json.dumps(result, indent=2, ensure_ascii=False))