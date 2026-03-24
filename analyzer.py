import re
import math
from collections import Counter

def calculate_burstiness(sentences):
    """
    Burstiness in NLP often refers to the variation in sentence lengths.
    Human text typically has higher variance (some short, some very long).
    AI text is often uniform.
    """
    lengths = [len(s.split()) for s in sentences if len(s.split()) > 0]
    if not lengths:
        return 0, 0
    
    mean_len = sum(lengths) / len(lengths)
    variance = sum((l - mean_len) ** 2 for l in lengths) / len(lengths)
    std_dev = math.sqrt(variance)
    
    return std_dev / mean_len if mean_len > 0 else 0, lengths

def analyze_text(text):
    """
    Simulates AI text detection by analyzing statistical properties:
    - Burstiness (variance of sentence lengths)
    - Structural uniformity
    - Repetition / vocabulary richness
    """
    if not text or len(text.strip()) < 10:
        return {
            "ai_probability": 0,
            "label": "Too short",
            "confidence": 0,
            "sentences": [],
            "suggestions": ["Please provide a longer text for accurate analysis."]
        }
        
    sentences = re.split(r'(?<=[.!?]) +', text.strip())
    burstiness, lengths = calculate_burstiness(sentences)
    
    words = re.findall(r'\b\w+\b', text.lower())
    total_words = len(words)
    unique_words = len(set(words))
    vocab_richness = unique_words / total_words if total_words > 0 else 0
    
    ai_prob = 0.5
    
    if burstiness < 0.2:
        ai_prob += 0.3
    elif burstiness > 0.4:
        ai_prob -= 0.2
        
    if vocab_richness < 0.4:
         ai_prob += 0.2
    elif vocab_richness > 0.6:
         ai_prob -= 0.2
         
    ai_prob = max(0.01, min(0.99, ai_prob))
    
    label = "Likely AI-generated" if ai_prob > 0.6 else ("Likely Human-written" if ai_prob < 0.4 else "Mixed or Uncertain")
    confidence = abs(ai_prob - 0.5) * 2 * 100
    
    highlighted_sentences = []
    for s in sentences:
        s_len = len(s.split())
        is_suspicious = False
        reason = ""
        if 10 < s_len < 20 and burstiness < 0.25:
            is_suspicious = True
            reason = "Uniform sentence structure"
        elif s_len > 30:
             is_suspicious = True
             reason = "Overly complex sentence"
        
        highlighted_sentences.append({
            "text": s,
            "is_suspicious": is_suspicious,
            "reason": reason if is_suspicious else ""
        })
        
    suggestions = []
    if ai_prob > 0.6:
        suggestions.append("Vary your sentence lengths: try combining short sentences or breaking up very long ones.")
        suggestions.append("Use more diverse vocabulary and personal anecdotes to sound more authentic.")
    else:
        suggestions.append("Good variation in sentence structure detected!")
        suggestions.append("Ensure your arguments logically flow, as human text can sometimes branch off-topic.")
        
    return {
        "ai_probability": round(ai_prob * 100, 1),
        "label": label,
        "confidence": round(confidence, 1),
        "sentences": highlighted_sentences,
        "suggestions": suggestions,
        "metrics": {
            "burstiness": round(burstiness, 2),
            "vocab_richness": round(vocab_richness, 2)
        }
    }
