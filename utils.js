// ===== SKP Travel - Utility Functions =====

// ===== Theme Management =====
const ThemeManager = {
    init() {
        const savedTheme = localStorage.getItem('skp-theme') || 'light';
        this.setTheme(savedTheme);

        const toggleBtn = document.querySelector('.theme-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => this.toggle());
        }
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('skp-theme', theme);
    },

    toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    },

    get current() {
        return document.documentElement.getAttribute('data-theme') || 'light';
    }
};

// ===== Toast Notifications =====
const Toast = {
    container: null,

    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    },

    show(options) {
        this.init();

        const { type = 'success', title, message, duration = 4000 } = options;

        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
      <div class="toast-icon">${icons[type]}</div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        ${message ? `<p class="toast-message">${message}</p>` : ''}
      </div>
      <button class="toast-close">✕</button>
    `;

        this.container.appendChild(toast);

        // Trigger animation
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            this.dismiss(toast);
        });

        // Auto dismiss
        if (duration > 0) {
            setTimeout(() => this.dismiss(toast), duration);
        }

        return toast;
    },

    dismiss(toast) {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    },

    success(title, message) {
        return this.show({ type: 'success', title, message });
    },

    error(title, message) {
        return this.show({ type: 'error', title, message });
    },

    warning(title, message) {
        return this.show({ type: 'warning', title, message });
    }
};

// ===== Form Validation =====
const FormValidator = {
    rules: {
        required: (value) => value.trim() !== '' || 'This field is required',
        email: (value) => {
            const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return regex.test(value) || 'Please enter a valid email';
        },
        phone: (value) => {
            const regex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
            return regex.test(value) || 'Please enter a valid phone number';
        },
        minLength: (min) => (value) =>
            value.length >= min || `Minimum ${min} characters required`,
        maxLength: (max) => (value) =>
            value.length <= max || `Maximum ${max} characters allowed`
    },

    validate(field, rules) {
        const value = field.value;
        let isValid = true;
        let errorMessage = '';

        for (const rule of rules) {
            const result = typeof rule === 'function' ? rule(value) : this.rules[rule](value);
            if (result !== true) {
                isValid = false;
                errorMessage = result;
                break;
            }
        }

        // Show/hide error
        const errorEl = field.parentElement.querySelector('.form-error');
        if (!isValid) {
            field.classList.add('error');
            if (errorEl) errorEl.textContent = errorMessage;
        } else {
            field.classList.remove('error');
            if (errorEl) errorEl.textContent = '';
        }

        return isValid;
    },

    validateForm(form, fieldRules) {
        let isValid = true;

        for (const [fieldName, rules] of Object.entries(fieldRules)) {
            const field = form.querySelector(`[name="${fieldName}"]`);
            if (field && !this.validate(field, rules)) {
                isValid = false;
            }
        }

        return isValid;
    }
};

// ===== Calendar Utilities =====
const CalendarUtils = {
    months: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ],

    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

    getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    },

    getFirstDayOfMonth(year, month) {
        return new Date(year, month, 1).getDay();
    },

    formatDate(date) {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    toISODateString(date) {
        const d = new Date(date);
        return d.toISOString().split('T')[0];
    },

    isToday(date) {
        const today = new Date();
        const d = new Date(date);
        return d.toDateString() === today.toDateString();
    },

    isPast(date) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d < today;
    }
};

// ===== WhatsApp Integration =====
const WhatsApp = {
    ownerNumber: '+919876543210', // Replace with actual number

    generateBookingMessage(booking) {
        const message = `
*New Booking Request* 🎫

👤 *Name:* ${booking.name}
📱 *Phone:* ${booking.phone}
💬 *WhatsApp:* ${booking.whatsapp}
✉️ *Email:* ${booking.email}
📍 *Location:* ${booking.location}
📅 *Date:* ${booking.date}

Please confirm this booking.
    `.trim();

        return encodeURIComponent(message);
    },

    generateConfirmationMessage(booking) {
        return encodeURIComponent(`
Welcome to SKP Travel ✈️

Dear ${booking.name},

Your booking has been confirmed! 🎉

📅 Date: ${booking.date}
📍 Location: ${booking.location}

Your booking reference: ${booking.id}

Thank you for choosing SKP Travel!
    `.trim());
    },

    openChat(number = this.ownerNumber, message = '') {
        const url = `https://wa.me/${number.replace(/[^0-9]/g, '')}${message ? `?text=${message}` : ''}`;
        window.open(url, '_blank');
    },

    sendBookingRequest(booking) {
        const message = this.generateBookingMessage(booking);
        this.openChat(this.ownerNumber, message);
    }
};

// ===== Local Storage Helpers =====
const Storage = {
    prefix: 'skp_',

    set(key, value) {
        try {
            localStorage.setItem(this.prefix + key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Storage error:', e);
            return false;
        }
    },

    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(this.prefix + key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Storage error:', e);
            return defaultValue;
        }
    },

    remove(key) {
        localStorage.removeItem(this.prefix + key);
    },

    clear() {
        Object.keys(localStorage)
            .filter(key => key.startsWith(this.prefix))
            .forEach(key => localStorage.removeItem(key));
    }
};

// ===== Booking Manager =====
const BookingManager = {
    storageKey: 'bookings',

    getAll() {
        return Storage.get(this.storageKey, []);
    },

    add(booking) {
        const bookings = this.getAll();
        const newBooking = {
            ...booking,
            id: 'SKP' + Date.now().toString(36).toUpperCase(),
            status: 'pending',
            createdAt: new Date().toISOString()
        };
        bookings.push(newBooking);
        Storage.set(this.storageKey, bookings);
        return newBooking;
    },

    updateStatus(id, status) {
        const bookings = this.getAll();
        const index = bookings.findIndex(b => b.id === id);
        if (index !== -1) {
            bookings[index].status = status;
            bookings[index].updatedAt = new Date().toISOString();
            Storage.set(this.storageKey, bookings);
            return bookings[index];
        }
        return null;
    },

    getByStatus(status) {
        return this.getAll().filter(b => b.status === status);
    },

    getBookedDates() {
        return this.getAll()
            .filter(b => b.status === 'confirmed')
            .map(b => b.date);
    },

    getStats() {
        const bookings = this.getAll();
        return {
            total: bookings.length,
            pending: bookings.filter(b => b.status === 'pending').length,
            confirmed: bookings.filter(b => b.status === 'confirmed').length,
            rejected: bookings.filter(b => b.status === 'rejected').length
        };
    }
};

// ===== Mobile Menu =====
const MobileMenu = {
    init() {
        const btn = document.querySelector('.mobile-menu-btn');
        const nav = document.querySelector('.nav-links');

        if (btn && nav) {
            btn.addEventListener('click', () => {
                nav.classList.toggle('active');
                btn.classList.toggle('active');
            });

            // Close on link click
            nav.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    nav.classList.remove('active');
                    btn.classList.remove('active');
                });
            });
        }
    }
};

// ===== Page Loader =====
const Loader = {
    show() {
        const loader = document.querySelector('.loader-overlay');
        if (loader) {
            loader.classList.remove('hidden');
        }
    },

    hide() {
        const loader = document.querySelector('.loader-overlay');
        if (loader) {
            loader.classList.add('hidden');
        }
    }
};

// ===== Initialize Common Features =====
document.addEventListener('DOMContentLoaded', () => {
    ThemeManager.init();
    MobileMenu.init();

    // Hide loader after page load
    setTimeout(() => Loader.hide(), 500);

    // Set active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });
});

// ===== Export for use in other scripts =====
window.SKP = {
    ThemeManager,
    Toast,
    FormValidator,
    CalendarUtils,
    WhatsApp,
    Storage,
    BookingManager,
    Loader
};
