// Global variables
let reps = [];
let currentEditingRep = null;
let performanceChart = null;
let courseChart = null;

// Notification System
class NotificationSystem {
    constructor() {
        this.container = document.getElementById('notificationContainer');
        this.notifications = new Map();
    }

    show(message, type = 'info', title = '', duration = 5000) {
        const id = Date.now() + Math.random();
        const notification = this.createNotification(id, message, type, title, duration);
        
        this.container.appendChild(notification);
        this.notifications.set(id, notification);
        
        // Trigger animation
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Auto remove after duration
        if (duration > 0) {
            setTimeout(() => {
                this.remove(id);
            }, duration);
        }
        
        return id;
    }

    createNotification(id, message, type, title, duration) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.dataset.id = id;
        
        const icon = this.getIcon(type);
        const progressBar = duration > 0 ? `<div class="notification-progress" style="width: 100%; transition: width ${duration}ms linear;"></div>` : '';
        
        notification.innerHTML = `
            <div class="notification-icon">${icon}</div>
            <div class="notification-content">
                ${title ? `<div class="notification-title">${title}</div>` : ''}
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close" onclick="notificationSystem.remove(${id})">&times;</button>
            ${progressBar}
        `;
        
        // Start progress bar animation
        if (duration > 0) {
            setTimeout(() => {
                const progressBar = notification.querySelector('.notification-progress');
                if (progressBar) {
                    progressBar.style.width = '0%';
                }
            }, 10);
        }
        
        return notification;
    }

    getIcon(type) {
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        return icons[type] || icons.info;
    }

    remove(id) {
        const notification = this.notifications.get(id);
        if (notification) {
            notification.classList.add('hide');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
                this.notifications.delete(id);
            }, 300);
        }
    }

    clear() {
        this.notifications.forEach((notification, id) => {
            this.remove(id);
        });
    }
}

// Initialize notification system
const notificationSystem = new NotificationSystem();

// Enhanced notification functions
function showSuccessNotification(message, title = 'Success') {
    return notificationSystem.show(message, 'success', title, 4000);
}

function showErrorNotification(message, title = 'Error') {
    return notificationSystem.show(message, 'error', title, 6000);
}

function showWarningNotification(message, title = 'Warning') {
    return notificationSystem.show(message, 'warning', title, 5000);
}

function showInfoNotification(message, title = 'Info') {
    return notificationSystem.show(message, 'info', title, 4000);
}


// DOM elements
const repForm = document.getElementById('repForm');
const dailyForm = document.getElementById('dailyForm');
const repsList = document.getElementById('repsList');
const selectedRep = document.getElementById('selectedRep');
const reportRep = document.getElementById('reportRep');
const generateReportBtn = document.getElementById('generateReportBtn');
const exportBtn = document.getElementById('exportBtn');
const reportSection = document.getElementById('reportSection');
const reportSummary = document.getElementById('reportSummary');
const validationMessage = document.getElementById('validationMessage');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('entryDate').value = today;
    document.getElementById('reportDate').value = today;
    
    // Load initial data
    loadReps();
    
    // Set up event listeners
    setupEventListeners();
    
    // Set up auto-calculation for totals
    setupAutoCalculation();
});

// Event Listeners
function setupEventListeners() {
    // Rep form submission
    repForm.addEventListener('submit', handleRepSubmit);
    
    // Daily form submission
    dailyForm.addEventListener('submit', handleDailySubmit);
    
    // Button clicks
    generateReportBtn.addEventListener('click', generateReport);
    exportBtn.addEventListener('click', exportData);
    document.getElementById('clearFormBtn').addEventListener('click', clearDailyForm);
    document.getElementById('updateRepBtn').addEventListener('click', updateRep);
    document.getElementById('cancelUpdateBtn').addEventListener('click', cancelUpdate);
    
    // Report filters
    document.getElementById('reportDate').addEventListener('change', generateReport);
    document.getElementById('reportRep').addEventListener('change', generateReport);
}

// Auto-calculation setup
function setupAutoCalculation() {
    // Course inputs
    const courseInputs = document.querySelectorAll('.course-input');
    courseInputs.forEach(input => {
        input.addEventListener('input', calculateCourseTotal);
    });
    
    // Status inputs
    const statusInputs = document.querySelectorAll('.status-input');
    statusInputs.forEach(input => {
        input.addEventListener('input', calculateStatusTotal);
    });
    
    // Performance inputs that affect total leads attended
    const performanceInputs = document.querySelectorAll('.performance-input');
    performanceInputs.forEach(input => {
        input.addEventListener('input', calculateTotalLeadsAttended);
    });
}

// Calculate total leads attended
function calculateTotalLeadsAttended() {
    const newLeadsAttended = parseInt(document.getElementById('newLeadsAttended').value) || 0;
    const oldFollowUpsDone = parseInt(document.getElementById('oldFollowUpsDone').value) || 0;
    const total = newLeadsAttended + oldFollowUpsDone;
    document.getElementById('totalLeadsAttended').value = total;
    validateTotals();
}

// Calculate course total
function calculateCourseTotal() {
    const courseInputs = document.querySelectorAll('.course-input');
    let total = 0;
    courseInputs.forEach(input => {
        total += parseInt(input.value) || 0;
    });
    document.getElementById('course_total').value = total;
    validateTotals();
}

// Calculate status total
function calculateStatusTotal() {
    const statusInputs = document.querySelectorAll('.status-input');
    let total = 0;
    statusInputs.forEach(input => {
        total += parseInt(input.value) || 0;
    });
    document.getElementById('status_total').value = total;
    validateTotals();
}

// Validate totals match
function validateTotals(showPopup = false) {
    const courseTotal = parseInt(document.getElementById('course_total').value) || 0;
    const statusTotal = parseInt(document.getElementById('status_total').value) || 0;
    const newLeadsAttended = parseInt(document.getElementById('newLeadsAttended').value) || 0;
    const totalLeadsAttended = parseInt(document.getElementById('totalLeadsAttended').value) || 0;
    
    console.log('Validation Debug:', { courseTotal, statusTotal, newLeadsAttended, totalLeadsAttended });
    
    // Rule 1: Total New Leads (Course-wise) === New Leads Attended (Performance)
    if (courseTotal !== newLeadsAttended) {
        if (showPopup) {
            showErrorNotification("Course new leads total must equal new leads attended. Please verify your calculations.", "Data Mismatch");
        }
        showValidationMessage('Course new leads total must equal new leads attended', 'error', false);
        return false;
    }
    
    // Rule 2: Total Leads (Lead Status) === Total Leads Attended (Performance)
    if (statusTotal !== totalLeadsAttended) {
        if (showPopup) {
            showErrorNotification("Lead status total must equal total leads attended. Please verify your calculations.", "Data Mismatch");
        }
        showValidationMessage('Lead status total must equal total leads attended', 'error', false);
        return false;
    }
    
    hideValidationMessage();
    return true;
}
// Show validation message
function showValidationMessage(message, type, showPopup = true) {
    validationMessage.textContent = message;
    validationMessage.className = `validation-message ${type}`;
    validationMessage.style.display = type === "error" ? "block" : "none";
    
    // Show popup notifications only when requested and for specific operations
    if (showPopup) {
        if (type === "success") {
            showSuccessNotification(message, "Data Saved Successfully");
        } else if (type === "error") {
            showErrorNotification(message, "Data Validation Error");
        } else if (type === "warning") {
            showWarningNotification(message, "Warning");
        } else {
            showInfoNotification(message, "Information");
        }
    }
    validationMessage.className = `validation-message ${type}`;
}

// Hide validation message
function hideValidationMessage() {
    validationMessage.style.display = 'none';
}

// API Functions
async function apiCall(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Something went wrong');
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showValidationMessage(error.message, 'error');
        throw error;
    }
}

// Load reps from API
async function loadReps() {
    try {
        reps = await apiCall('/api/reps');
        renderReps();
        populateRepDropdowns();
    } catch (error) {
        console.error('Error loading reps:', error);
    }
}

// Render reps list
function renderReps() {
    repsList.innerHTML = '';
    
    if (reps.length === 0) {
        repsList.innerHTML = '<p>No representatives found. Add one above.</p>';
        return;
    }
    
    reps.forEach(rep => {
        const repCard = document.createElement('div');
        repCard.className = 'rep-card';
        repCard.innerHTML = `
            <h4>${rep.name}</h4>
            <p><strong>Weekly Conversion Target:</strong> ${rep.weeklyConversionTarget}</p>
            <p><strong>Weekly Admission Target:</strong> ${rep.weeklyAdmissionTarget}</p>
            <div class="rep-actions">
                <button class="btn btn-secondary" onclick="editRep('${rep._id}')">Edit</button>
                <button class="btn btn-danger" onclick="deleteRep('${rep._id}')">Delete</button>
            </div>
        `;
        repsList.appendChild(repCard);
    });
}

// Populate rep dropdowns
function populateRepDropdowns() {
    selectedRep.innerHTML = '<option value="">Select a rep</option>';
    reportRep.innerHTML = '<option value="">All Reps</option>';
    
    reps.forEach(rep => {
        const option1 = document.createElement('option');
        option1.value = rep._id;
        option1.textContent = rep.name;
        selectedRep.appendChild(option1);
        
        const option2 = document.createElement('option');
        option2.value = rep._id;
        option2.textContent = rep.name;
        reportRep.appendChild(option2);
    });
}

// Handle rep form submission
async function handleRepSubmit(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('repName').value,
        weeklyConversionTarget: parseInt(document.getElementById('weeklyConversionTarget').value) || 0,
        weeklyAdmissionTarget: parseInt(document.getElementById('weeklyAdmissionTarget').value) || 0
    };
    
    try {
        if (currentEditingRep) {
            // Update existing rep
            await apiCall(`/api/reps/${currentEditingRep._id}`, {
                method: 'PUT',
                body: JSON.stringify(formData)
            });
            showValidationMessage('Rep updated successfully!', 'success');
        } else {
            // Create new rep
            await apiCall('/api/reps', {
                method: 'POST',
                body: JSON.stringify(formData)
            });
            showValidationMessage('Rep added successfully!', 'success');
        }
        
        repForm.reset();
        cancelUpdate();
        loadReps();
    } catch (error) {
        console.error('Error saving rep:', error);
    }
}

// Edit rep
function editRep(repId) {
    const rep = reps.find(r => r._id === repId);
    if (!rep) return;
    
    currentEditingRep = rep;
    document.getElementById('repName').value = rep.name;
    document.getElementById('weeklyConversionTarget').value = rep.weeklyConversionTarget;
    document.getElementById('weeklyAdmissionTarget').value = rep.weeklyAdmissionTarget;
    
    document.getElementById('updateRepBtn').style.display = 'inline-block';
    document.getElementById('cancelUpdateBtn').style.display = 'inline-block';
    repForm.querySelector('button[type="submit"]').style.display = 'none';
}

// Update rep
async function updateRep() {
    repForm.dispatchEvent(new Event('submit'));
}

// Cancel update
function cancelUpdate() {
    currentEditingRep = null;
    repForm.reset();
    document.getElementById('updateRepBtn').style.display = 'none';
    document.getElementById('cancelUpdateBtn').style.display = 'none';
    repForm.querySelector('button[type="submit"]').style.display = 'inline-block';
    hideValidationMessage();
}

// Delete rep
async function deleteRep(repId) {
    if (!confirm('Are you sure you want to delete this representative?')) {
        return;
    }
    
    try {
        await apiCall(`/api/reps/${repId}`, {
            method: 'DELETE'
        });
        showValidationMessage('Rep deleted successfully!', 'success');
        loadReps();
    } catch (error) {
        console.error('Error deleting rep:', error);
    }
}

// Handle daily form submission
async function handleDailySubmit(e) {
    e.preventDefault();
    
    if (!validateTotals(true)) {
        return;
    }
    
    const formData = {
        date: document.getElementById('entryDate').value,
        repId: document.getElementById('selectedRep').value,
        performance: {
            newLeadsAttended: parseInt(document.getElementById('newLeadsAttended').value) || 0,
            newLeadsPending: parseInt(document.getElementById('newLeadsPending').value) || 0,
            oldFollowUpsDone: parseInt(document.getElementById('oldFollowUpsDone').value) || 0,
            oldFollowUpsPending: parseInt(document.getElementById('oldFollowUpsPending').value) || 0,
            totalConversions: parseInt(document.getElementById('totalConversions').value) || 0,
            totalAdmissions: parseInt(document.getElementById('totalAdmissions').value) || 0,
            totalLeadsAttended: parseInt(document.getElementById('totalLeadsAttended').value) || 0
        },
        courseLeads: {
            cdec: parseInt(document.getElementById('cdec').value) || 0,
            x_dsaaai: parseInt(document.getElementById('x_dsaaai').value) || 0,
            aifs_cdec: parseInt(document.getElementById('aifs_cdec').value) || 0,
            x_dmai: parseInt(document.getElementById('x_dmai').value) || 0,
            uca: parseInt(document.getElementById('uca').value) || 0,
            cdep: parseInt(document.getElementById('cdep').value) || 0,
            for_all_courses: parseInt(document.getElementById('for_all_courses').value) || 0,

            total: parseInt(document.getElementById('course_total').value) || 0
        },
        leadStatus: {
            untouched: parseInt(document.getElementById('untouched').value) || 0,
            warm: parseInt(document.getElementById('warm').value) || 0,
            cold: parseInt(document.getElementById('cold').value) || 0,
            irrelevant: parseInt(document.getElementById('irrelevant_status').value) || 0,
            dnp: parseInt(document.getElementById('dnp').value) || 0,
            joinLater: parseInt(document.getElementById('joinLater').value) || 0,
            notInterested: parseInt(document.getElementById('notInterested').value) || 0,

            total: parseInt(document.getElementById('status_total').value) || 0
        }
    };
    
    try {
        await apiCall('/api/daily', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        showValidationMessage('Daily data saved successfully!', 'success');
        clearDailyForm();
    } catch (error) {
        console.error('Error saving daily data:', error);
    }
}

// Clear daily form
function clearDailyForm() {
    dailyForm.reset();
    document.getElementById('entryDate').value = new Date().toISOString().split('T')[0];
    hideValidationMessage();
}

// Generate report
async function generateReport() {
    const date = document.getElementById('reportDate').value;
    const repId = document.getElementById('reportRep').value;
    
    if (!date) {
        showValidationMessage('Please select a date for the report', 'error');
        return;
    }
    
    try {
        const params = new URLSearchParams({ date });
        if (repId) params.append('repId', repId);
        
        const report = await apiCall(`/api/report/daily?${params}`);
        renderReport(report);
        reportSection.style.display = 'block';
        reportSection.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        console.error('Error generating report:', error);
    }
}

// Render report
function renderReport(report) {
    // Render comprehensive summary cards
    renderSummaryCards(report);
    
    // Render detailed data tables
    renderDetailedTables(report);
    
    // Render charts
    renderCharts(report);
}

// Render summary cards with target vs achieved
function renderSummaryCards(report) {
    const { totals, percentages, weeklyTotals, records } = report;
    
    // Calculate weekly targets (assuming 5 working days)
    const weeklyConversionTarget = records.length > 0 ? 
        records[0].repId.weeklyConversionTarget || 0 : 0;
    const weeklyAdmissionTarget = records.length > 0 ? 
        records[0].repId.weeklyAdmissionTarget || 0 : 0;
    
    const conversionTargetAchieved = weeklyConversionTarget > 0 ? 
        (weeklyTotals.conversions / weeklyConversionTarget * 100).toFixed(1) : 0;
    const admissionTargetAchieved = weeklyAdmissionTarget > 0 ? 
        (weeklyTotals.admissions / weeklyAdmissionTarget * 100).toFixed(1) : 0;
    
    reportSummary.innerHTML = `
        <div class="summary-card performance-card">
            <h4>Total Leads Attended</h4>
            <div class="value">${totals.totalLeadsAttended}</div>
            <div class="label">New: ${totals.newLeadsAttended} | Old: ${totals.oldFollowUpsDone}</div>
        </div>
        <div class="summary-card ${weeklyTotals.conversions >= weeklyConversionTarget ? 'achieved' : 'target'}">
            <h4>Weekly Conversions</h4>
            <div class="value">${weeklyTotals.conversions}</div>
            <div class="label">Target: ${weeklyConversionTarget} (${conversionTargetAchieved}%)</div>
        </div>
        <div class="summary-card ${weeklyTotals.admissions >= weeklyAdmissionTarget ? 'achieved' : 'target'}">
            <h4>Weekly Admissions</h4>
            <div class="value">${weeklyTotals.admissions}</div>
            <div class="label">Target: ${weeklyAdmissionTarget} (${admissionTargetAchieved}%)</div>
        </div>
        <div class="summary-card performance-card">
            <h4>Daily Conversions</h4>
            <div class="value">${totals.totalConversions}</div>
            <div class="label">${percentages.conversionRate}% Rate</div>
        </div>
        <div class="summary-card performance-card">
            <h4>Daily Admissions</h4>
            <div class="value">${totals.totalAdmissions}</div>
            <div class="label">${percentages.admissionRate}% Rate</div>
        </div>
        <div class="summary-card performance-card">
            <h4>Pending Work</h4>
            <div class="value">${totals.newLeadsPending + totals.oldFollowUpsPending}</div>
            <div class="label">New: ${totals.newLeadsPending} | Old: ${totals.oldFollowUpsPending}</div>
        </div>
    `;
}

// Render detailed data tables
function renderDetailedTables(report) {
    const { totals, records } = report;
    
    // Create detailed tables section
    const detailedTablesHTML = `
        <div class="detailed-tables">
            <div class="table-section">
                <h3>Performance Breakdown</h3>
                <div class="table-grid">
                    <div class="table-card">
                        <h4>New Leads</h4>
                        <div class="metric">
                            <span class="label">Attended:</span>
                            <span class="value new-leads">${totals.newLeadsAttended}</span>
                        </div>
                        <div class="metric">
                            <span class="label">Pending:</span>
                            <span class="value pending">${totals.newLeadsPending}</span>
                        </div>
                    </div>
                    <div class="table-card">
                        <h4>Old Follow-ups</h4>
                        <div class="metric">
                            <span class="label">Done:</span>
                            <span class="value follow-ups">${totals.oldFollowUpsDone}</span>
                        </div>
                        <div class="metric">
                            <span class="label">Pending:</span>
                            <span class="value pending">${totals.oldFollowUpsPending}</span>
                        </div>
                    </div>
                    <div class="table-card">
                        <h4>Results</h4>
                        <div class="metric">
                            <span class="label">Conversions:</span>
                            <span class="value conversions">${totals.totalConversions}</span>
                        </div>
                        <div class="metric">
                            <span class="label">Admissions:</span>
                            <span class="value admissions">${totals.totalAdmissions}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="table-section">
                <h3>Course-wise New Lead Distribution</h3>
                <div class="course-grid">
                    <div class="course-item cdec">
                        <span class="course-name">CDEC</span>
                        <span class="course-value">${totals.courseLeads.cdec}</span>
                    </div>
                    <div class="course-item x-dsaaai">
                        <span class="course-name">X-DSAAI</span>
                        <span class="course-value">${totals.courseLeads.x_dsaaai}</span>
                    </div>
                    <div class="course-item aifs-cdec">
                        <span class="course-name">AIFS-CDEC</span>
                        <span class="course-value">${totals.courseLeads.aifs_cdec}</span>
                    </div>
                    <div class="course-item x-dmai">
                        <span class="course-name">X-DMAI</span>
                        <span class="course-value">${totals.courseLeads.x_dmai}</span>
                    </div>
                    <div class="course-item uca">
                        <span class="course-name">UCA</span>
                        <span class="course-value">${totals.courseLeads.uca}</span>
                    </div>
                    <div class="course-item cdep">
                        <span class="course-name">CDEP</span>
                        <span class="course-value">${totals.courseLeads.cdep}</span>
                    </div>
                    <div class="course-item for-all-courses">
                        <span class="course-name">FOR-ALL-COURSES</span>
                        <span class="course-value">${totals.courseLeads.for_all_courses}</span>
                    </div>
                    </div>
                </div>
            </div>
            
            <div class="table-section">
                <h3>Lead Status Distribution</h3>
                <div class="status-grid">
                    <div class="status-item untouched">
                        <span class="status-name">Untouched</span>
                        <span class="status-value">${totals.leadStatus.untouched}</span>
                    </div>
                    <div class="status-item warm">
                        <span class="status-name">Warm</span>
                        <span class="status-value">${totals.leadStatus.warm}</span>
                    </div>
                    <div class="status-item cold">
                        <span class="status-name">Cold</span>
                        <span class="status-value">${totals.leadStatus.cold}</span>
                    </div>
                    <div class="status-item irrelevant">
                        <span class="status-name">Irrelevant</span>
                        <span class="status-value">${totals.leadStatus.irrelevant}</span>
                    </div>
                    <div class="status-item dnp">
                        <span class="status-name">DNP</span>
                        <span class="status-value">${totals.leadStatus.dnp}</span>
                    </div>
                    <div class="status-item join-later">
                        <span class="status-name">Join Later</span>
                        <span class="status-value">${totals.leadStatus.joinLater}</span>
                    </div>
                    <div class="status-item not-interested">
                        <span class="status-name">Not Interested</span>
                        <span class="status-value">${totals.leadStatus.notInterested}</span>
                    </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Insert detailed tables after summary cards
    const existingDetailedTables = document.querySelector('.detailed-tables');
    if (existingDetailedTables) {
        existingDetailedTables.remove();
    }
    
    reportSummary.insertAdjacentHTML('afterend', detailedTablesHTML);
}

// Render charts
function renderCharts(report) {
    const { totals } = report;
    
    // Performance Chart
    const performanceCtx = document.getElementById('performanceChart').getContext('2d');
    if (performanceChart) performanceChart.destroy();
    
    performanceChart = new Chart(performanceCtx, {
        type: 'bar',
        data: {
            labels: ['New Leads', 'Old Follow-ups', 'Conversions', 'Admissions', 'New Pending', 'Old Pending'],
            datasets: [{
                label: 'Performance Numbers',
                data: [
                    totals.newLeadsAttended,
                    totals.oldFollowUpsDone,
                    totals.totalConversions,
                    totals.totalAdmissions,
                    totals.newLeadsPending,
                    totals.oldFollowUpsPending
                ],
                backgroundColor: [
                    'rgba(102, 126, 234, 0.8)',
                    'rgba(118, 75, 162, 0.8)',
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(23, 162, 184, 0.8)'
                ],
                borderColor: [
                    'rgba(102, 126, 234, 1)',
                    'rgba(118, 75, 162, 1)',
                    'rgba(40, 167, 69, 1)',
                    'rgba(220, 53, 69, 1)',
                    'rgba(255, 193, 7, 1)',
                    'rgba(23, 162, 184, 1)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Daily Performance Overview'
                },
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    // Course Leads Chart
    const courseCtx = document.getElementById('courseChart').getContext('2d');
    if (courseChart) courseChart.destroy();
    
    courseChart = new Chart(courseCtx, {
        type: 'pie',
        data: {
            labels: ['CDEC', 'X-DSAAI', 'AIFS-CDEC', 'X-DMAI', 'UCA', 'CDEP', 'FOR-ALL-COURSES'],
            datasets: [{
                data: [
                    totals.courseLeads.cdec,
                    totals.courseLeads.x_dsaaai,
                    totals.courseLeads.aifs_cdec,
                    totals.courseLeads.x_dmai,
                    totals.courseLeads.uca,
                    totals.courseLeads.cdep,
                    totals.courseLeads.for_all_courses,
                    
                ],
                backgroundColor: [
                    'rgba(102, 126, 234, 0.8)',
                    'rgba(118, 75, 162, 0.8)',
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(23, 162, 184, 0.8)',
                    'rgba(108, 117, 125, 0.8)',
                ],
                borderColor: [
                    'rgba(102, 126, 234, 1)',
                    'rgba(118, 75, 162, 1)',
                    'rgba(40, 167, 69, 1)',
                    'rgba(220, 53, 69, 1)',
                    'rgba(255, 193, 7, 1)',
                    'rgba(23, 162, 184, 1)',
                    'rgba(108, 117, 125, 1)',
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Course-wise New Lead Distribution'
                },
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Export data
async function exportData() {
    try {
        const response = await fetch('/api/export');
        if (!response.ok) {
            throw new Error('Export failed');
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sales-data.xlsx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        showValidationMessage('Excel file exported successfully!', 'success');
    } catch (error) {
        console.error('Error exporting data:', error);
        showValidationMessage('Export failed. Please try again.', 'error');
    }
}

// Utility function to format numbers
function formatNumber(num) {
    return new Intl.NumberFormat().format(num);
}

// Utility function to format percentages
function formatPercentage(num) {
    return `${num}%`;
}
