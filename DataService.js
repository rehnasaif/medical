import { hospitals as initialHospitals } from './mockData.js';

class DataService {
    constructor() {
        this.initializeData();
    }

    initializeData() {
        if (!localStorage.getItem('hospitals_v2_kuttichal')) {
            localStorage.setItem('hospitals', JSON.stringify(initialHospitals));
            localStorage.setItem('hospitals_v2_kuttichal', 'true');
        }
        if (!localStorage.getItem('users')) {
            localStorage.setItem('users', JSON.stringify([]));
        }
        if (!localStorage.getItem('requests')) {
            localStorage.setItem('requests', JSON.stringify([]));
        }
        if (!localStorage.getItem('inbox')) {
            localStorage.setItem('inbox', JSON.stringify({}));
        }
        if (!localStorage.getItem('documents')) {
            localStorage.setItem('documents', JSON.stringify({}));
        }
        if (!localStorage.getItem('medications')) {
            localStorage.setItem('medications', JSON.stringify({}));
        }
        if (!localStorage.getItem('ui_settings')) {
            localStorage.setItem('ui_settings', JSON.stringify({ darkMode: false }));
        }

        const users = JSON.parse(localStorage.getItem('users') || '[]');

        // Seed Super Admin
        if (!users.find(u => u.email === 'admin@emergency.com')) {
            users.push({
                id: 'super_admin_1',
                username: 'System Administrator',
                email: 'admin@emergency.com',
                password: 'admin123',
                role: 'admin'
            });
            localStorage.setItem('users', JSON.stringify(users));
        }

        // Seed Hospital Admin for testing
        if (!users.find(u => u.email === 'admin@kuttichal.com')) {
            users.push({
                id: 'hosp_admin_1',
                username: 'Kuttichal Admin',
                email: 'admin@kuttichal.com',
                password: 'password123',
                role: 'hospital',
                hospitalId: 1
            });
            localStorage.setItem('users', JSON.stringify(users));
        }
    }

    // --- Hospital Methods ---
    getHospitals() {
        return JSON.parse(localStorage.getItem('hospitals'));
    }

    addHospital(hospitalData) {
        const hospitals = this.getHospitals();
        const newHospital = {
            ...hospitalData,
            id: Date.now(),
            status: 'Available'
        };
        hospitals.push(newHospital);
        localStorage.setItem('hospitals', JSON.stringify(hospitals));
        return newHospital;
    }

    deleteHospital(hospitalId) {
        let hospitals = this.getHospitals();
        hospitals = hospitals.filter(h => h.id !== parseInt(hospitalId));
        localStorage.setItem('hospitals', JSON.stringify(hospitals));
        return true;
    }

    updateHospital(hospitalId, data) {
        const hospitals = this.getHospitals();
        const index = hospitals.findIndex(h => h.id === parseInt(hospitalId));
        if (index !== -1) {
            hospitals[index] = { ...hospitals[index], ...data };
            localStorage.setItem('hospitals', JSON.stringify(hospitals));
            return true;
        }
        return false;
    }

    // --- SOS Methods ---
    async triggerSOS(lat, lng, patientData) {
        const hospitals = this.getHospitals();
        let nearestHospital = null;
        let minDistance = Infinity;

        // 1. Strict Nearest Hospital Detection
        hospitals.forEach(h => {
            const dist = this.calculateDistance(lat, lng, h.lat, h.lng);
            if (dist < minDistance) {
                minDistance = dist;
                nearestHospital = h;
            }
        });

        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        const newRequest = {
            id: Date.now(),
            patientId: patientData.id || 'Anonymous',
            patientName: patientData.name,
            patientPhone: patientData.phone,
            patientEmail: patientData.email,
            symptoms: patientData.symptoms,
            hospitalId: nearestHospital ? nearestHospital.id : null,
            hospitalName: nearestHospital ? nearestHospital.name : 'Emergency Services',
            hospitalPhone: nearestHospital ? nearestHospital.phone : '102',
            lat,
            lng,
            distance: minDistance === Infinity ? null : minDistance,
            status: 'pending',
            timestamp: new Date().toISOString()
        };

        requests.push(newRequest);
        localStorage.setItem('requests', JSON.stringify(requests));

        // Simulate real hospital response evolution
        this.simulateResponse(newRequest.id);

        return {
            success: true,
            nearestHospital: nearestHospital ? nearestHospital.name : 'None found',
            hospitalPhone: nearestHospital ? nearestHospital.phone : '102',
            distance: minDistance === Infinity ? null : minDistance,
            withinRange: nearestHospital !== null
        };
    }

    // --- Utility: Haversine Formula ---
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Earth's radius in km
        const dLat = this.deg2rad(lat2 - lat1);
        const dLon = this.deg2rad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    deg2rad(deg) {
        return deg * (Math.PI / 180);
    }

    // --- User Methods ---
    getAllUsers() {
        return JSON.parse(localStorage.getItem('users') || '[]');
    }

    deleteUser(userId) {
        let users = this.getAllUsers();
        users = users.filter(u => u.id !== userId);
        localStorage.setItem('users', JSON.stringify(users));
        return true;
    }
    register(userData) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        if (users.find(u => u.email === userData.email)) {
            return { success: false, message: "User already exists" };
        }

        const medicalHistory = {
            conditions: ["Hypertension", "Type 2 Diabetes"],
            allergies: ["Penicillin", "Peanuts"],
            medications: ["Lisinopril", "Metformin"],
            bloodGroup: "O+",
            profilePic: null
        };

        const userId = Date.now();
        users.push({ ...userData, id: userId, role: 'patient', medicalHistory });
        localStorage.setItem('users', JSON.stringify(users));

        // Initialize empty docs and meds for new user
        const docs = JSON.parse(localStorage.getItem('documents') || '{}');
        const meds = JSON.parse(localStorage.getItem('medications') || '{}');
        docs[userId] = [];
        meds[userId] = [];

        // Add some sample meds for new user profile
        meds[userId] = [
            { id: 1, name: 'Sample Medication', dosage: '500mg', frequency: 'Twice daily', time: 'Morning/Night', duration: '5 days', notes: 'After food' }
        ];

        localStorage.setItem('documents', JSON.stringify(docs));
        localStorage.setItem('medications', JSON.stringify(meds));

        return { success: true };
    }

    login(email, password) {
        const users = JSON.parse(localStorage.getItem('users'));
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            return { success: true, user };
        }
        return { success: false, message: "Invalid credentials" };
    }

    getCurrentUser() {
        return JSON.parse(sessionStorage.getItem('currentUser'));
    }

    logout() {
        sessionStorage.removeItem('currentUser');
    }

    // --- Geolocation Methods ---
    async getUserLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation is not supported by your browser"));
            } else {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        resolve({
                            lat: position.coords.latitude,
                            lng: position.coords.longitude
                        });
                    },
                    (error) => {
                        // Fallback to a default location if access denied (e.g., Kuttichal center)
                        resolve({ lat: 8.5772, lng: 77.0700 });
                    }
                );
            }
        });
    }

    // --- Inbox Methods ---
    getInbox(userId) {
        const inbox = JSON.parse(localStorage.getItem('inbox') || '{}');
        return inbox[userId] || [];
    }

    addMessageToInbox(userId, message) {
        const inbox = JSON.parse(localStorage.getItem('inbox') || '{}');
        if (!inbox[userId]) inbox[userId] = [];
        inbox[userId].unshift(message); // Newest first
        localStorage.setItem('inbox', JSON.stringify(inbox));
    }

    clearInbox(userId) {
        const inbox = JSON.parse(localStorage.getItem('inbox') || '{}');
        inbox[userId] = [];
        localStorage.setItem('inbox', JSON.stringify(inbox));
    }

    // --- Document & Medication Methods ---
    getDocuments(userId) {
        const docs = JSON.parse(localStorage.getItem('documents') || '{}');
        return docs[userId] || [];
    }

    uploadDocument(userId, docData) {
        const docs = JSON.parse(localStorage.getItem('documents') || '{}');
        if (!docs[userId]) docs[userId] = [];
        const newDoc = {
            id: Date.now(),
            name: docData.name,
            type: docData.type,
            size: docData.size,
            date: new Date().toISOString(),
            content: docData.content // Base64 or Blob URL
        };
        docs[userId].push(newDoc);
        localStorage.setItem('documents', JSON.stringify(docs));
        return newDoc;
    }

    deleteDocument(userId, docId) {
        const docs = JSON.parse(localStorage.getItem('documents') || '{}');
        if (docs[userId]) {
            docs[userId] = docs[userId].filter(d => d.id !== docId);
            localStorage.setItem('documents', JSON.stringify(docs));
        }
    }

    getMedications(userId) {
        const meds = JSON.parse(localStorage.getItem('medications') || '{}');
        return meds[userId] || [];
    }

    saveMedication(userId, medData) {
        const meds = JSON.parse(localStorage.getItem('medications') || '{}');
        if (!meds[userId]) meds[userId] = [];

        if (medData.id) {
            const index = meds[userId].findIndex(m => m.id === medData.id);
            if (index !== -1) meds[userId][index] = { ...meds[userId][index], ...medData };
        } else {
            meds[userId].push({ ...medData, id: Date.now() });
        }

        localStorage.setItem('medications', JSON.stringify(meds));
        return true;
    }

    deleteMedication(userId, medId) {
        const meds = JSON.parse(localStorage.getItem('medications') || '{}');
        if (meds[userId]) {
            meds[userId] = meds[userId].filter(m => m.id !== medId);
            localStorage.setItem('medications', JSON.stringify(meds));
        }
    }

    // --- Profile & UI Methods ---
    updateProfilePic(userId, imageData) {
        const users = this.getAllUsers();
        const index = users.findIndex(u => u.id === userId);
        if (index !== -1) {
            if (!users[index].medicalHistory) users[index].medicalHistory = {};
            users[index].medicalHistory.profilePic = imageData;
            localStorage.setItem('users', JSON.stringify(users));

            // Update session if it's the current user
            const current = this.getCurrentUser();
            if (current && current.id === userId) {
                current.medicalHistory.profilePic = imageData;
                sessionStorage.setItem('currentUser', JSON.stringify(current));
            }
            return true;
        }
        return false;
    }

    getUISettings() {
        return JSON.parse(localStorage.getItem('ui_settings') || '{ "darkMode": false }');
    }

    updateUISettings(settings) {
        const current = this.getUISettings();
        localStorage.setItem('ui_settings', JSON.stringify({ ...current, ...settings }));
    }

    // --- Request Status Intelligence ---
    async updateRequestStatus(requestId, newStatus) {
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        const index = requests.findIndex(r => r.id === parseInt(requestId));
        if (index !== -1) {
            requests[index].status = newStatus;
            localStorage.setItem('requests', JSON.stringify(requests));

            const request = requests[index];

            // If accepted/confirmed, send real email notification
            if (newStatus === 'accepted' || newStatus === 'confirmed') {
                if (request.patientEmail) {
                    try {
                        await fetch('http://localhost:5000/api/sos-notify', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                patientName: request.patientName,
                                patientEmail: request.patientEmail,
                                hospitalName: request.hospitalName,
                                hospitalPhone: request.hospitalPhone,
                                symptoms: request.symptoms
                            })
                        });
                        console.log("Real SOS Notification dispatched via Admin action.");
                    } catch (error) {
                        console.error("Failed to send real email confirmation:", error);
                    }
                }

                // Also send internal dispatch confirmation (Inbox)
                this.sendDispatchConfirmation(request);
            }
            return true;
        }
        return false;
    }

    sendDispatchConfirmation(request) {
        const emailBody = `
            Subject: EMERGENCY CONFIRMED: ${request.hospitalName} is on the way
            From: ${request.hospitalName.toLowerCase().replace(/ /g, '')}@gmail.com
            To: ${request.patientEmail}

            Dear ${request.patientName},

            We have accepted your emergency request. 
            A medical team is being prepared for immediate dispatch.

            ETA: ${request.distance ? Math.ceil(request.distance * 2 + 5) : 15} minutes
            Facility Phone: ${request.hospitalPhone || 'Emergency Line'}

            Please remain where you are.
        `;

        this.addMessageToInbox(request.patientId, {
            id: Date.now(),
            sender: request.hospitalName,
            subject: "Emergency Dispatch Confirmed",
            body: emailBody,
            timestamp: new Date().toISOString(),
            isEmergency: true
        });
    }

    simulateResponse(requestId) {
        // Disabled auto-simulation when manual hospital dashboard is introduced
        // or kept for "non-hospital" requests.
    }

    // --- Analytics Methods ---
    getSystemAnalytics() {
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        const hospitals = this.getHospitals();
        const users = this.getAllUsers();

        return {
            totalCases: requests.length,
            activeCases: requests.filter(r => r.status !== 'completed' && r.status !== 'rejected').length,
            completedCases: requests.filter(r => r.status === 'completed').length,
            totalHospitals: hospitals.length,
            totalPatients: users.filter(u => u.role === 'patient').length,
            hospitals: hospitals.map(h => ({
                name: h.name,
                status: h.status,
                cases: requests.filter(r => r.hospitalId === h.id).length
            }))
        };
    }
}

export const dataService = new DataService();
