// Global state
let currentUser = null; // 'student' or 'teacher'
let currentSection = 'overview';

// Data storage
let assignments = JSON.parse(localStorage.getItem('assignments')) || [];
let submissions = JSON.parse(localStorage.getItem('submissions')) || [];
let grades = JSON.parse(localStorage.getItem('grades')) || [];

// DOM Elements
const loginPage = document.getElementById('login-page');
const dashboardApp = document.getElementById('dashboard-app');
const sidebar = document.getElementById('sidebar');
const mobileOverlay = document.getElementById('mobile-overlay');
const pageTitle = document.getElementById('page-title');
const userAvatar = document.getElementById('user-avatar');
const userName = document.getElementById('user-name');

// Login handling
document.querySelectorAll('.role-card').forEach(card => {
    card.addEventListener('click', function () {
        document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
        this.classList.add('selected');
        const role = this.dataset.role;
        document.getElementById('selected-role').textContent =
            role.charAt(0).toUpperCase() + role.slice(1);
    });
});

document.getElementById('login-btn').addEventListener('click', function () {
    const selectedRole = document.querySelector('.role-card.selected');
    if (!selectedRole) {
        alert('Please select a role');
        return;
    }

    currentUser = selectedRole.dataset.role;
    loginPage.classList.add('hidden');
    dashboardApp.classList.remove('hidden');

    userAvatar.textContent = currentUser === 'student' ? 'S' : 'T';
    userName.textContent = currentUser === 'student' ? 'Student' : 'Teacher';

    // Show teacher-only buttons and sections
    document.getElementById('create-assignment-btn').style.display =
        currentUser === 'teacher' ? 'inline-flex' : 'none';

    document.getElementById('grading-interface').style.display =
        currentUser === 'teacher' ? 'block' : 'none';

    document.getElementById('assignments-title').textContent =
        currentUser === 'teacher' ? 'All Assignments' : 'My Assignments';
    document.getElementById('submissions-title').textContent =
        currentUser === 'teacher' ? 'All Submissions' : 'My Submissions';

    showSection('overview');
});

// Navigation
document.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', function () {
        showSection(this.dataset.section);
        closeMobileMenu();
    });
});

function showSection(section) {
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    document.querySelector(`.nav-item[data-section="${section}"]`).classList.add('active');

    document.querySelectorAll('[id$="-section"]').forEach(sec => sec.classList.add('hidden'));
    document.getElementById(`${section}-section`).classList.remove('hidden');

    const titles = {
        overview: 'Overview',
        assignments: currentUser === 'teacher' ? 'Manage Assignments' : 'My Assignments',
        submissions: currentUser === 'teacher' ? 'All Submissions' : 'My Submissions',
        grades: 'Grades & Feedback'
    };
    pageTitle.textContent = titles[section];

    currentSection = section;

    if (section === 'overview') loadOverview();
    if (section === 'assignments') loadAssignments();
    if (section === 'submissions') loadSubmissions();
    if (section === 'grades') loadGrades();
}

// Mobile menu
function toggleMobileMenu() {
    sidebar.classList.add('mobile-open');
    mobileOverlay.classList.add('active');
}

function closeMobileMenu() {
    sidebar.classList.remove('mobile-open');
    mobileOverlay.classList.remove('active');
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null;
        dashboardApp.classList.add('hidden');
        loginPage.classList.remove('hidden');
        document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
        document.querySelector('.role-card[data-role="student"]').classList.add('selected');
        closeMobileMenu();
    }
}

// Overview - FIXED pending count calculation
function loadOverview() {
    const totalAssignments = assignments.length;

    if (currentUser === 'student') {
        const studentSubmissions = submissions.filter(s => s.student === 'Student1');
        const submittedCount = studentSubmissions.length;

        // Set of assignment titles the student has submitted
        const submittedTitles = new Set(studentSubmissions.map(s => s.assignmentId));

        // Pending = assignments without a submission from this student
        const pending = assignments.filter(ass => !submittedTitles.has(ass.title)).length;

        // Graded = how many of the student's submitted assignments have grades
        const gradedCount = grades.filter(g => submittedTitles.has(g.assignment)).length;

        document.getElementById('total-assignments').textContent = totalAssignments;
        document.getElementById('submitted-count').textContent = submittedCount;
        document.getElementById('pending-count').textContent = pending;
        document.getElementById('graded-count').textContent = gradedCount;
    } else {
        // Teacher view
        document.getElementById('total-assignments').textContent = totalAssignments;
        document.getElementById('submitted-count').textContent = submissions.length;
        document.getElementById('pending-count').textContent = submissions.length - grades.length;
        document.getElementById('graded-count').textContent = grades.length;
    }
}

// Assignments
function loadAssignments() {
    const container = document.getElementById('assignments-list');
    container.innerHTML = '';

    if (assignments.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:var(--gray-600);padding:2rem;">No assignments yet</p>';
        return;
    }

    assignments.forEach(ass => {
        const div = document.createElement('div');
        div.style.cssText = 'padding:1rem;border:1px solid var(--gray-200);border-radius:8px;margin-bottom:1rem;background:white;';

        if (currentUser === 'student') {
            const isSubmitted = submissions.some(s => s.assignmentId === ass.title && s.student === 'Student1');

            div.innerHTML = `
                <h4>${ass.title}</h4>
                <p>${ass.description || 'No description'}</p>
                <p><strong>Due:</strong> ${new Date(ass.deadline).toDateString()}</p>
                ${!isSubmitted
                    ? `<button class="btn btn-primary btn-sm" onclick="submitForAssignment('${ass.title.replace(/'/g, "\\'")}')">Submit</button>`
                    : '<span class="badge badge-success">Submitted</span>'
                }
            `;
        } else {
            // Teacher view
            div.innerHTML = `
                <h4>${ass.title}</h4>
                <p>${ass.description || 'No description'}</p>
                <p><strong>Due:</strong> ${new Date(ass.deadline).toDateString()}</p>
            `;
        }
        container.appendChild(div);
    });
}

// Teacher: Create Assignment
function showCreateAssignment() {
    document.querySelector('#assignments-section .section-card').classList.add('hidden');
    document.getElementById('create-assignment-form').classList.remove('hidden');
}

function cancelCreateAssignment() {
    document.getElementById('create-assignment-form').classList.add('hidden');
    document.querySelector('#assignments-section .section-card').classList.remove('hidden');
    document.getElementById('teacher-upload-form').reset();
}

function uploadAssignment() {
    if (currentUser !== 'teacher') return;

    const title = document.getElementById('assignment-title').value.trim();
    const deadline = document.getElementById('deadline').value;
    const description = document.getElementById('description').value.trim();

    if (!title || !deadline) {
        alert('Title and deadline are required');
        return;
    }

    assignments.push({
        title,
        description,
        deadline
    });

    localStorage.setItem('assignments', JSON.stringify(assignments));
    alert('Assignment created successfully!');
    cancelCreateAssignment();
    loadAssignments();
    loadOverview();
}

// Student: Submit Assignment
function submitForAssignment(assignmentTitle) {
    if (currentUser !== 'student') return;

    showSection('submissions');

    setTimeout(() => {
        document.getElementById('assignment-id').value = assignmentTitle;
        document.querySelector('#submissions-section .section-card').classList.add('hidden');
        document.getElementById('submit-assignment-form').classList.remove('hidden');
    }, 100);
}

function cancelSubmitAssignment() {
    document.getElementById('submit-assignment-form').classList.add('hidden');
    document.querySelector('#submissions-section .section-card').classList.remove('hidden');
    document.getElementById('student-submit-form').reset();
    document.getElementById('file-name').textContent = 'Choose a file...';
}

function submitAssignment() {
    if (currentUser !== 'student') return;

    const assignmentId = document.getElementById('assignment-id').value.trim();
    const file = document.getElementById('file-upload').files[0];

    if (!assignmentId || !file) {
        alert('Assignment ID and file are required');
        return;
    }

    submissions.push({
        student: 'Student1',
        assignmentId,
        fileName: file.name,
        submittedAt: new Date().toISOString()
    });

    localStorage.setItem('submissions', JSON.stringify(submissions));
    alert('Assignment submitted successfully!');
    cancelSubmitAssignment();

    // Refresh everything needed
    loadSubmissions();
    loadAssignments();   // updates the "Submitted" badge
    loadOverview();      // <-- now correctly updates Pending count
}

// File label update
document.getElementById('file-upload').addEventListener('change', function () {
    document.getElementById('file-name').textContent = this.files[0]?.name || 'Choose a file...';
});

// Submissions List
function loadSubmissions() {
    const table = document.getElementById('submissions-table');
    table.innerHTML = '';

    const userSubs = currentUser === 'student'
        ? submissions.filter(s => s.student === 'Student1')
        : submissions;

    if (userSubs.length === 0) {
        table.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--gray-600);">No submissions yet</td></tr>';
        return;
    }

    userSubs.forEach(sub => {
        table.innerHTML += `
            <tr>
                <td>${sub.assignmentId}</td>
                <td>${sub.fileName}</td>
                <td>${new Date(sub.submittedAt).toLocaleString()}</td>
                <td><span class="badge badge-success">Submitted</span></td>
            </tr>
        `;
    });
}

// Grades & Teacher Grading
function loadGrades() {
    if (currentUser === 'teacher') {
        // Hide student grades table, show teacher grading interface
        document.querySelector('#grades-section .section-card').classList.add('hidden');
        document.getElementById('grading-interface').classList.remove('hidden');
        loadTeacherGrading();
        return;
    }

    // Student view
    document.getElementById('grading-interface').classList.add('hidden');
    document.querySelector('#grades-section .section-card').classList.remove('hidden');

    const table = document.getElementById('grades-table');
    table.innerHTML = '';

    if (grades.length === 0) {
        table.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--gray-600);">No grades yet</td></tr>';
        return;
    }

    grades.forEach(g => {
        table.innerHTML += `
            <tr>
                <td>${g.assignment}</td>
                <td>${g.grade}</td>
                <td>${g.feedback || 'No feedback provided'}</td>
                <td>${new Date(g.gradedAt).toDateString()}</td>
            </tr>
        `;
    });
}

function loadTeacherGrading() {
    const table = document.getElementById('teacher-submissions-table');
    table.innerHTML = '';

    if (submissions.length === 0) {
        table.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--gray-600);">No pending submissions to grade</td></tr>';
        return;
    }

    submissions.forEach((sub, index) => {
        table.innerHTML += `
            <tr>
                <td>${sub.student || 'Student1'}</td>
                <td>${sub.assignmentId}</td>
                <td>${sub.fileName}</td>
                <td><input type="text" id="grade-${index}" placeholder="e.g. A+" style="width:100%;padding:0.5rem;border:1px solid var(--gray-300);border-radius:4px;"></td>
                <td><textarea id="feedback-${index}" rows="2" style="width:100%;padding:0.5rem;border:1px solid var(--gray-300);border-radius:4px;"></textarea></td>
                <td><button class="btn btn-success btn-sm" onclick="saveGrade(${index})">Save</button></td>
            </tr>
        `;
    });
}

function saveGrade(index) {
    if (currentUser !== 'teacher') return;

    const gradeInput = document.getElementById(`grade-${index}`);
    const feedbackInput = document.getElementById(`feedback-${index}`);

    const grade = gradeInput.value.trim();
    const feedback = feedbackInput.value.trim();

    if (!grade || !feedback) {
        alert('Please enter both grade and feedback');
        return;
    }

    grades.push({
        assignment: submissions[index].assignmentId,
        student: submissions[index].student || 'Student1',
        grade,
        feedback,
        gradedAt: new Date().toISOString()
    });

    // Remove from pending submissions
    submissions.splice(index, 1);

    localStorage.setItem('grades', JSON.stringify(grades));
    localStorage.setItem('submissions', JSON.stringify(submissions));

    alert('Grade saved successfully!');
    loadTeacherGrading();
    loadOverview();
    if (currentSection === 'submissions') loadSubmissions();
}

// Initialize default selection
document.querySelector('.role-card[data-role="student"]').classList.add('selected');