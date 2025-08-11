// Öğrenci Takip Sistemi - Ana JavaScript Dosyası

class StudentTrackingSystem {
    constructor() {
        this.students = JSON.parse(localStorage.getItem('students')) || [];
        this.grades = JSON.parse(localStorage.getItem('grades')) || [];
        this.attendance = JSON.parse(localStorage.getItem('attendance')) || {};
        this.hourlyAttendance = JSON.parse(localStorage.getItem('hourlyAttendance')) || {};
        this.currentDate = new Date();
        this.currentEditingId = null;
        this.selectedHour = null;
        this.selectedDateForHourly = null;
        this.selectedClassForHourly = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDashboard();
        this.renderStudentTable();
        this.renderGradeTable();
        this.renderAttendanceCalendar();
        this.renderAttendanceTable();
        this.populateStudentSelects();
        
        // Demo veriler ekle (eğer hiç veri yoksa)
        if (this.students.length === 0) {
            this.addDemoData();
        }
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchSection(e.target.dataset.section);
            });
        });

        // Student Modal
        document.getElementById('addStudentBtn').addEventListener('click', () => {
            this.openStudentModal();
        });

        document.getElementById('studentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveStudent();
        });

        document.getElementById('cancelStudent').addEventListener('click', () => {
            this.closeStudentModal();
        });

        // Grade Modal
        document.getElementById('addGradeBtn').addEventListener('click', () => {
            this.openGradeModal();
        });

        document.getElementById('gradeForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveGrade();
        });

        document.getElementById('cancelGrade').addEventListener('click', () => {
            this.closeGradeModal();
        });

        // Filters
        document.getElementById('studentFilter').addEventListener('change', () => {
            this.renderGradeTable();
        });

        document.getElementById('subjectFilter').addEventListener('change', () => {
            this.renderGradeTable();
        });

        // Attendance Filters
        document.getElementById('classFilter').addEventListener('change', () => {
            this.renderAttendanceTable();
        });

        document.getElementById('studentTypeFilter').addEventListener('change', () => {
            this.renderAttendanceTable();
        });

        document.getElementById('statusFilter').addEventListener('change', () => {
            this.renderAttendanceTable();
        });

        // Hourly Attendance
        document.getElementById('selectedDate').addEventListener('change', () => {
            this.selectedDateForHourly = document.getElementById('selectedDate').value;
        });

        document.getElementById('selectedClass').addEventListener('change', () => {
            this.selectedClassForHourly = document.getElementById('selectedClass').value;
        });

        document.getElementById('loadHourlyAttendance').addEventListener('click', () => {
            this.loadHourlyAttendance();
        });

        // Set default date to today
        document.getElementById('selectedDate').value = new Date().toISOString().split('T')[0];
        this.selectedDateForHourly = document.getElementById('selectedDate').value;

        // Attendance Calendar
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderAttendanceCalendar();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderAttendanceCalendar();
        });

        document.getElementById('markAttendanceBtn').addEventListener('click', () => {
            this.markTodayAttendance();
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    switchSection(sectionName) {
        // Update active nav button
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Update active section
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionName).classList.add('active');

        // Update content based on section
        if (sectionName === 'dashboard') {
            this.updateDashboard();
        } else if (sectionName === 'grades') {
            this.renderGradeTable();
        } else if (sectionName === 'attendance') {
            this.renderAttendanceCalendar();
            this.renderAttendanceTable();
            this.renderAttendanceSummary();
        }
    }

    // Student Management
    openStudentModal(student = null) {
        const modal = document.getElementById('studentModal');
        const title = document.getElementById('studentModalTitle');
        const form = document.getElementById('studentForm');
        
        if (student) {
            title.textContent = 'Öğrenci Düzenle';
            this.populateStudentForm(student);
            this.currentEditingId = student.id;
        } else {
            title.textContent = 'Yeni Öğrenci Ekle';
            form.reset();
            this.currentEditingId = null;
        }
        
        modal.style.display = 'block';
    }

    closeStudentModal() {
        document.getElementById('studentModal').style.display = 'none';
        document.getElementById('studentForm').reset();
        this.currentEditingId = null;
    }

    populateStudentForm(student) {
        document.getElementById('studentNo').value = student.studentNo;
        document.getElementById('firstName').value = student.firstName;
        document.getElementById('lastName').value = student.lastName;
        document.getElementById('studentType').value = student.studentType || 'normal';
        document.getElementById('class').value = student.class;
        document.getElementById('weeklyHours').value = student.weeklyHours || '';
        document.getElementById('educationStatus').value = student.educationStatus || 'active';
        document.getElementById('email').value = student.email || '';
        document.getElementById('phone').value = student.phone || '';
        document.getElementById('birthDate').value = student.birthDate || '';
        
        // Toggle special education fields
        if (student.studentType === 'special') {
            document.getElementById('weeklyHoursGroup').style.display = 'block';
            document.getElementById('weeklyHours').required = true;
        }
    }

    saveStudent() {
        const formData = new FormData(document.getElementById('studentForm'));
        const studentData = Object.fromEntries(formData);
        
        if (this.currentEditingId) {
            // Edit existing student
            const index = this.students.findIndex(s => s.id === this.currentEditingId);
            if (index !== -1) {
                this.students[index] = { ...this.students[index], ...studentData };
                this.addActivity(`${studentData.firstName} ${studentData.lastName} öğrenci bilgileri güncellendi`);
            }
        } else {
            // Add new student
            const student = {
                id: Date.now().toString(),
                ...studentData,
                createdAt: new Date().toISOString()
            };
            this.students.push(student);
            this.addActivity(`${studentData.firstName} ${studentData.lastName} sisteme eklendi`);
        }
        
        this.saveToLocalStorage();
        this.renderStudentTable();
        this.populateStudentSelects();
        this.updateDashboard();
        this.closeStudentModal();
    }

    deleteStudent(id) {
        if (confirm('Bu öğrenciyi silmek istediğinizden emin misiniz?')) {
            const student = this.students.find(s => s.id === id);
            this.students = this.students.filter(s => s.id !== id);
            this.grades = this.grades.filter(g => g.studentId !== id);
            
            if (student) {
                this.addActivity(`${student.firstName} ${student.lastName} sistemden silindi`);
            }
            
            this.saveToLocalStorage();
            this.renderStudentTable();
            this.renderGradeTable();
            this.populateStudentSelects();
            this.renderAttendanceTable();
            this.updateDashboard();
        }
    }

    renderStudentTable() {
        const tbody = document.getElementById('studentTableBody');
        tbody.innerHTML = '';

        this.students.forEach(student => {
            const studentTypeBadge = this.getStudentTypeBadge(student.studentType || 'normal');
            const statusBadge = this.getEducationStatusBadge(student.educationStatus || 'active');
            const weeklyHours = student.studentType === 'special' ? student.weeklyHours || '-' : 'Standart';
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.studentNo}</td>
                <td>${student.firstName} ${student.lastName}</td>
                <td>${studentTypeBadge}</td>
                <td>${student.class}</td>
                <td><span class="weekly-hours-badge">${weeklyHours}</span></td>
                <td>${statusBadge}</td>
                <td>${student.email || '-'}</td>
                <td>${student.phone || '-'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-edit" onclick="system.openStudentModal(${JSON.stringify(student).replace(/"/g, '&quot;')})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger" onclick="system.deleteStudent('${student.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // Grade Management
    openGradeModal(grade = null) {
        const modal = document.getElementById('gradeModal');
        const title = document.getElementById('gradeModalTitle');
        const form = document.getElementById('gradeForm');
        
        if (grade) {
            title.textContent = 'Not Düzenle';
            this.populateGradeForm(grade);
            this.currentEditingId = grade.id;
        } else {
            title.textContent = 'Yeni Not Ekle';
            form.reset();
            document.getElementById('gradeDate').value = new Date().toISOString().split('T')[0];
            this.currentEditingId = null;
        }
        
        modal.style.display = 'block';
    }

    closeGradeModal() {
        document.getElementById('gradeModal').style.display = 'none';
        document.getElementById('gradeForm').reset();
        this.currentEditingId = null;
    }

    populateGradeForm(grade) {
        document.getElementById('gradeStudent').value = grade.studentId;
        document.getElementById('subject').value = grade.subject;
        document.getElementById('examType').value = grade.examType;
        document.getElementById('grade').value = grade.grade;
        document.getElementById('gradeDate').value = grade.date;
    }

    saveGrade() {
        const formData = new FormData(document.getElementById('gradeForm'));
        const gradeData = Object.fromEntries(formData);
        
        const student = this.students.find(s => s.id === gradeData.gradeStudent);
        if (!student) return;

        if (this.currentEditingId) {
            // Edit existing grade
            const index = this.grades.findIndex(g => g.id === this.currentEditingId);
            if (index !== -1) {
                this.grades[index] = { 
                    ...this.grades[index], 
                    studentId: gradeData.gradeStudent,
                    subject: gradeData.subject,
                    examType: gradeData.examType,
                    grade: parseInt(gradeData.grade),
                    date: gradeData.gradeDate
                };
                this.addActivity(`${student.firstName} ${student.lastName} - ${gradeData.subject} notu güncellendi`);
            }
        } else {
            // Add new grade
            const grade = {
                id: Date.now().toString(),
                studentId: gradeData.gradeStudent,
                subject: gradeData.subject,
                examType: gradeData.examType,
                grade: parseInt(gradeData.grade),
                date: gradeData.gradeDate,
                createdAt: new Date().toISOString()
            };
            this.grades.push(grade);
            this.addActivity(`${student.firstName} ${student.lastName} - ${gradeData.subject} notu eklendi: ${gradeData.grade}`);
        }
        
        this.saveToLocalStorage();
        this.renderGradeTable();
        this.updateDashboard();
        this.closeGradeModal();
    }

    deleteGrade(id) {
        if (confirm('Bu notu silmek istediğinizden emin misiniz?')) {
            const grade = this.grades.find(g => g.id === id);
            const student = this.students.find(s => s.id === grade?.studentId);
            
            this.grades = this.grades.filter(g => g.id !== id);
            
            if (grade && student) {
                this.addActivity(`${student.firstName} ${student.lastName} - ${grade.subject} notu silindi`);
            }
            
            this.saveToLocalStorage();
            this.renderGradeTable();
            this.updateDashboard();
        }
    }

    renderGradeTable() {
        const tbody = document.getElementById('gradeTableBody');
        const studentFilter = document.getElementById('studentFilter').value;
        const subjectFilter = document.getElementById('subjectFilter').value;
        
        tbody.innerHTML = '';

        let filteredGrades = this.grades;
        
        if (studentFilter) {
            filteredGrades = filteredGrades.filter(g => g.studentId === studentFilter);
        }
        
        if (subjectFilter) {
            filteredGrades = filteredGrades.filter(g => g.subject === subjectFilter);
        }

        filteredGrades.forEach(grade => {
            const student = this.students.find(s => s.id === grade.studentId);
            if (!student) return;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.firstName} ${student.lastName}</td>
                <td>${grade.subject}</td>
                <td>${grade.examType}</td>
                <td><span style="font-weight: bold; color: ${this.getGradeColor(grade.grade)}">${grade.grade}</span></td>
                <td>${new Date(grade.date).toLocaleDateString('tr-TR')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-edit" onclick="system.openGradeModal(${JSON.stringify(grade).replace(/"/g, '&quot;')})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger" onclick="system.deleteGrade('${grade.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    getGradeColor(grade) {
        if (grade >= 85) return '#10b981';
        if (grade >= 70) return '#f59e0b';
        if (grade >= 50) return '#ef4444';
        return '#dc2626';
    }

    getStudentTypeBadge(type) {
        const badges = {
            'normal': '<span class="student-type-badge student-type-normal">Normal</span>',
            'special': '<span class="student-type-badge student-type-special">Özel</span>'
        };
        return badges[type] || badges['normal'];
    }

    getEducationStatusBadge(status) {
        const badges = {
            'active': '<span class="education-status-badge status-active">Aktif</span>',
            'inactive': '<span class="education-status-badge status-inactive">Pasif</span>',
            'suspended': '<span class="education-status-badge status-suspended">Durduruldu</span>'
        };
        return badges[status] || badges['active'];
    }

    populateStudentSelects() {
        const selects = [
            document.getElementById('studentFilter'),
            document.getElementById('gradeStudent')
        ];

        selects.forEach(select => {
            const currentValue = select.value;
            const isFilter = select.id === 'studentFilter';
            
            // Clear existing options except the first one for filters
            if (isFilter) {
                select.innerHTML = '<option value="">Tüm Öğrenciler</option>';
            } else {
                select.innerHTML = '<option value="">Öğrenci Seçin</option>';
            }

            this.students.forEach(student => {
                const option = document.createElement('option');
                option.value = student.id;
                option.textContent = `${student.firstName} ${student.lastName} (${student.class})`;
                select.appendChild(option);
            });

            select.value = currentValue;
        });
    }

    // Attendance Management
    renderAttendanceTable() {
        const tbody = document.getElementById('attendanceTableBody');
        const classFilter = document.getElementById('classFilter').value;
        const typeFilter = document.getElementById('studentTypeFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;
        
        tbody.innerHTML = '';

        let filteredStudents = this.students;
        
        if (classFilter) {
            filteredStudents = filteredStudents.filter(s => s.class === classFilter);
        }
        
        if (typeFilter) {
            filteredStudents = filteredStudents.filter(s => (s.studentType || 'normal') === typeFilter);
        }
        
        if (statusFilter) {
            filteredStudents = filteredStudents.filter(s => (s.educationStatus || 'active') === statusFilter);
        }

        filteredStudents.forEach(student => {
            const studentTypeBadge = this.getStudentTypeBadge(student.studentType || 'normal');
            const statusBadge = this.getEducationStatusBadge(student.educationStatus || 'active');
            const weeklyHours = student.studentType === 'special' ? student.weeklyHours || '-' : 'Standart';
            
            const todayAttendance = this.getTodayAttendance(student.id);
            const weeklyAttendance = this.getWeeklyAttendance(student.id);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.studentNo}</td>
                <td>${student.firstName} ${student.lastName}</td>
                <td>${studentTypeBadge}</td>
                <td>${student.class}</td>
                <td><span class="weekly-hours-badge">${weeklyHours}</span></td>
                <td>${statusBadge}</td>
                <td>
                    <div class="attendance-status">
                        <span class="attendance-indicator ${todayAttendance.class}"></span>
                        ${todayAttendance.text}
                    </div>
                </td>
                <td>${weeklyAttendance}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-edit" onclick="system.toggleStudentAttendance('${student.id}')">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-secondary" onclick="system.viewStudentDetails('${student.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    getTodayAttendance(studentId) {
        const today = new Date().toISOString().split('T')[0];
        const status = this.attendance[today]?.[studentId];
        
        if (status === 'present') {
            return { text: 'Var', class: 'attendance-present' };
        } else if (status === 'absent') {
            return { text: 'Yok', class: 'attendance-absent' };
        } else {
            return { text: 'Belirsiz', class: 'attendance-unknown' };
        }
    }

    getWeeklyAttendance(studentId) {
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday
        
        let present = 0;
        let total = 0;
        
        for (let i = 0; i < 5; i++) { // Monday to Friday
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            const dateKey = date.toISOString().split('T')[0];
            
            if (this.attendance[dateKey]?.[studentId]) {
                total++;
                if (this.attendance[dateKey][studentId] === 'present') {
                    present++;
                }
            }
        }
        
        return total > 0 ? `${present}/${total}` : '0/0';
    }

    toggleStudentAttendance(studentId) {
        const today = new Date().toISOString().split('T')[0];
        if (!this.attendance[today]) {
            this.attendance[today] = {};
        }
        
        const current = this.attendance[today][studentId] || 'present';
        this.attendance[today][studentId] = current === 'present' ? 'absent' : 'present';
        
        const student = this.students.find(s => s.id === studentId);
        if (student) {
            const status = this.attendance[today][studentId] === 'present' ? 'var' : 'yok';
            this.addActivity(`${student.firstName} ${student.lastName} - Bugün: ${status}`);
        }
        
        this.saveToLocalStorage();
        this.renderAttendanceTable();
        this.updateDashboard();
    }

    viewStudentDetails(studentId) {
        const student = this.students.find(s => s.id === studentId);
        if (student) {
            const stats = this.getStudentAttendanceStats(studentId);
            alert(`${student.firstName} ${student.lastName}\n\nDevam İstatistikleri:\nVar: ${stats.present} gün\nYok: ${stats.absent} gün\nDevam Oranı: ${stats.rate}%`);
        }
    }

    // Hourly Attendance Management
    loadHourlyAttendance() {
        if (!this.selectedDateForHourly || !this.selectedClassForHourly) {
            alert('Lütfen tarih ve sınıf seçin!');
            return;
        }

        document.getElementById('hourlyAttendanceTable').style.display = 'block';
        document.getElementById('selectedDateDisplay').textContent = 
            `${this.selectedClassForHourly} - ${new Date(this.selectedDateForHourly).toLocaleDateString('tr-TR')}`;

        this.setupTimeSlotButtons();
        this.renderHourlyAttendanceTable();
    }

    setupTimeSlotButtons() {
        const buttons = document.querySelectorAll('.time-slot-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Remove active class from all buttons
                buttons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                e.target.classList.add('active');
                
                this.selectedHour = e.target.dataset.hour;
                document.getElementById('selectedHourHeader').textContent = 
                    `${this.selectedHour}. Saat`;
                
                this.renderHourlyAttendanceTable();
            });
        });
    }

    renderHourlyAttendanceTable() {
        if (!this.selectedHour) {
            document.getElementById('hourlyAttendanceBody').innerHTML = 
                '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #718096;">Ders saati seçin</td></tr>';
            return;
        }

        const tbody = document.getElementById('hourlyAttendanceBody');
        tbody.innerHTML = '';

        const classStudents = this.students.filter(s => s.class === this.selectedClassForHourly);
        
        if (classStudents.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #718096;">Bu sınıfta öğrenci bulunamadı</td></tr>';
            return;
        }

        classStudents.forEach(student => {
            const studentTypeBadge = this.getStudentTypeBadge(student.studentType || 'normal');
            const weeklyHours = student.studentType === 'special' ? student.weeklyHours || '-' : 'Standart';
            const hourlyStatus = this.getHourlyAttendanceStatus(student.id);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.studentNo}</td>
                <td>${student.firstName} ${student.lastName}</td>
                <td>${studentTypeBadge}</td>
                <td><span class="weekly-hours-badge">${weeklyHours}</span></td>
                <td>
                    <div class="attendance-status-hourly">
                        ${this.renderAttendanceButtons(student.id, hourlyStatus)}
                    </div>
                </td>
                <td>
                    <button class="btn btn-secondary" onclick="system.viewHourlyHistory('${student.id}')">
                        <i class="fas fa-history"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });

        this.updateHourlySummary();
    }

    getHourlyAttendanceStatus(studentId) {
        const dateKey = this.selectedDateForHourly;
        const hourKey = `hour_${this.selectedHour}`;
        
        if (!this.hourlyAttendance[dateKey]) {
            this.hourlyAttendance[dateKey] = {};
        }
        
        if (!this.hourlyAttendance[dateKey][hourKey]) {
            this.hourlyAttendance[dateKey][hourKey] = {};
        }
        
        return this.hourlyAttendance[dateKey][hourKey][studentId] || null;
    }

    renderAttendanceButtons(studentId, currentStatus) {
        const student = this.students.find(s => s.id === studentId);
        const isScheduled = this.isStudentScheduledForHour(student);
        
        if (!isScheduled) {
            return '<button class="attendance-btn not-scheduled">Program Yok</button>';
        }

        const statuses = [
            { value: 'present', label: 'Var', class: 'present' },
            { value: 'absent', label: 'Yok', class: 'absent' },
            { value: 'excused', label: 'Mazeret', class: 'excused' }
        ];

        return statuses.map(status => {
            const isActive = currentStatus === status.value;
            const activeClass = isActive ? status.class : '';
            return `<button class="attendance-btn ${activeClass}" 
                        onclick="system.setHourlyAttendance('${studentId}', '${status.value}')" 
                        ${isActive ? 'style="font-weight: bold;"' : ''}>
                        ${status.label}
                    </button>`;
        }).join('');
    }

    isStudentScheduledForHour(student) {
        // Normal öğrenciler tüm saatlerde programlı
        if (student.studentType !== 'special') {
            return true;
        }
        
        // Özel öğrenciler için haftalık saat kontrolü
        const weeklyHours = parseInt(student.weeklyHours) || 0;
        const currentHour = parseInt(this.selectedHour);
        
        // Basit kontrol: özel öğrenciler sadece ilk N saatte programlı
        return currentHour <= weeklyHours;
    }

    setHourlyAttendance(studentId, status) {
        const dateKey = this.selectedDateForHourly;
        const hourKey = `hour_${this.selectedHour}`;
        
        if (!this.hourlyAttendance[dateKey]) {
            this.hourlyAttendance[dateKey] = {};
        }
        
        if (!this.hourlyAttendance[dateKey][hourKey]) {
            this.hourlyAttendance[dateKey][hourKey] = {};
        }
        
        this.hourlyAttendance[dateKey][hourKey][studentId] = status;
        
        const student = this.students.find(s => s.id === studentId);
        if (student) {
            const statusText = status === 'present' ? 'var' : status === 'absent' ? 'yok' : 'mazeretti';
            this.addActivity(`${student.firstName} ${student.lastName} - ${this.selectedHour}. saat: ${statusText}`);
        }
        
        this.saveToLocalStorage();
        this.renderHourlyAttendanceTable();
    }

    updateHourlySummary() {
        if (!this.selectedHour) return;

        const dateKey = this.selectedDateForHourly;
        const hourKey = `hour_${this.selectedHour}`;
        const hourData = this.hourlyAttendance[dateKey]?.[hourKey] || {};
        
        let presentCount = 0;
        let absentCount = 0;
        let excusedCount = 0;
        
        Object.values(hourData).forEach(status => {
            if (status === 'present') presentCount++;
            else if (status === 'absent') absentCount++;
            else if (status === 'excused') excusedCount++;
        });
        
        document.getElementById('presentCount').textContent = presentCount;
        document.getElementById('absentCount').textContent = absentCount;
        document.getElementById('excusedCount').textContent = excusedCount;
    }

    viewHourlyHistory(studentId) {
        const student = this.students.find(s => s.id === studentId);
        if (!student) return;

        const dateKey = this.selectedDateForHourly;
        const dayData = this.hourlyAttendance[dateKey] || {};
        
        let history = `${student.firstName} ${student.lastName}\n`;
        history += `Tarih: ${new Date(this.selectedDateForHourly).toLocaleDateString('tr-TR')}\n\n`;
        
        for (let hour = 1; hour <= 8; hour++) {
            const hourKey = `hour_${hour}`;
            const status = dayData[hourKey]?.[studentId];
            const isScheduled = hour <= (student.studentType === 'special' ? parseInt(student.weeklyHours) || 0 : 8);
            
            if (isScheduled) {
                const statusText = status === 'present' ? 'Var' : 
                                 status === 'absent' ? 'Yok' : 
                                 status === 'excused' ? 'Mazeret' : 'Belirsiz';
                history += `${hour}. Saat: ${statusText}\n`;
            } else {
                history += `${hour}. Saat: Program Yok\n`;
            }
        }
        
        alert(history);
    }

    renderAttendanceCalendar() {
        const calendar = document.getElementById('attendanceCalendar');
        const monthHeader = document.getElementById('currentMonth');
        
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        monthHeader.textContent = new Date(year, month).toLocaleDateString('tr-TR', { 
            year: 'numeric', 
            month: 'long' 
        });

        calendar.innerHTML = '';

        // Add day headers
        const dayHeaders = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
        dayHeaders.forEach(day => {
            const header = document.createElement('div');
            header.textContent = day;
            header.style.fontWeight = 'bold';
            header.style.textAlign = 'center';
            header.style.padding = '10px';
            header.style.background = '#f8f9fa';
            calendar.appendChild(header);
        });

        // Get first day and number of days in month
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - (firstDay.getDay() + 6) % 7);

        // Generate calendar days
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            dayElement.textContent = date.getDate();
            
            if (date.getMonth() !== month) {
                dayElement.style.opacity = '0.3';
            }
            
            // Check if it's today
            const today = new Date();
            if (date.toDateString() === today.toDateString()) {
                dayElement.classList.add('today');
            }
            
            // Add click event for attendance marking
            dayElement.addEventListener('click', () => {
                if (date.getMonth() === month) {
                    this.toggleDayAttendance(date);
                }
            });
            
            calendar.appendChild(dayElement);
        }

        this.renderAttendanceSummary();
    }

    toggleDayAttendance(date) {
        const dateKey = date.toISOString().split('T')[0];
        if (!this.attendance[dateKey]) {
            this.attendance[dateKey] = {};
        }
        
        // For demo purposes, toggle all students
        this.students.forEach(student => {
            const current = this.attendance[dateKey][student.id] || 'present';
            this.attendance[dateKey][student.id] = current === 'present' ? 'absent' : 'present';
        });
        
        this.saveToLocalStorage();
        this.renderAttendanceCalendar();
        this.addActivity(`${date.toLocaleDateString('tr-TR')} tarihli yoklama güncellendi`);
    }

    markTodayAttendance() {
        const today = new Date().toISOString().split('T')[0];
        if (!this.attendance[today]) {
            this.attendance[today] = {};
        }
        
        // Mark all students as present by default
        this.students.forEach(student => {
            if (!this.attendance[today][student.id]) {
                this.attendance[today][student.id] = 'present';
            }
        });
        
        this.saveToLocalStorage();
        this.renderAttendanceCalendar();
        this.addActivity('Bugünkü yoklama alındı');
    }

    renderAttendanceSummary() {
        const summary = document.getElementById('attendanceSummary');
        summary.innerHTML = '';

        this.students.forEach(student => {
            const studentAttendance = this.getStudentAttendanceStats(student.id);
            
            const item = document.createElement('div');
            item.className = 'summary-item';
            item.innerHTML = `
                <h4>${student.firstName} ${student.lastName}</h4>
                <div class="summary-stats">
                    <span class="present-count">Devam: ${studentAttendance.present}</span>
                    <span class="absent-count">Devamsızlık: ${studentAttendance.absent}</span>
                </div>
                <div style="margin-top: 8px; font-size: 0.9rem; color: #718096;">
                    Devam Oranı: ${studentAttendance.rate}%
                </div>
            `;
            summary.appendChild(item);
        });
    }

    getStudentAttendanceStats(studentId) {
        let present = 0;
        let absent = 0;
        
        Object.values(this.attendance).forEach(dayAttendance => {
            if (dayAttendance[studentId] === 'present') {
                present++;
            } else if (dayAttendance[studentId] === 'absent') {
                absent++;
            }
        });
        
        const total = present + absent;
        const rate = total > 0 ? Math.round((present / total) * 100) : 100;
        
        return { present, absent, rate };
    }

    // Dashboard
    updateDashboard() {
        // Update statistics
        document.getElementById('totalStudents').textContent = this.students.length;
        
        const activeStudents = this.students.filter(s => (s.educationStatus || 'active') === 'active');
        document.getElementById('activeStudents').textContent = activeStudents.length;
        
        const avgGrade = this.calculateAverageGrade();
        document.getElementById('averageGrade').textContent = avgGrade.toFixed(1);
        
        const attendanceRate = this.calculateAttendanceRate();
        document.getElementById('attendanceRate').textContent = `${attendanceRate}%`;
        
        this.renderRecentActivities();
    }

    calculateAverageGrade() {
        if (this.grades.length === 0) return 0;
        const sum = this.grades.reduce((acc, grade) => acc + grade.grade, 0);
        return sum / this.grades.length;
    }

    calculateAttendanceRate() {
        let totalDays = 0;
        let presentDays = 0;
        
        Object.values(this.attendance).forEach(dayAttendance => {
            Object.values(dayAttendance).forEach(status => {
                totalDays++;
                if (status === 'present') {
                    presentDays++;
                }
            });
        });
        
        return totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;
    }

    calculateSuccessRate() {
        if (this.grades.length === 0) return 0;
        const passingGrades = this.grades.filter(grade => grade.grade >= 50);
        return Math.round((passingGrades.length / this.grades.length) * 100);
    }

    renderRecentActivities() {
        const activityList = document.getElementById('activityList');
        const activities = JSON.parse(localStorage.getItem('activities')) || [];
        
        activityList.innerHTML = '';
        
        activities.slice(-10).reverse().forEach(activity => {
            const item = document.createElement('div');
            item.className = 'activity-item';
            item.innerHTML = `
                <div>${activity.message}</div>
                <div class="activity-time">${new Date(activity.timestamp).toLocaleString('tr-TR')}</div>
            `;
            activityList.appendChild(item);
        });
    }

    addActivity(message) {
        const activities = JSON.parse(localStorage.getItem('activities')) || [];
        activities.push({
            message,
            timestamp: new Date().toISOString()
        });
        
        // Keep only last 50 activities
        if (activities.length > 50) {
            activities.splice(0, activities.length - 50);
        }
        
        localStorage.setItem('activities', JSON.stringify(activities));
    }

    // Data Management
    saveToLocalStorage() {
        localStorage.setItem('students', JSON.stringify(this.students));
        localStorage.setItem('grades', JSON.stringify(this.grades));
        localStorage.setItem('attendance', JSON.stringify(this.attendance));
        localStorage.setItem('hourlyAttendance', JSON.stringify(this.hourlyAttendance));
    }

    addDemoData() {
        // Demo öğrenciler
        const demoStudents = [
            {
                id: '1',
                studentNo: '2024001',
                firstName: 'Ahmet',
                lastName: 'Yılmaz',
                studentType: 'normal',
                class: '9-A',
                educationStatus: 'active',
                email: 'ahmet.yilmaz@email.com',
                phone: '0555 123 4567',
                birthDate: '2008-05-15',
                createdAt: new Date().toISOString()
            },
            {
                id: '2',
                studentNo: '2024002',
                firstName: 'Ayşe',
                lastName: 'Demir',
                studentType: 'special',
                class: '9-A',
                weeklyHours: '4',
                educationStatus: 'active',
                email: 'ayse.demir@email.com',
                phone: '0555 234 5678',
                birthDate: '2008-08-22',
                createdAt: new Date().toISOString()
            },
            {
                id: '3',
                studentNo: '2024003',
                firstName: 'Mehmet',
                lastName: 'Kaya',
                studentType: 'special',
                class: '10-B',
                weeklyHours: '2',
                educationStatus: 'active',
                email: 'mehmet.kaya@email.com',
                phone: '0555 345 6789',
                birthDate: '2007-12-10',
                createdAt: new Date().toISOString()
            },
            {
                id: '4',
                studentNo: '2024004',
                firstName: 'Fatma',
                lastName: 'Özkan',
                studentType: 'normal',
                class: '11-A',
                educationStatus: 'inactive',
                email: 'fatma.ozkan@email.com',
                phone: '0555 456 7890',
                birthDate: '2006-03-18',
                createdAt: new Date().toISOString()
            },
            {
                id: '5',
                studentNo: '2024005',
                firstName: 'Ali',
                lastName: 'Çelik',
                studentType: 'special',
                class: '12-B',
                weeklyHours: '6',
                educationStatus: 'active',
                email: 'ali.celik@email.com',
                phone: '0555 567 8901',
                birthDate: '2005-11-07',
                createdAt: new Date().toISOString()
            }
        ];

        // Demo notlar
        const demoGrades = [
            {
                id: '1',
                studentId: '1',
                subject: 'Matematik',
                examType: 'Yazılı',
                grade: 85,
                date: '2024-01-15',
                createdAt: new Date().toISOString()
            },
            {
                id: '2',
                studentId: '1',
                subject: 'Türkçe',
                examType: 'Sözlü',
                grade: 78,
                date: '2024-01-20',
                createdAt: new Date().toISOString()
            },
            {
                id: '3',
                studentId: '2',
                subject: 'Matematik',
                examType: 'Yazılı',
                grade: 92,
                date: '2024-01-15',
                createdAt: new Date().toISOString()
            }
        ];

        this.students = demoStudents;
        this.grades = demoGrades;
        
        // Demo devamsızlık
        const today = new Date();
        for (let i = 0; i < 10; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];
            
            this.attendance[dateKey] = {
                '1': Math.random() > 0.1 ? 'present' : 'absent',
                '2': Math.random() > 0.05 ? 'present' : 'absent',
                '3': Math.random() > 0.15 ? 'present' : 'absent',
                '4': Math.random() > 0.8 ? 'present' : 'absent', // Inactive student - low attendance
                '5': Math.random() > 0.05 ? 'present' : 'absent'
            };
        }

        this.saveToLocalStorage();
        this.addActivity('Demo veriler yüklendi');
        
        // Demo saatlik devamsızlık
        this.addDemoHourlyAttendance();
    }

    addDemoHourlyAttendance() {
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = yesterday.toISOString().split('T')[0];

        // Bugün için demo saatlik veriler
        this.hourlyAttendance[today] = {};
        for (let hour = 1; hour <= 8; hour++) {
            const hourKey = `hour_${hour}`;
            this.hourlyAttendance[today][hourKey] = {
                '1': Math.random() > 0.1 ? 'present' : 'absent', // Normal öğrenci
                '2': hour <= 4 ? (Math.random() > 0.05 ? 'present' : 'absent') : null, // Özel öğrenci - 4 saat
                '3': hour <= 2 ? (Math.random() > 0.1 ? 'present' : 'excused') : null, // Özel öğrenci - 2 saat
                '4': Math.random() > 0.8 ? 'present' : 'absent', // Pasif öğrenci
                '5': hour <= 6 ? (Math.random() > 0.05 ? 'present' : 'absent') : null // Özel öğrenci - 6 saat
            };
        }

        // Dün için demo saatlik veriler
        this.hourlyAttendance[yesterdayKey] = {};
        for (let hour = 1; hour <= 8; hour++) {
            const hourKey = `hour_${hour}`;
            this.hourlyAttendance[yesterdayKey][hourKey] = {
                '1': Math.random() > 0.15 ? 'present' : 'absent',
                '2': hour <= 4 ? (Math.random() > 0.1 ? 'present' : 'absent') : null,
                '3': hour <= 2 ? (Math.random() > 0.05 ? 'present' : 'absent') : null,
                '4': Math.random() > 0.9 ? 'present' : 'absent',
                '5': hour <= 6 ? (Math.random() > 0.1 ? 'present' : 'absent') : null
            };
        }
    }
}

// Sistem başlatma
const system = new StudentTrackingSystem();

// Global erişim için
window.system = system;
