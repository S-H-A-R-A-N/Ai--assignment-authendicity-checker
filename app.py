import os
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from werkzeug.utils import secure_filename
import PyPDF2
import docx
import database
import analyzer

app = Flask(__name__)
CORS(app)

# Ensure db is initialized
if not os.path.exists('history.db'):
    database.init_db()

@app.route('/')
def index():
    return render_template('index.html')

def extract_text_from_file(file):
    filename = secure_filename(file.filename)
    ext = os.path.splitext(filename)[1].lower()
    
    if ext == '.txt':
        return file.read().decode('utf-8')
    elif ext == '.pdf':
        pdf_reader = PyPDF2.PdfReader(file)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text
    elif ext == '.docx':
        doc = docx.Document(file)
        text = "\n".join([para.text for para in doc.paragraphs])
        return text
    return None

@app.route('/api/analyze', methods=['POST'])
def analyze():
    text = ""
    if 'file' in request.files:
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400
        try:
            text = extract_text_from_file(file)
        except Exception as e:
            return jsonify({'error': f'Failed to parse file: {str(e)}'}), 400
    else:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        text = data['text']
        
    if not text:
         return jsonify({'error': 'Empty text provided'}), 400
         
    # Analyze text
    result = analyzer.analyze_text(text)
    
    # Save to history
    database.save_result(
        text=text,
        ai_prob=result['ai_probability'],
        label=result['label'],
        confidence=result['confidence'],
        details=result
    )
    
    return jsonify(result)

@app.route('/api/history', methods=['GET'])
def history():
    hist = database.get_history()
    return jsonify(hist)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
