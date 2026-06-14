import os
import json
import base64
import requests
from PIL import Image
import io

# INSTRUCTIONS:
# 1. Install dependencies: pip install requests Pillow
# 2. Place your images in folders named after the bacteria (e.g., 'E_coli', 'S_aureus')
# 3. Run this script to generate 'tuning_data.jsonl' for Google AI Studio

DATASET_PATH = "./bacteria_dataset"
OUTPUT_FILE = "tuning_data.jsonl"

def prepare_data():
    dataset = []
    
    # Iterate through folders (labels)
    for label in os.listdir(DATASET_PATH):
        label_path = os.path.join(DATASET_PATH, label)
        if not os.path.isdir(label_path):
            continue
            
        print(f"Processing {label}...")
        
        for img_name in os.listdir(label_path):
            img_path = os.path.join(label_path, img_name)
            try:
                with Image.open(img_path) as img:
                    # Resize for efficiency if needed
                    img.thumbnail((1024, 1024))
                    buffered = io.BytesIO()
                    img.save(buffered, format="JPEG")
                    img_str = base64.b64encode(buffered.getvalue()).decode()
                    
                # Format for Gemini Fine-tuning
                example = {
                    "contents": [
                        {
                            "role": "user",
                            "parts": [
                                {"text": "Analyze this microscopic image for bacterial identification."},
                                {
                                    "inline_data": {
                                        "mime_type": "image/jpeg",
                                        "data": img_str
                                    }
                                }
                            ]
                        },
                        {
                            "role": "model",
                            "parts": [
                                {
                                    "text": json.dumps({
                                        "status": "valid",
                                        "bacteria_type": label.replace("_", " "),
                                        "confidence": 1.0,
                                        "gram_type": "Gram Negative" if "coli" in label.lower() else "Gram Positive",
                                        "shape": "Rod" if "coli" in label.lower() else "Cocci",
                                        "tag": "Pathogenic",
                                        "description": f"Confirmed sample of {label.replace('_', ' ')} from laboratory dataset.",
                                        "colony_estimate": 10,
                                        "risk_level": "Medium"
                                    })
                                }
                            ]
                        }
                    ]
                }
                dataset.append(example)
            except Exception as e:
                print(f"Error processing {img_path}: {e}")

    # Save as JSONL
    with open(OUTPUT_FILE, 'w') as f:
        for entry in dataset:
            f.write(json.dumps(entry) + '\n')
            
    print(f"Successfully generated {OUTPUT_FILE} with {len(dataset)} examples.")

if __name__ == "__main__":
    if not os.path.exists(DATASET_PATH):
        print(f"Error: {DATASET_PATH} not found. Please download your Drive dataset to this folder.")
    else:
        prepare_data()
