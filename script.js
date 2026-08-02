// script.js - Karobar dashboard logic (logs stored server-side via /api/logs)

const LOGS_API = '/api/logs';

let allLogs = [];
let currentTab = 'all';

document.addEventListener('DOMContentLoaded', init);

async function apiGetLogs() {
    const res = await fetch(LOGS_API, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('लग लोड गर्न सकिएन।');
    return res.json();
}

async function apiCreateLog(payload) {
    const res = await fetch(LOGS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'रेकर्ड सुरक्षित गर्न सकिएन।');
    return data;
}

async function apiDeleteLog(id) {
    const res = await fetch(`${LOGS_API}/${id}`, { method: 'DELETE', credentials: 'same-origin' });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'मेटाउन सकिएन।');
    }
}

async function init() {
    document.getElementById('chickenDate').valueAsDate = new Date();
    document.getElementById('feedDate').valueAsDate = new Date();

    try {
        allLogs = await apiGetLogs();
    } catch (err) {
        console.error(err);
        allLogs = [];
    }

    updateLogs();
    updateStats();

    // Chicken Form Handler
    document.getElementById('chickenForm').addEventListener('submit', async function (e) {
        e.preventDefault();
        const quantity = parseFloat(document.getElementById('chickenKilo').value);
        const price = parseFloat(document.getElementById('chickenPrice').value);

        try {
            const saved = await apiCreateLog({
                type: 'chicken',
                date: document.getElementById('chickenDate').value,
                quantity,
                price,
                notes: document.getElementById('chickenNotes').value
            });
            allLogs.push(saved);
            this.reset();
            document.getElementById('chickenDate').valueAsDate = new Date();
            updateLogs();
            updateStats();
            alert('🐔 कुखुराको बिक्री सफलतापूर्वक रेकर्ड भयो!');
        } catch (err) {
            alert(err.message);
        }
    });

    // Feed Form Handler
    document.getElementById('feedForm').addEventListener('submit', async function (e) {
        e.preventDefault();
        const quantity = parseFloat(document.getElementById('feedKilo').value);
        const price = parseFloat(document.getElementById('feedPrice').value);

        try {
            const saved = await apiCreateLog({
                type: 'feed',
                date: document.getElementById('feedDate').value,
                quantity,
                price,
                notes: document.getElementById('feedNotes').value
            });
            allLogs.push(saved);
            this.reset();
            document.getElementById('feedDate').valueAsDate = new Date();
            updateLogs();
            updateStats();
            alert('🌾 दानाको बिक्री सफलतापूर्वक रेकर्ड भयो!');
        } catch (err) {
            alert(err.message);
        }
    });

    // Nav tab switching (Masu / Dana / Logs sections)
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);

            document.querySelectorAll('.nav-link').forEach(nav => nav.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(section => section.classList.remove('active'));

            this.classList.add('active');

            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.add('active');
            }
        });
    });
}

function showTab(tab, evt) {
    currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    const btn = evt ? evt.target : document.querySelector(`.tab-btn[data-tab="${tab}"]`);
    if (btn) btn.classList.add('active');
    updateLogs();
}

function updateLogs() {
    const logsContainer = document.getElementById('logsContainer');
    let filteredLogs = allLogs;

    if (currentTab === 'chicken') {
        filteredLogs = allLogs.filter(log => log.type === 'chicken');
    } else if (currentTab === 'feed') {
        filteredLogs = allLogs.filter(log => log.type === 'feed');
    }

    if (filteredLogs.length === 0) {
        logsContainer.innerHTML = '<div class="empty-message">कुनै रेकर्ड फेला परेन।</div>';
        return;
    }

    filteredLogs = [...filteredLogs].sort((a, b) => new Date(b.date) - new Date(a.date));

    let html = `
        <table class="logs-table">
            <thead>
                <tr>
                    <th>प्रकार</th>
                    <th>मिति</th>
                    <th>परिमाण (के.जी.)</th>
                    <th>मूल्य/के.जी.</th>
                    <th>जम्मा</th>
                    <th>टिप्पणी</th>
                    <th>कार्य</th>
                </tr>
            </thead>
            <tbody>
    `;

    filteredLogs.forEach(log => {
        const icon = log.type === 'chicken' ? '🐔' : '🌾';
        const type = log.type === 'chicken' ? 'मासु' : 'दाना';
        html += `
            <tr>
                <td>${icon} ${type}</td>
                <td>${log.date}</td>
                <td>${log.quantity.toFixed(2)}</td>
                <td>रु. ${log.price.toFixed(2)}</td>
                <td><strong>रु. ${log.total.toFixed(2)}</strong></td>
                <td>${log.notes || '-'}</td>
                <td><button class="delete-btn" onclick="deleteLog(${log.id})">मेटाउनुहोस्</button></td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    logsContainer.innerHTML = html;
}

async function deleteLog(id) {
    if (confirm('के तपाईं यो रेकर्ड मेटाउन निश्चित हुनुहुन्छ?')) {
        try {
            await apiDeleteLog(id);
            allLogs = allLogs.filter(log => log.id !== id);
            updateLogs();
            updateStats();
        } catch (err) {
            alert(err.message);
        }
    }
}

function updateStats() {
    let totalChicken = 0;
    let totalFeed = 0;
    let totalBalance = 0;

    allLogs.forEach(log => {
        if (log.type === 'chicken') {
            totalChicken += log.quantity;
        } else {
            totalFeed += log.quantity;
        }
        totalBalance += log.total;
    });

    document.getElementById('totalChicken').textContent = totalChicken.toFixed(2) + ' kg';
    document.getElementById('totalFeed').textContent = totalFeed.toFixed(2) + ' kg';
    document.getElementById('totalBalance').textContent = 'रु. ' + totalBalance.toFixed(2);
}
