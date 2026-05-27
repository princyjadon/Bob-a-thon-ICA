# Login System Documentation

## Overview

The Commercial Lines Underwriting Triage system now includes a secure login system with role-based access control for Brokers and Underwriters.

## Features

- ✅ Secure login page with username/password authentication
- ✅ Property & Casualty Insurance logo
- ✅ Role-based access control (Broker/Underwriter)
- ✅ Session management with automatic timeout (30 minutes)
- ✅ Protected routes with authentication guards
- ✅ User information display in dashboard headers
- ✅ Logout functionality

## Test User Credentials

### Brokers
Access to submission form and broker dashboard:

| Username | Password | Name | Email |
|----------|----------|------|-------|
| `broker1` | `password123` | John Broker | john.broker@insurance.com |
| `broker2` | `password123` | Sarah Broker | sarah.broker@insurance.com |
| `jsmith` | `broker2024` | James Smith | jsmith@insurance.com |

### Underwriters
Access to underwriter dashboard and referral tasks:

| Username | Password | Name | Email |
|----------|----------|------|-------|
| `underwriter1` | `password123` | Mary Underwriter | mary.underwriter@insurance.com |
| `underwriter2` | `password123` | David Underwriter | david.underwriter@insurance.com |
| `mjohnson` | `underwriter2024` | Michael Johnson | mjohnson@insurance.com |

## How to Use

### 1. Access the Login Page

Navigate to: `http://localhost:3000/`

The login page will be displayed automatically.

### 2. Login Process

1. Enter your **username**
2. Enter your **password**
3. Select your **user type** (Broker or Underwriter)
4. Click **Sign In**

### 3. Role-Based Routing

After successful login:
- **Brokers** are redirected to: `index.html` (Submission Form)
- **Underwriters** are redirected to: `underwriter-dashboard.html` (Referral Tasks)

### 4. Session Management

- Sessions are stored in `sessionStorage`
- Automatic timeout after 30 minutes of inactivity
- User activity (mouse, keyboard, scroll) resets the timeout
- Session data includes: username, name, email, userType, loginTime

### 5. Logout

Click the **Logout** button in the header to:
- Clear session data
- Redirect to login page
- Invalidate current session

## File Structure

```
├── login.html              # Login page UI
├── login-styles.css        # Login page styling
├── login.js                # Login authentication logic
├── auth-guard.js           # Session management & route protection
├── server.js               # Backend authentication endpoints
├── index.html              # Broker dashboard (protected)
├── underwriter-dashboard.html  # Underwriter dashboard (protected)
└── styles.css              # Shared styles including user info header
```

## API Endpoints

### POST `/api/login`
Authenticate user credentials

**Request Body:**
```json
{
  "username": "broker1",
  "password": "password123",
  "userType": "broker"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "username": "broker1",
    "name": "John Broker",
    "email": "john.broker@insurance.com",
    "userType": "broker"
  }
}
```

### POST `/api/logout`
Logout current user

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### POST `/api/validate-session`
Validate current session

**Request Body:**
```json
{
  "username": "broker1",
  "userType": "broker"
}
```

**Response:**
```json
{
  "success": true,
  "valid": true
}
```

## Security Features

### 1. Route Protection
- All protected pages include `auth-guard.js`
- Automatic redirect to login if not authenticated
- Role-based access control via meta tags

### 2. Session Timeout
- 30-minute inactivity timeout
- Activity monitoring (mouse, keyboard, scroll)
- Automatic logout on timeout with user notification

### 3. Role Validation
- Users can only access pages appropriate for their role
- Brokers cannot access underwriter dashboard
- Underwriters cannot access broker submission form

### 4. Session Storage
- Uses `sessionStorage` (cleared on browser close)
- Session data validated on each page load
- Invalid sessions trigger automatic logout

## Protected Pages Configuration

### Broker Dashboard (index.html)
```html
<meta name="required-role" content="broker">
<script src="auth-guard.js"></script>
```

### Underwriter Dashboard (underwriter-dashboard.html)
```html
<meta name="required-role" content="underwriter">
<script src="auth-guard.js"></script>
```

## Customization

### Adding New Users

Edit `server.js` and `login.js` to add new test users:

```javascript
const TEST_USERS = {
    brokers: [
        { username: 'newbroker', password: 'pass123', name: 'New Broker', email: 'new@insurance.com' }
    ],
    underwriters: [
        { username: 'newunderwriter', password: 'pass123', name: 'New Underwriter', email: 'new@insurance.com' }
    ]
};
```

### Changing Session Timeout

Edit `auth-guard.js`:

```javascript
const TIMEOUT_DURATION = 30 * 60 * 1000; // Change to desired milliseconds
```

### Customizing Logo

Edit the SVG in `login.html` to change the Property & Casualty Insurance logo.

## Troubleshooting

### Issue: Redirected to login after successful authentication
**Solution:** Check browser console for errors. Ensure `sessionStorage` is enabled.

### Issue: Session expires too quickly
**Solution:** Increase `TIMEOUT_DURATION` in `auth-guard.js`.

### Issue: Cannot access protected pages
**Solution:** Verify the `required-role` meta tag matches your user type.

### Issue: Login button not responding
**Solution:** Check browser console for JavaScript errors. Ensure all files are loaded correctly.

## Development Notes

- Passwords are stored in plain text for testing purposes only
- In production, implement proper password hashing (bcrypt, argon2)
- Consider implementing JWT tokens for stateless authentication
- Add HTTPS in production for secure transmission
- Implement rate limiting to prevent brute force attacks
- Add CSRF protection for form submissions

## Browser Compatibility

- Chrome/Edge: ✅ Fully supported
- Firefox: ✅ Fully supported
- Safari: ✅ Fully supported
- IE11: ❌ Not supported (uses modern JavaScript features)

## Support

For issues or questions, please refer to the main project documentation or contact the development team.

---

**Last Updated:** 2026-05-25  
**Version:** 1.0.0