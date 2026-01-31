// ======================================
// SKP TRAVEL - MAIN APPLICATION SCRIPT
// Modern Travel Booking Platform
// ======================================

// ===== App State =====
const AppState = {
    currentPage: 'home',
    isLoggedIn: false,
    selectedDate: null,
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    bookings: [],
    bookedDates: ['2026-02-10', '2026-02-15', '2026-02-20', '2026-03-05']
};

// ===== DOM Elements =====
const DOM = {
    navbar: document.getElementById('navbar'),
    navLinks: document.getElementById('navLinks'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    themeToggle: document.getElementById('themeToggle'),
    mainContent: document.getElementById('mainContent'),
    toastContainer: document.getElementById('toastContainer'),
    loadingOverlay: document.getElementById('loadingOverlay')
};

// ===== Theme Management =====
const ThemeManager = {
    init() {
        const savedTheme = localStorage.getItem('skp-theme') || 'light';
        this.setTheme(savedTheme);
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('skp-theme', theme);
    },

    toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        this.setTheme(current === 'dark' ? 'light' : 'dark');
    }
};

// ===== Toast Notifications =====
const Toast = {
    show(message, type = 'success') {
        const icons = { success: '✅', error: '❌', warning: '⚠️' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
        `;
        DOM.toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    success(message) { this.show(message, 'success'); },
    error(message) { this.show(message, 'error'); },
    warning(message) { this.show(message, 'warning'); }
};

// ===== Navigation =====
const Navigation = {
    init() {
        // Handle all navigation clicks
        document.querySelectorAll('[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.goTo(link.dataset.page);
            });
        });

        // Mobile menu toggle
        DOM.mobileMenuBtn?.addEventListener('click', () => {
            DOM.mobileMenuBtn.classList.toggle('active');
            DOM.navLinks.classList.toggle('active');
        });

        // Theme toggle
        DOM.themeToggle?.addEventListener('click', () => ThemeManager.toggle());

        // Scroll effect on navbar
        window.addEventListener('scroll', () => {
            DOM.navbar?.classList.toggle('scrolled', window.scrollY > 50);
        });
    },

    goTo(page) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

        // Show target page
        const targetPage = document.getElementById(`${page}Page`);
        if (targetPage) {
            targetPage.classList.add('active');
            AppState.currentPage = page;
        }

        // Update nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.page === page);
        });

        // Close mobile menu
        DOM.mobileMenuBtn?.classList.remove('active');
        DOM.navLinks?.classList.remove('active');

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Initialize page-specific features
        if (page === 'book') Calendar.render();
        if (page === 'admin') Admin.checkAuth();
    }
};

// ===== Calendar =====
const Calendar = {
    months: ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'],

    render() {
        const container = document.getElementById('calendarDays');
        const monthLabel = document.getElementById('calendarMonth');
        if (!container || !monthLabel) return;

        monthLabel.textContent = `${this.months[AppState.currentMonth]} ${AppState.currentYear}`;
        container.innerHTML = '';

        const firstDay = new Date(AppState.currentYear, AppState.currentMonth, 1).getDay();
        const daysInMonth = new Date(AppState.currentYear, AppState.currentMonth + 1, 0).getDate();
        const today = new Date();

        // Empty cells before first day
        for (let i = 0; i < firstDay; i++) {
            container.innerHTML += '<div class="calendar-day empty"></div>';
        }

        // Days of month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(AppState.currentYear, AppState.currentMonth, day);
            const dateStr = this.formatDate(date);
            const isPast = date < new Date(today.setHours(0, 0, 0, 0));
            const isBooked = AppState.bookedDates.includes(dateStr);
            const isSelected = AppState.selectedDate === dateStr;

            let className = 'calendar-day';
            if (isPast) className += ' disabled';
            else if (isBooked) className += ' booked';
            else if (isSelected) className += ' selected';
            else className += ' available';

            container.innerHTML += `<div class="${className}" data-date="${dateStr}">${day}</div>`;
        }

        // Add click handlers
        container.querySelectorAll('.calendar-day.available').forEach(dayEl => {
            dayEl.addEventListener('click', () => this.selectDate(dayEl));
        });
    },

    selectDate(element) {
        document.querySelectorAll('.calendar-day.selected').forEach(el => {
            el.classList.remove('selected');
            el.classList.add('available');
        });
        element.classList.remove('available');
        element.classList.add('selected');
        AppState.selectedDate = element.dataset.date;

        const dateInput = document.getElementById('selectedDate');
        if (dateInput) {
            dateInput.value = this.formatDisplayDate(element.dataset.date);
        }
    },

    formatDate(date) {
        return date.toISOString().split('T')[0];
    },

    formatDisplayDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    prevMonth() {
        AppState.currentMonth--;
        if (AppState.currentMonth < 0) {
            AppState.currentMonth = 11;
            AppState.currentYear--;
        }
        this.render();
    },

    nextMonth() {
        AppState.currentMonth++;
        if (AppState.currentMonth > 11) {
            AppState.currentMonth = 0;
            AppState.currentYear++;
        }
        this.render();
    }
};

// ===== Booking Form =====
const BookingForm = {
    init() {
        const form = document.getElementById('bookingForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (!AppState.selectedDate) {
                Toast.error('Please select a date from the calendar');
                return;
            }

            const formData = new FormData(form);
            const booking = {
                id: 'SKP' + Date.now().toString(36).toUpperCase(),
                fullName: formData.get('fullName'),
                phone: formData.get('phone'),
                whatsapp: formData.get('whatsapp'),
                email: formData.get('email'),
                location: formData.get('location'),
                date: AppState.selectedDate,
                status: 'pending',
                createdAt: new Date().toISOString()
            };

            // Simulate API call
            const btn = form.querySelector('button[type="submit"]');
            btn.classList.add('loading');
            await new Promise(r => setTimeout(r, 1500));
            btn.classList.remove('loading');

            // Save booking
            AppState.bookings.push(booking);
            localStorage.setItem('skp-bookings', JSON.stringify(AppState.bookings));

            // Reset form
            form.reset();
            AppState.selectedDate = null;
            Calendar.render();

            Toast.success(`Booking submitted! ID: ${booking.id}`);
        });

        // Phone to WhatsApp auto-fill
        const phoneInput = document.getElementById('phone');
        const whatsappInput = document.getElementById('whatsapp');
        phoneInput?.addEventListener('input', () => {
            if (!whatsappInput.value) whatsappInput.value = phoneInput.value;
        });
    }
};

// ===== AI Chat =====
const AIChat = {
    responses: {
        dates: "📅 We have availability throughout the year! Most dates in February, March, and April are open. Visit our Book Now page to check the calendar for specific dates.",
        destinations: "🌍 We offer trips to: Goa (beaches), Manali (mountains), Jaipur (heritage), Kerala (backwaters), Ladakh (adventure), and Andaman (islands)!",
        prices: "💰 Our packages start from ₹8,000 per person for budget trips. Premium packages range from ₹15,000-₹50,000 depending on destination and duration.",
        booking: "📝 Booking is easy! Go to Book Now → Select a date from calendar → Fill your details → Submit. You'll receive confirmation on WhatsApp!",
        default: "I'm here to help! You can ask about available dates, destinations, pricing, or how to book. 😊"
    },

    init() {
        const form = document.getElementById('chatForm');
        const input = document.getElementById('chatInput');
        const messages = document.getElementById('chatMessages');
        const suggestions = document.getElementById('chatSuggestions');

        if (!form || !input || !messages) return;

        // Handle form submit
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const query = input.value.trim();
            if (!query) return;

            this.addMessage(query, 'user');
            input.value = '';

            setTimeout(() => {
                const response = this.getResponse(query);
                this.addMessage(response, 'bot');
            }, 800);
        });

        // Handle suggestion chips
        suggestions?.querySelectorAll('.suggestion-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                input.value = chip.dataset.query;
                form.dispatchEvent(new Event('submit'));
            });
        });
    },

    addMessage(text, type) {
        const messages = document.getElementById('chatMessages');
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const messageHtml = `
            <div class="message ${type}">
                <div class="message-avatar">${type === 'bot' ? '🤖' : '👤'}</div>
                <div class="message-content">
                    <p>${text}</p>
                    <span class="message-time">${time}</span>
                </div>
            </div>
        `;
        messages.insertAdjacentHTML('beforeend', messageHtml);
        messages.scrollTop = messages.scrollHeight;
    },

    getResponse(query) {
        const q = query.toLowerCase();
        if (q.includes('date') || q.includes('available') || q.includes('when')) return this.responses.dates;
        if (q.includes('destination') || q.includes('where') || q.includes('place')) return this.responses.destinations;
        if (q.includes('price') || q.includes('cost') || q.includes('how much')) return this.responses.prices;
        if (q.includes('book') || q.includes('how')) return this.responses.booking;
        return this.responses.default;
    }
};

// ===== Admin Dashboard =====
const Admin = {
    init() {
        const loginForm = document.getElementById('loginForm');
        const logoutBtn = document.getElementById('logoutBtn');
        const statusFilter = document.getElementById('statusFilter');

        loginForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            if (username === 'admin' && password === 'admin123') {
                AppState.isLoggedIn = true;
                localStorage.setItem('skp-logged-in', 'true');
                this.showDashboard();
                Toast.success('Welcome back, Admin!');
            } else {
                Toast.error('Invalid credentials');
            }
        });

        logoutBtn?.addEventListener('click', () => {
            AppState.isLoggedIn = false;
            localStorage.removeItem('skp-logged-in');
            this.showLogin();
            Toast.success('Logged out successfully');
        });

        statusFilter?.addEventListener('change', () => this.renderTable());
    },

    checkAuth() {
        AppState.isLoggedIn = localStorage.getItem('skp-logged-in') === 'true';
        if (AppState.isLoggedIn) {
            this.showDashboard();
        } else {
            this.showLogin();
        }
    },

    showLogin() {
        document.getElementById('adminLogin')?.classList.remove('hidden');
        document.getElementById('adminDashboard')?.classList.add('hidden');
    },

    showDashboard() {
        document.getElementById('adminLogin')?.classList.add('hidden');
        document.getElementById('adminDashboard')?.classList.remove('hidden');
        this.loadBookings();
        this.updateStats();
        this.renderTable();
    },

    loadBookings() {
        const saved = localStorage.getItem('skp-bookings');
        AppState.bookings = saved ? JSON.parse(saved) : [];
    },

    updateStats() {
        const bookings = AppState.bookings;
        document.getElementById('totalBookings').textContent = bookings.length;
        document.getElementById('pendingRequests').textContent =
            bookings.filter(b => b.status === 'pending').length;
        document.getElementById('confirmedTrips').textContent =
            bookings.filter(b => b.status === 'confirmed').length;
    },

    renderTable() {
        const tbody = document.getElementById('bookingsTableBody');
        const emptyState = document.getElementById('emptyState');
        const filter = document.getElementById('statusFilter')?.value || 'all';

        if (!tbody) return;

        let bookings = AppState.bookings;
        if (filter !== 'all') {
            bookings = bookings.filter(b => b.status === filter);
        }

        if (bookings.length === 0) {
            tbody.innerHTML = '';
            emptyState?.classList.remove('hidden');
            return;
        }

        emptyState?.classList.add('hidden');
        tbody.innerHTML = bookings.map(b => `
            <tr>
                <td><strong>${b.fullName}</strong><br><small>${b.id}</small></td>
                <td>${b.phone}<br><small>${b.email}</small></td>
                <td>${this.formatLocation(b.location)}</td>
                <td>${Calendar.formatDisplayDate(b.date)}</td>
                <td><span class="status-badge ${b.status}">${b.status}</span></td>
                <td>
                    ${b.status === 'pending' ? `
                        <div class="action-buttons">
                            <button class="action-btn accept" onclick="Admin.updateStatus('${b.id}', 'confirmed')">✓</button>
                            <button class="action-btn reject" onclick="Admin.updateStatus('${b.id}', 'rejected')">✕</button>
                        </div>
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    },

    formatLocation(loc) {
        const locations = {
            goa: 'Goa', manali: 'Manali', jaipur: 'Jaipur',
            kerala: 'Kerala', ladakh: 'Ladakh', andaman: 'Andaman'
        };
        return locations[loc] || loc;
    },

    updateStatus(id, status) {
        const booking = AppState.bookings.find(b => b.id === id);
        if (booking) {
            booking.status = status;
            if (status === 'confirmed') {
                AppState.bookedDates.push(booking.date);
            }
            localStorage.setItem('skp-bookings', JSON.stringify(AppState.bookings));
            this.updateStats();
            this.renderTable();
            Toast.success(`Booking ${status}!`);
        }
    }
};

// ===== Contact Form =====
const ContactForm = {
    init() {
        const form = document.getElementById('contactForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = form.querySelector('button[type="submit"]');
            btn.classList.add('loading');
            await new Promise(r => setTimeout(r, 1500));
            btn.classList.remove('loading');

            form.reset();
            Toast.success('Message sent! We\'ll respond within 24 hours.');
        });
    }
};

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialize all modules
    ThemeManager.init();
    Navigation.init();
    BookingForm.init();
    AIChat.init();
    Admin.init();
    ContactForm.init();

    // Calendar navigation
    document.getElementById('prevMonth')?.addEventListener('click', () => Calendar.prevMonth());
    document.getElementById('nextMonth')?.addEventListener('click', () => Calendar.nextMonth());

    // Load bookings from storage
    const savedBookings = localStorage.getItem('skp-bookings');
    if (savedBookings) AppState.bookings = JSON.parse(savedBookings);

    // Hide loading overlay
    setTimeout(() => {
        DOM.loadingOverlay?.classList.remove('active');
    }, 500);

    console.log('🚀 SKP Travel App Initialized');
});

// Expose Admin for table action buttons
window.Admin = Admin;
