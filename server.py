import http.server
import json
import smtplib
import os
from email.message import EmailMessage
import uuid

DEMO_HOSPITAL_NAME = "Demo Emergency Hospital"
DEMO_HOSPITAL_PHONE = "+91 9999999999"
DEMO_HOSPITAL_EMAIL = "demohospital@gmail.com"

demo_pending_requests = []

def generate_demo_id():
    return str(uuid.uuid4())

demo_requests = []

def generate_demo_id():
    return str(uuid.uuid4())
server = smtplib.SMTP("smtp.gmail.com", 587)
server.starttls()
server.login("your_email@gmail.com", "your_app_password")
# Load environment variables manually
def load_env():
    try:
        with open('.env') as f:
            for line in f:
                if line.strip() and not line.startswith('#'):
                    key, value = line.strip().split('=', 1)
                    os.environ[key] = value
    except FileNotFoundError:
        print("Warning: .env file not found.")

load_env()

EMAIL_USER = os.getenv('EMAIL_USER')
EMAIL_PASS = os.getenv('EMAIL_PASS')

class SOSNotifyHandler(http.server.BaseHTTPRequestHandler):
    def _set_headers(self, status=200, content_type='application/json'):
        self.send_response(status)
        self.send_header('Content-type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers()

    def do_GET(self):
        if self.path == '/':
            self._set_headers(200, 'text/plain')
            self.wfile.write(b"SOS Notification Backend Running Successfully")
        elif self.path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Not Found"}).encode())

    def do_POST(self):
        if self.path == '/api/sos-notify':
            try:
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))

                patient_name = data.get('patientName')
                patient_email = data.get('patientEmail')
                hospital_name = data.get('hospitalName')
                hospital_phone = data.get('hospitalPhone')
                symptoms = data.get('symptoms')

                if not patient_email:
                    raise ValueError("Patient email is required")

                self.send_sos_email(patient_name, patient_email, hospital_name, hospital_phone, symptoms)

                self._set_headers(200)
                self.wfile.write(json.dumps({"success": True, "message": "Email sent successfully"}).encode())

            except Exception as e:
                print(f"Error: {e}")
                self._set_headers(500)
                self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode())
        else:
            self._set_headers(404)

    def send_sos_email(self, patient_name, patient_email, hospital_name, hospital_phone, symptoms):
        msg = EmailMessage()
        msg['Subject'] = f"EMERGENCY RECEIVED: {hospital_name} is responding"
        msg['From'] = EMAIL_USER
        msg['To'] = patient_email

        body = f"""Hello {patient_name},

Your emergency request has been received. The medical team is on the way.

Hospital: {hospital_name}
Hospital Contact: {hospital_phone}

Symptoms Reported: {symptoms}

Estimated Status: Dispatching ambulance immediately.

Please stay calm and keep your phone available.
"""
        msg.set_content(body)

        with smtplib.SMTP('smtp.gmail.com', 587) as server:
            server.starttls()
            server.login(EMAIL_USER, EMAIL_PASS)
            server.send_message(msg)
        
        print(f"SOS Notification sent to {patient_email}")

def run(server_class=http.server.HTTPServer, handler_class=SOSNotifyHandler, port=5000):
    server_address = ('', port)
    httpd = server_class(server_address, handler_class)
    print(f"Starting SOS Notification Backend on port {port}...")
    httpd.serve_forever()

if __name__ == '__main__':
    run()
