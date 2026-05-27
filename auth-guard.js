// Authentication Guard - Session Management
// This script should be included in protected pages (index.html, underwriter-dashboard.html)

(function() {
    'use strict';

    // Check if user is authenticated
    function checkAuthentication() {
        const session = sessionStorage.getItem('userSession');
        
        if (!session) {
            // No session found, redirect to login
            window.location.href = 'login.html';
            return null;
        }

        try {
            const userData = JSON.parse(session);
            
            // Validate session data structure
            if (!userData.username || !userData.userType) {
                console.error('Invalid session data');
                sessionStorage.removeItem('userSession');
                window.location.href = 'login.html';
                return null;
            }

            return userData;
        } catch (error) {
            console.error('Error parsing session data:', error);
            sessionStorage.removeItem('userSession');
            window.location.href = 'login.html';
            return null;
        }
    }

    // Check if user has correct role for the page
    function checkAuthorization(requiredRole) {
        const userData = checkAuthentication();
        
        if (!userData) {
            return false;
        }

        if (requiredRole && userData.userType !== requiredRole) {
            console.warn(`Access denied. Required role: ${requiredRole}, User role: ${userData.userType}`);
            // Redirect to appropriate dashboard
            if (userData.userType === 'broker') {
                window.location.href = 'index.html';
            } else {
                window.location.href = 'underwriter-dashboard.html';
            }
            return false;
        }

        return true;
    }

    // Display user info in header
    function displayUserInfo(userData) {
        // Create user info element if it doesn't exist
        let userInfoElement = document.getElementById('userInfo');
        
        if (!userInfoElement) {
            const header = document.querySelector('header');
            if (header) {
                userInfoElement = document.createElement('div');
                userInfoElement.id = 'userInfo';
                userInfoElement.className = 'user-info';
                header.appendChild(userInfoElement);
            }
        }

        if (userInfoElement) {
            userInfoElement.innerHTML = `
                <div class="user-details">
                    <span class="user-name">${userData.name || userData.username}</span>
                    <span class="user-role">${userData.userType === 'broker' ? 'Broker' : 'Underwriter'}</span>
                </div>
                <button id="logoutBtn" class="btn-logout">Logout</button>
            `;

            // Add logout functionality
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', logout);
            }
        }
    }

    // Logout function
    function logout() {
        // Clear session
        sessionStorage.removeItem('userSession');
        
        // Optional: Call server logout endpoint
        fetch('/api/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        }).catch(err => console.error('Logout error:', err));

        // Redirect to login
        window.location.href = 'login.html';
    }

    // Session timeout (30 minutes of inactivity)
    let sessionTimeout;
    const TIMEOUT_DURATION = 30 * 60 * 1000; // 30 minutes

    function resetSessionTimeout() {
        clearTimeout(sessionTimeout);
        sessionTimeout = setTimeout(() => {
            alert('Your session has expired due to inactivity. Please login again.');
            logout();
        }, TIMEOUT_DURATION);
    }

    // Reset timeout on user activity
    function setupActivityMonitoring() {
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
        events.forEach(event => {
            document.addEventListener(event, resetSessionTimeout, true);
        });
        resetSessionTimeout(); // Initialize timeout
    }

    // Initialize authentication on page load
    window.addEventListener('DOMContentLoaded', () => {
        // Get required role from page meta tag
        const metaRole = document.querySelector('meta[name="required-role"]');
        const requiredRole = metaRole ? metaRole.content : null;

        // Check authentication and authorization
        if (checkAuthorization(requiredRole)) {
            const userData = JSON.parse(sessionStorage.getItem('userSession'));
            displayUserInfo(userData);
            setupActivityMonitoring();
        }
    });

    // Export functions for use in other scripts
    window.AuthGuard = {
        checkAuthentication,
        checkAuthorization,
        logout,
        getUserData: () => {
            const session = sessionStorage.getItem('userSession');
            return session ? JSON.parse(session) : null;
        }
    };
})();

// Made with Bob
