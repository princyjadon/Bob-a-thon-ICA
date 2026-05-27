// Test users database
const TEST_USERS = {
    brokers: [
        { username: 'broker1', password: 'password123', name: 'John Broker', email: 'john.broker@insurance.com' },
        { username: 'broker2', password: 'password123', name: 'Bharanee Murali', email: 'muralida@in.ibm.com' },
        { username: 'jsmith', password: 'broker2024', name: 'Vishali Vasudevan', email: 'visvasud@in.ibm.com' }
    ],
    underwriters: [
        { username: 'underwriter1', password: 'password123', name: 'Princy Jadon', email: 'prinjado@in.ibm.com' },
        { username: 'underwriter2', password: 'password123', name: 'Sagar Adak', email: 'sagar.adak@ibm.com' },
         { username: 'mjohnson', password: 'underwriter2024', name: 'Bibhas Das', email: 'bibhadas@in.ibm.com' }
    ]
};

// DOM Elements
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const userTypeSelect = document.getElementById('userType');
const loginError = document.getElementById('loginError');
const usernameError = document.getElementById('usernameError');
const passwordError = document.getElementById('passwordError');
const userTypeError = document.getElementById('userTypeError');

// Clear error messages
function clearErrors() {
    loginError.classList.add('hidden');
    loginError.textContent = '';
    usernameError.textContent = '';
    passwordError.textContent = '';
    userTypeError.textContent = '';
}

// Show error message
function showError(message) {
    loginError.textContent = message;
    loginError.classList.remove('hidden');
}

// Validate form inputs
function validateForm() {
    clearErrors();
    let isValid = true;

    if (!usernameInput.value.trim()) {
        usernameError.textContent = 'Username is required';
        isValid = false;
    }

    if (!passwordInput.value) {
        passwordError.textContent = 'Password is required';
        isValid = false;
    }

    if (!userTypeSelect.value) {
        userTypeError.textContent = 'Please select a user type';
        isValid = false;
    }

    return isValid;
}

// Authenticate user
function authenticateUser(username, password, userType) {
    const userList = userType === 'broker' ? TEST_USERS.brokers : TEST_USERS.underwriters;
    
    const user = userList.find(u => 
        u.username === username && u.password === password
    );

    return user;
}

// Handle form submission
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
        return;
    }

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const userType = userTypeSelect.value;

    // Add loading state
    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.classList.add('loading');

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Authenticate user
    const user = authenticateUser(username, password, userType);

    if (user) {
        // Store user session
        const sessionData = {
            username: user.username,
            name: user.name,
            email: user.email,
            userType: userType,
            loginTime: new Date().toISOString()
        };

        sessionStorage.setItem('userSession', JSON.stringify(sessionData));
        
        // Redirect based on user type
        if (userType === 'broker') {
            window.location.href = 'index.html';
        } else {
            window.location.href = 'underwriter-dashboard.html';
        }
    } else {
        submitButton.disabled = false;
        submitButton.classList.remove('loading');
        showError('Invalid username, password, or user type. Please check your credentials and try again.');
    }
});

// Clear errors on input
usernameInput.addEventListener('input', () => {
    usernameError.textContent = '';
    loginError.classList.add('hidden');
});

passwordInput.addEventListener('input', () => {
    passwordError.textContent = '';
    loginError.classList.add('hidden');
});

userTypeSelect.addEventListener('change', () => {
    userTypeError.textContent = '';
    loginError.classList.add('hidden');
});

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', () => {
    const session = sessionStorage.getItem('userSession');
    if (session) {
        const userData = JSON.parse(session);
        // Redirect to appropriate dashboard
        if (userData.userType === 'broker') {
            window.location.href = 'index.html';
        } else {
            window.location.href = 'underwriter-dashboard.html';
        }
    }
});

// Made with Bob
