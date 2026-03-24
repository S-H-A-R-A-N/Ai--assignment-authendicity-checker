import sqlite3
from datetime import datetime
import json
import os

DB_PATH = 'history.db'

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text_snippet TEXT,
            ai_probability REAL,
            label TEXT,
            confidence REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            details TEXT
        )
    ''')
    conn.commit()
    conn.close()

def save_result(text, ai_prob, label, confidence, details):
    snippet = text[:200] + '...' if len(text) > 200 else text
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO history (text_snippet, ai_probability, label, confidence, timestamp, details)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (snippet, ai_prob, label, confidence, datetime.now().isoformat(), json.dumps(details)))
    conn.commit()
    conn.close()

def get_history():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('SELECT id, text_snippet, ai_probability, label, confidence, timestamp FROM history ORDER BY timestamp DESC')
    rows = cursor.fetchall()
    conn.close()
    
    history = []
    for row in rows:
        history.append({
            'id': row[0],
            'text_snippet': row[1],
            'ai_probability': row[2],
            'label': row[3],
            'confidence': row[4],
            'timestamp': row[5]
        })
    return history
