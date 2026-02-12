from huggingface_hub import InferenceClient
import os

from dotenv import load_dotenv
load_dotenv()

HF_TOKEN = os.getenv("HF_API_KEY")

client = InferenceClient(
    token=HF_TOKEN
)

response = client.chat_completion(
    model="mistralai/Mistral-7B-Instruct-v0.2",
    messages=[
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Hello, test message"}
    ],
    max_tokens=100
)

print(response.choices[0].message["content"])