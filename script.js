/**
 * CasaBlanca RolePlay Whitelist System
 * Main JavaScript File
 */

// ==================== CONFIGURATION ====================

// Admin Accounts (EXACTLY 2 ONLY)
const ADMIN_ACCOUNTS = [
    {
        username: "admin_alex",
        password: "CasaBlanca@2024!",
        name: "Alex Morgan",
        role: "Lead Administrator"
    },
    {
        username: "admin_marcus",
        password: "RolePlaySecure@2024",
        name: "Marcus Chen",
        role: "Senior Administrator"
    }
];

// Storage Keys
const STORAGE_KEYS = {
    APPLICATIONS: 'casablanca_applications',
    CURRENT_ADMIN: 'casablanca_current_admin',
    LAST_LOGIN: 'casablanca_last_login'
};

// ==================== DATA MANAGEMENT ====================

// Initialize storage
function initializeStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.APPLICATIONS)) {
        localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify([]));
    }
}

// Get all applications
function getAllApplications() {
    const apps = localStorage.getItem(STORAGE_KEYS.APPLICATIONS);
    return apps ? JSON.parse(apps) : [];
}

// Save application
function saveApplication(application) {
    const apps = getAllApplications();
    apps.push(application);
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(apps));
    updateStats();
    return application;
}

// Update application
function updateApplication(applicationId, updates) {
    const apps = getAllApplications();
    const index = apps.findIndex(app => app.id === applicationId);
    
    if (index !== -1) {
        apps[index] = { ...apps[index], ...updates, updatedAt: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(apps));
        updateStats();
        return apps[index];
    }
    return null;
}

// Find application by Discord or Serial
function findApplication(searchTerm) {
    const apps = getAllApplications();
    return apps.find(app => 
        app.discordUsername.toLowerCase() === searchTerm.toLowerCase() ||
        app.mtaSerial === searchTerm
    );
}

// ==================== STATISTICS ====================

// Update statistics on main page
function updateStats() {
    if (!document.getElementById('totalApplications')) return;
    
    const apps = getAllApplications();
    const total = apps.length;
    const accepted = apps.filter(app => app.status === 'accepted').length;
    const rejected = apps.filter(app => app.status === 'rejected').length;
    const pending = apps.filter(app => app.status === 'pending').length;
    
    document.getElementById('totalApplications').textContent = total;
    document.getElementById('acceptedApplications').textContent = accepted;
}

// Get statistics for admin panel
function getStatistics() {
    const apps = getAllApplications();
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    return {
        total: apps.length,
        pending: apps.filter(app => app.status === 'pending').length,
        accepted: apps.filter(app => app.status === 'accepted').length,
        rejected: apps.filter(app => app.status === 'rejected').length,
        
        // Daily stats for last 7 days
        dailyStats: getDailyStats(sevenDaysAgo, now),
        
        // Player stats
        uniqueDiscord: [...new Set(apps.map(app => app.discordUsername.toLowerCase()))].length,
        uniqueSerials: [...new Set(apps.map(app => app.mtaSerial))].length,
        avgAge: apps.length > 0 ? 
            Math.round(apps.reduce((sum, app) => sum + app.age, 0) / apps.length) : 0
    };
}

// Get daily statistics
function getDailyStats(startDate, endDate) {
    const apps = getAllApplications();
    const dailyStats = {};
    const currentDate = new Date(startDate);
    
    // Initialize all dates to 0
    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split('T')[0];
        dailyStats[dateStr] = 0;
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // Count applications per day
    apps.forEach(app => {
        const appDate = new Date(app.submittedAt).toISOString().split('T')[0];
        if (dailyStats[appDate] !== undefined) {
            dailyStats[appDate]++;
        }
    });
    
    return dailyStats;
}

// ==================== APPLICATION FORM ====================

// Initialize application form
function initializeApplicationForm() {
    const form = document.getElementById('whitelistForm');
    if (!form) return;
    
    // Character counters
    initializeCharacterCounters();
    
    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitApplication();
    });
    
    // Age validation
    document.getElementById('age').addEventListener('change', function() {
        const age = parseInt(this.value);
        if (age < 16) {
            showError(this, 'You must be at least 16 years old to apply.');
        } else if (age > 100) {
            showError(this, 'Please enter a valid age.');
        } else {
            clearError(this);
        }
    });
    
    document.getElementById('rpAge').addEventListener('change', function() {
        const age = parseInt(this.value);
        if (age < 18) {
            showError(this, 'RP character must be at least 18 years old.');
        } else if (age > 80) {
            showError(this, 'RP character age must be 80 or younger.');
        } else {
            clearError(this);
        }
    });
    
    // MTA Serial validation
    document.getElementById('mtaSerial').addEventListener('input', function() {
        const serial = this.value.trim();
        if (serial.length > 0 && serial.length < 10) {
            showError(this, 'MTA Serial appears too short. Check /serial command.');
        } else {
            clearError(this);
        }
    });
}

// Submit application
function submitApplication() {
    // Validate form
    if (!validateForm()) {
        return;
    }
    
    // Check for duplicate serial
    const serial = document.getElementById('mtaSerial').value.trim();
    const existingApp = getAllApplications().find(app => app.mtaSerial === serial);
    
    if (existingApp) {
        alert('An application with this MTA Serial already exists. Please check your status.');
        return;
    }
    
    // Create application object
    const application = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        realName: document.getElementById('realName').value.trim(),
        age: parseInt(document.getElementById('age').value),
        rpName: document.getElementById('rpName').value.trim(),
        rpAge: parseInt(document.getElementById('rpAge').value),
        hrpExperience: document.getElementById('hrpExperience').value.trim(),
        rpExperience: document.getElementById('rpExperience').value.trim(),
        discordUsername: document.getElementById('discordUsername').value.trim(),
        mtaSerial: serial,
        motivation: document.getElementById('motivation').value.trim(),
        status: 'pending',
        adminMessage: '',
        submittedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    // Save application
    saveApplication(application);
    
    // Show success message
    showSuccessMessage(application);
    
    // Reset form
    document.getElementById('whitelistForm').reset();
    updateCharacterCounters();
}

// Validate form
function validateForm() {
    let isValid = true;
    const errors = [];
    
    // Check age
    const age = parseInt(document.getElementById('age').value);
    if (age < 16 || age > 100) {
        errors.push('You must be between 16 and 100 years old.');
        isValid = false;
    }
    
    // Check RP age
    const rpAge = parseInt(document.getElementById('rpAge').value);
    if (rpAge < 18 || rpAge > 80) {
        errors.push('RP Age must be between 18 and 80 years.');
        isValid = false;
    }
    
    // Check MTA Serial
    const mtaSerial = document.getElementById('mtaSerial').value.trim();
    if (mtaSerial.length < 10) {
        errors.push('MTA Serial appears invalid. Make sure you typed it correctly.');
        isValid = false;
    }
    
    // Check text areas
    const textareas = ['hrpExperience', 'rpExperience', 'motivation'];
    const minLengths = [50, 50, 100];
    
    textareas.forEach((id, index) => {
        const textarea = document.getElementById(id);
        if (textarea.value.trim().length < minLengths[index]) {
            errors.push(`Please provide more details in "${textarea.previousElementSibling.textContent}" (minimum ${minLengths[index]} characters)`);
            isValid = false;
        }
    });
    
    // Check terms
    if (!document.getElementById('terms').checked) {
        errors.push('You must agree to the terms and conditions.');
        isValid = false;
    }
    
    // Show errors if any
    if (!isValid) {
        showFormErrors(errors);
    }
    
    return isValid;
}

// ==================== STATUS CHECK ====================

// Initialize status check
function initializeStatusCheck() {
    const checkBtn = document.getElementById('checkStatusBtn');
    if (!checkBtn) return;
    
    checkBtn.addEventListener('click', checkApplicationStatus);
    
    // Allow Enter key in search fields
    ['checkDiscord', 'checkSerial'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    checkApplicationStatus();
                }
            });
        }
    });
}

// Check application status
function checkApplicationStatus() {
    const discord = document.getElementById('checkDiscord').value.trim();
    const serial = document.getElementById('checkSerial').value.trim();
    
    if (!discord && !serial) {
        alert('Please enter either Discord username or MTA Serial');
        return;
    }
    
    const apps = getAllApplications();
    let application;
    
    if (discord) {
        application = apps.find(app => 
            app.discordUsername.toLowerCase() === discord.toLowerCase()
        );
    } else {
        application = apps.find(app => app.mtaSerial === serial);
    }
    
    displayStatusResult(application);
}

// Display status result
function displayStatusResult(application) {
    const resultDiv = document.getElementById('statusResult');
    
    if (!application) {
        resultDiv.innerHTML = `
            <div class="no-result">
                <i class="fas fa-search"></i>
                <h3>Application Not Found</h3>
                <p>No application found with the provided information.</p>
                <ul>
                    <li>Check your Discord username or MTA Serial</li>
                    <li>Make sure you have submitted an application</li>
                    <li>Contact admin if you believe this is an error</li>
                </ul>
            </div>
        `;
        resultDiv.style.display = 'block';
        return;
    }
    
    const statusColors = {
        pending: '#f39c12',
        accepted: '#2ecc71',
        rejected: '#e74c3c'
    };
    
    const statusIcons = {
        pending: 'fa-clock',
        accepted: 'fa-check-circle',
        rejected: 'fa-times-circle'
    };
    
    const statusTexts = {
        pending: 'Under Review',
        accepted: 'Accepted',
        rejected: 'Rejected'
    };
    
    const statusClass = application.status;
    const statusColor = statusColors[application.status];
    const statusIcon = statusIcons[application.status];
    const statusText = statusTexts[application.status];
    
    resultDiv.innerHTML = `
        <div class="result-card ${statusClass}">
            <div class="result-header">
                <div class="result-status">
                    <i class="fas ${statusIcon}"></i>
                    <h3>Application Status: ${statusText}</h3>
                </div>
                <div class="result-id">ID: ${application.id}</div>
            </div>
            
            <div class="result-details">
                <div class="detail-row">
                    <span class="detail-label">RP Name:</span>
                    <span class="detail-value">${escapeHtml(application.rpName)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Discord:</span>
                    <span class="detail-value">${escapeHtml(application.discordUsername)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">MTA Serial:</span>
                    <span class="detail-value">${application.mtaSerial.substring(0, 20)}...</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Submitted:</span>
                    <span class="detail-value">${formatDate(application.submittedAt)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Last Updated:</span>
                    <span class="detail-value">${formatDate(application.updatedAt)}</span>
                </div>
            </div>
            
            ${application.adminMessage ? `
            <div class="admin-message">
                <h4><i class="fas fa-comment"></i> Message from Admin:</h4>
                <div class="message-content">
                    ${escapeHtml(application.adminMessage)}
                </div>
            </div>
            ` : ''}
            
            ${application.status === 'accepted' ? `
            <div class="next-steps">
                <h4><i class="fas fa-check-circle"></i> Next Steps:</h4>
                <ol>
                    <li>Join our Discord server using the link below</li>
                    <li>Connect to the server using the IP: <code>mtasa://127.0.0.1:22003</code></li>
                    <li>Read the server rules in the Discord server</li>
                    <li>Enjoy your RolePlay experience!</li>
                </ol>
            </div>
            ` : application.status === 'rejected' ? `
            <div class="next-steps">
                <h4><i class="fas fa-times-circle"></i> Important:</h4>
                <p>Your application has been reviewed and rejected. You may submit a new application after 30 days.</p>
            </div>
            ` : `
            <div class="next-steps">
                <h4><i class="fas fa-clock"></i> Current Status:</h4>
                <p>Your application is currently under review. This usually takes 24-48 hours.</p>
                <p>Please check back later for updates.</p>
            </div>
            `}
        </div>
    `;
    
    resultDiv.style.display = 'block';
    
    // Scroll to result
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ==================== ADMIN SYSTEM ====================

// Initialize admin system
function initializeAdminSystem() {
    // Check if we're on admin page
    if (!document.getElementById('loginForm')) return;
    
    // Check for existing session
    checkAdminSession();
    
    // Initialize login form
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        adminLogin();
    });
    
    // Initialize logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', adminLogout);
    }
    
    // Initialize admin dashboard if logged in
    if (localStorage.getItem(STORAGE_KEYS.CURRENT_ADMIN)) {
        showAdminDashboard();
    }
}

// Admin login
function adminLogin() {
    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value;
    
    // Find admin account
    const admin = ADMIN_ACCOUNTS.find(acc => 
        acc.username === username && acc.password === password
    );
    
    if (admin) {
        // Save session
        localStorage.setItem(STORAGE_KEYS.CURRENT_ADMIN, JSON.stringify({
            username: admin.username,
            name: admin.name,
            role: admin.role,
            loginTime: new Date().toISOString()
        }));
        
        localStorage.setItem(STORAGE_KEYS.LAST_LOGIN, new Date().toISOString());
        
        // Show dashboard
        showAdminDashboard();
    } else {
        showLoginError('Invalid username or password');
    }
}

// Check admin session
function checkAdminSession() {
    const session = localStorage.getItem(STORAGE_KEYS.CURRENT_ADMIN);
    if (!session) return;
    
    const sessionData = JSON.parse(session);
    const loginTime = new Date(sessionData.loginTime);
    const now = new Date();
    const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
    
    // Session timeout: 8 hours
    if (hoursDiff > 8) {
        adminLogout();
    }
}

// Show admin dashboard
function showAdminDashboard() {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_ADMIN));
    
    // Hide login, show dashboard
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    
    // Set admin info
    document.getElementById('currentAdmin').textContent = session.name;
    
    // Load applications
    loadApplicationsTable();
    
    // Update statistics
    updateAdminStats();
    
    // Initialize filters
    initializeAdminFilters();
}

// Admin logout
function adminLogout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_ADMIN);
    window.location.href = 'admin.html';
}

// Load applications table
function loadApplicationsTable(filterStatus = 'all', searchQuery = '') {
    const apps = getAllApplications();
    const tbody = document.getElementById('applicationsTableBody');
    
    if (!tbody) return;
    
    // Filter applications
    let filteredApps = apps;
    
    if (filterStatus !== 'all') {
        filteredApps = filteredApps.filter(app => app.status === filterStatus);
    }
    
    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredApps = filteredApps.filter(app => 
            app.rpName.toLowerCase().includes(query) ||
            app.discordUsername.toLowerCase().includes(query) ||
            app.mtaSerial.toLowerCase().includes(query)
        );
    }
    
    // Sort by date (newest first)
    filteredApps.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    // Clear table
    tbody.innerHTML = '';
    
    // Populate table
    if (filteredApps.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    <i class="fas fa-inbox"></i>
                    <p>No applications found</p>
                </td>
            </tr>
        `;
        document.getElementById('tableCount').textContent = '0';
        return;
    }
    
    filteredApps.forEach(app => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>#${app.id.substring(0, 8)}</td>
            <td><strong>${escapeHtml(app.rpName)}</strong></td>
            <td>${escapeHtml(app.discordUsername)}</td>
            <td><code title="${app.mtaSerial}">${app.mtaSerial.substring(0, 10)}...</code></td>
            <td>${app.age} / ${app.rpAge}</td>
            <td>${formatDate(app.submittedAt, true)}</td>
            <td><span class="status-badge ${app.status}">${app.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewApplication('${app.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn ${app.status === 'pending' ? 'accept' : 'disabled'}" 
                            ${app.status !== 'pending' ? 'disabled' : ''}
                            onclick="quickAction('${app.id}', 'accept')">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="action-btn ${app.status === 'pending' ? 'reject' : 'disabled'}" 
                            ${app.status !== 'pending' ? 'disabled' : ''}
                            onclick="quickAction('${app.id}', 'reject')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    document.getElementById('tableCount').textContent = filteredApps.length;
}

// Update admin statistics
function updateAdminStats() {
    const stats = getStatistics();
    
    // Update numbers
    document.getElementById('statTotal').textContent = stats.total;
    document.getElementById('statPending').textContent = stats.pending;
    document.getElementById('statAccepted').textContent = stats.accepted;
    document.getElementById('statRejected').textContent = stats.rejected;
    
    // Update charts
    updatePieChart(stats);
    updateBarChart(stats.dailyStats);
}

// Initialize admin filters
function initializeAdminFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('searchApplications');
    
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            loadApplicationsTable(this.value, searchInput.value);
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function() {
            loadApplicationsTable(statusFilter.value, this.value);
        }, 300));
    }
}

// ==================== CHARTS ====================

// Update pie chart
function updatePieChart(stats) {
    const pieChart = document.getElementById('statusPieChart');
    if (!pieChart) return;
    
    const total = stats.total || 1; // Avoid division by zero
    
    // Calculate percentages
    const pendingPercent = (stats.pending / total) * 100;
    const acceptedPercent = (stats.accepted / total) * 100;
    const rejectedPercent = (stats.rejected / total) * 100;
    
    // Calculate degrees for pie slices
    const pendingDeg = (pendingPercent / 100) * 360;
    const acceptedDeg = (acceptedPercent / 100) * 360;
    const rejectedDeg = (rejectedPercent / 100) * 360;
    
    pieChart.innerHTML = `
        <div class="pie" style="
            background: conic-gradient(
                #2ecc71 0deg ${acceptedDeg}deg,
                #e74c3c ${acceptedDeg}deg ${acceptedDeg + rejectedDeg}deg,
                #f39c12 ${acceptedDeg + rejectedDeg}deg 360deg
            );
        ">
            <div class="pie-center">
                <span>${total}</span>
                <small>Total</small>
            </div>
        </div>
    `;
}

// Update bar chart
function updateBarChart(dailyStats) {
    const barChart = document.getElementById('dailyBarChart');
    if (!barChart) return;
    
    // Get last 7 days
    const dates = Object.keys(dailyStats).slice(-7);
    const values = dates.map(date => dailyStats[date] || 0);
    
    // Find max value for scaling
    const maxValue = Math.max(...values, 1);
    
    // Create bars
    barChart.innerHTML = '';
    
    dates.forEach((date, index) => {
        const day = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
        const dateNum = new Date(date).getDate();
        const height = (values[index] / maxValue) * 100;
        
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.innerHTML = `
            <div class="bar-value">${values[index]}</div>
            <div class="bar-fill" style="height: ${height}%"></div>
            <div class="bar-label">
                <div>${day}</div>
                <div><strong>${dateNum}</strong></div>
            </div>
        `;
        
        barChart.appendChild(bar);
    });
}

// ==================== APPLICATION MANAGEMENT ====================

// Global variable to store current application ID
let currentAppId = null;

// View application details
function viewApplication(applicationId) {
    currentAppId = applicationId;
    const apps = getAllApplications();
    const app = apps.find(a => a.id === applicationId);
    
    if (!app) {
        alert('Application not found');
        return;
    }
    
    const modal = document.getElementById('applicationModal');
    const detailsDiv = document.getElementById('applicationDetails');
    
    // Format dates
    const submittedDate = formatDate(app.submittedAt);
    const updatedDate = formatDate(app.updatedAt);
    
    detailsDiv.innerHTML = `
        <div class="app-detail-grid">
            <div class="detail-group">
                <label>Application ID</label>
                <p>${app.id}</p>
            </div>
            <div class="detail-group">
                <label>Status</label>
                <p><span class="status-badge ${app.status}">${app.status}</span></p>
            </div>
            <div class="detail-group">
                <label>Submitted</label>
                <p>${submittedDate}</p>
            </div>
            <div class="detail-group">
                <label>Last Updated</label>
                <p>${updatedDate}</p>
            </div>
        </div>
        
        <div class="app-detail-grid">
            <div class="detail-group">
                <label>Real Name</label>
                <p>${escapeHtml(app.realName)}</p>
            </div>
            <div class="detail-group">
                <label>Age (IRL)</label>
                <p>${app.age} years</p>
            </div>
            <div class="detail-group">
                <label>RP Name</label>
                <p><strong>${escapeHtml(app.rpName)}</strong></p>
            </div>
            <div class="detail-group">
                <label>RP Age</label>
                <p>${app.rpAge} years</p>
            </div>
        </div>
        
        <div class="detail-group full-width">
            <label>Discord Username</label>
            <p><i class="fab fa-discord"></i> ${escapeHtml(app.discordUsername)}</p>
        </div>
        
        <div class="detail-group full-width">
            <label>MTA Serial</label>
            <p><code>${app.mtaSerial}</code></p>
        </div>
        
        <div class="detail-section">
            <label>HRP Experience</label>
            <div class="experience-box">${escapeHtml(app.hrpExperience)}</div>
        </div>
        
        <div class="detail-section">
            <label>RP Experience</label>
            <div class="experience-box">${escapeHtml(app.rpExperience)}</div>
        </div>
        
        <div class="detail-section">
            <label>Motivation to Join</label>
            <div class="experience-box">${escapeHtml(app.motivation)}</div>
        </div>
        
        ${app.adminMessage ? `
        <div class="detail-section">
            <label>Current Admin Message</label>
            <div class="message-box">${escapeHtml(app.adminMessage)}</div>
        </div>
        ` : ''}
    `;
    
    // Set current message in textarea
    document.getElementById('adminMessage').value = app.adminMessage || '';
    
    // Show modal
    modal.style.display = 'block';
    
    // Initialize save button
    document.getElementById('saveMessageBtn').onclick = saveAdminMessage;
}

// Update application status
function updateApplicationStatus(newStatus) {
    if (!currentAppId) return;
    
    const message = document.getElementById('adminMessage').value.trim();
    const updates = { status: newStatus };
    
    if (message) {
        updates.adminMessage = message;
    }
    
    const updatedApp = updateApplication(currentAppId, updates);
    
    if (updatedApp) {
        // Update UI
        loadApplicationsTable();
        updateAdminStats();
        
        // Show success message
        showNotification(`Application ${newStatus} successfully`, 'success');
        
        // Update modal if still open
        viewApplication(currentAppId);
    }
}

// Quick action (accept/reject from table)
function quickAction(applicationId, action) {
    if (confirm(`Are you sure you want to ${action} this application?`)) {
        const newStatus = action === 'accept' ? 'accepted' : 'rejected';
        const updatedApp = updateApplication(applicationId, { status: newStatus });
        
        if (updatedApp) {
            loadApplicationsTable();
            updateAdminStats();
            showNotification(`Application ${action}ed successfully`, 'success');
        }
    }
}

// Save admin message
function saveAdminMessage() {
    if (!currentAppId) return;
    
    const message = document.getElementById('adminMessage').value.trim();
    const updatedApp = updateApplication(currentAppId, { adminMessage: message });
    
    if (updatedApp) {
        showNotification('Message saved successfully', 'success');
        viewApplication(currentAppId); // Refresh modal
    }
}

// Close application modal
function closeAppModal() {
    document.getElementById('applicationModal').style.display = 'none';
    currentAppId = null;
}

// ==================== UTILITY FUNCTIONS ====================

// Initialize character counters
function initializeCharacterCounters() {
    const textareas = ['hrpExperience', 'rpExperience', 'motivation'];
    
    textareas.forEach(id => {
        const textarea = document.getElementById(id);
        if (textarea) {
            const counter = textarea.nextElementSibling;
            
            textarea.addEventListener('input', function() {
                const length = this.value.length;
                const minLength = id === 'motivation' ? 100 : 50;
                
                if (counter) {
                    counter.textContent = `${length} characters (Minimum: ${minLength})`;
                    counter.style.color = length < minLength ? '#e74c3c' : 
                                          length < minLength * 2 ? '#f39c12' : '#2ecc71';
                }
            });
            
            // Trigger initial update
            textarea.dispatchEvent(new Event('input'));
        }
    });
}

// Update character counters
function updateCharacterCounters() {
    const textareas = ['hrpExperience', 'rpExperience', 'motivation'];
    textareas.forEach(id => {
        const textarea = document.getElementById(id);
        if (textarea) {
            textarea.dispatchEvent(new Event('input'));
        }
    });
}

// Show form errors
function showFormErrors(errors) {
    const form = document.getElementById('whitelistForm');
    let errorContainer = form.querySelector('.form-errors');
    
    if (!errorContainer) {
        errorContainer = document.createElement('div');
        errorContainer.className = 'form-errors';
        form.prepend(errorContainer);
    }
    
    errorContainer.innerHTML = `
        <div class="error-header">
            <i class="fas fa-exclamation-triangle"></i>
            <h4>Please fix the following errors:</h4>
        </div>
        <ul>
            ${errors.map(error => `<li>${error}</li>`).join('')}
        </ul>
    `;
    
    // Scroll to errors
    errorContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Show success message
function showSuccessMessage(application) {
    const message = `
        <div class="success-message">
            <div class="success-icon">
                <i class="fas fa-check-circle"></i>
            </div>
            <h3>Application Submitted Successfully!</h3>
            <p>Your application has been received and is pending review.</p>
            
            <div class="application-info">
                <p><strong>Application ID:</strong> ${application.id}</p>
                <p><strong>Discord:</strong> ${escapeHtml(application.discordUsername)}</p>
                <p><strong>RP Name:</strong> ${escapeHtml(application.rpName)}</p>
            </div>
            
            <p class="instructions">
                You can check your application status using your Discord username or MTA Serial.
                Review usually takes 24-48 hours.
            </p>
            
            <div class="success-actions">
                <button onclick="window.location.href='#check-status'" class="btn">
                    <i class="fas fa-search"></i> Check Status
                </button>
                <button onclick="document.getElementById('whitelistForm').reset(); updateCharacterCounters();" class="btn secondary">
                    <i class="fas fa-plus"></i> New Application
                </button>
            </div>
        </div>
    `;
    
    // Replace form with success message
    const formSection = document.querySelector('.application-section .container');
    formSection.innerHTML = `
        <h2 class="section-title">
            <i class="fas fa-check-circle"></i> Application Submitted
        </h2>
        ${message}
    `;
}

// Show login error
function showLoginError(message) {
    const form = document.getElementById('loginForm');
    let errorDiv = form.querySelector('.login-error');
    
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'login-error';
        form.prepend(errorDiv);
    }
    
    errorDiv.innerHTML = `
        <div class="error-alert">
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Shake animation
    form.style.animation = 'shake 0.5s';
    setTimeout(() => form.style.animation = '', 500);
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Show with animation
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Remove after delay
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Copy to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showNotification('Copied to clipboard', 'success');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showNotification('Failed to copy', 'error');
    });
}

// Contact admin
function contactAdmin(discordUsername) {
    const discordLink = `https://discord.com/users/${discordUsername}`;
    copyToClipboard(discordUsername);
    showNotification(`Discord username "${discordUsername}" copied. You can now contact the admin.`);
}

// Show rules modal
function showRules() {
    document.getElementById('rulesModal').style.display = 'block';
}

// Close modal
function closeModal() {
    document.getElementById('rulesModal').style.display = 'none';
}

// Format date
function formatDate(dateString, short = false) {
    const date = new Date(dateString);
    if (short) {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Show error on input
function showError(input, message) {
    clearError(input);
    const error = document.createElement('div');
    error.className = 'input-error';
    error.textContent = message;
    input.parentNode.appendChild(error);
    input.classList.add('error');
}

// Clear error from input
function clearError(input) {
    const error = input.parentNode.querySelector('.input-error');
    if (error) {
        error.remove();
    }
    input.classList.remove('error');
}

// ==================== INITIALIZATION ====================

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize storage
    initializeStorage();
    
    // Update stats on main page
    updateStats();
    
    // Initialize application form
    initializeApplicationForm();
    
    // Initialize status check
    initializeStatusCheck();
    
    // Initialize admin system
    initializeAdminSystem();
    
    // Update stats every minute
    setInterval(updateStats, 60000);
    
    // Close modals when clicking outside
    window.onclick = function(event) {
        const rulesModal = document.getElementById('rulesModal');
        const appModal = document.getElementById('applicationModal');
        
        if (event.target === rulesModal) {
            closeModal();
        }
        if (event.target === appModal) {
            closeAppModal();
        }
    };
    
    // Mobile menu toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function() {
            document.querySelector('.nav-links').classList.toggle('show');
        });
    }
});

// Make functions available globally
window.copyToClipboard = copyToClipboard;
window.contactAdmin = contactAdmin;
window.showRules = showRules;
window.closeModal = closeModal;
window.viewApplication = viewApplication;
window.quickAction = quickAction;
window.updateApplicationStatus = updateApplicationStatus;
window.closeAppModal = closeAppModal;
window.saveAdminMessage = saveAdminMessage;
window.checkApplicationStatus = checkApplicationStatus;